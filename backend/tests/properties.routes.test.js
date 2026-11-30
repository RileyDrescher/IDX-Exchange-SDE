// Route handler tests for /api/properties. The MySQL pool is mocked, so
// these run without Docker; each test queues the exact rows MySQL would return.
jest.mock("../db", () => ({ query: jest.fn() }));

const request = require("supertest");
const pool = require("../db");
const app = require("../server");

const house = (id, extra = {}) => ({
    id,
    L_ListingID: `L${id}`,
    L_Address: `${id} Main St`,
    L_City: "Irvine",
    L_SystemPrice: 900000,
    ...extra
});

// The list route runs two queries: COUNT(*) first, then the page of rows.
function mockList(total, rows) {
    pool.query
        .mockResolvedValueOnce([[{ total }]])
        .mockResolvedValueOnce([rows]);
}

beforeEach(() => {
    pool.query.mockReset();
    jest.spyOn(process.stdout, "write").mockImplementation(() => true);
    jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("GET /api/properties", () => {
    test("returns total, limit, offset and results", async () => {
        mockList(2, [house(1), house(2)]);

        const res = await request(app).get("/api/properties");

        expect(res.status).toBe(200);
        expect(res.body).toEqual({
            total: 2,
            limit: 20,
            offset: 0,
            results: [house(1), house(2)]
        });
    });

    test("uses default pagination of 20 rows from offset 0", async () => {
        mockList(0, []);
        await request(app).get("/api/properties");

        const [sql, values] = pool.query.mock.calls[1];
        expect(sql).toContain("LIMIT ? OFFSET ?");
        expect(values).toEqual([20, 0]);
    });

    test("passes custom limit and offset as bound values", async () => {
        mockList(100, []);
        const res = await request(app).get("/api/properties?limit=10&offset=30");

        expect(res.body).toMatchObject({ limit: 10, offset: 30 });
        expect(pool.query.mock.calls[1][1]).toEqual([10, 30]);
    });

    test("returns an empty result set when nothing matches", async () => {
        mockList(0, []);
        const res = await request(app).get("/api/properties?city=Nowhere");

        expect(res.status).toBe(200);
        expect(res.body.total).toBe(0);
        expect(res.body.results).toEqual([]);
    });

    test.each([
        ["city", "Irvine", "L_City = ?", "Irvine"],
        ["city", "  Irvine  ", "L_City = ?", "Irvine"],        // trimmed
        ["zipcode", "92618", "L_Zip = ?", "92618"],
        ["minPrice", "500000", "L_SystemPrice >= ?", "500000"],
        ["maxPrice", "900000", "L_SystemPrice <= ?", "900000"],
        ["beds", "3", "L_Keyword2 = ?", "3"],
        ["baths", "2", "LM_Dec_3 = ?", "2"]
    ])("filters by %s=%p", async (param, value, clause, bound) => {
        mockList(1, [house(1)]);

        const res = await request(app)
            .get("/api/properties")
            .query({ [param]: value });

        expect(res.status).toBe(200);
        const [countSql, countValues] = pool.query.mock.calls[0];
        const [selectSql, selectValues] = pool.query.mock.calls[1];

        // Same WHERE clause and values on both queries, so total matches the rows
        expect(countSql).toContain(`WHERE ${clause}`);
        expect(selectSql).toContain(`WHERE ${clause}`);
        expect(countValues).toEqual([bound]);
        expect(selectValues).toEqual([bound, 20, 0]);
    });

    test("combines several filters with AND", async () => {
        mockList(1, [house(1)]);

        await request(app).get(
            "/api/properties?city=Irvine&minPrice=100&maxPrice=200&beds=3&baths=2"
        );

        const [sql, values] = pool.query.mock.calls[0];
        expect(sql).toContain(
            "WHERE L_City = ? AND L_SystemPrice >= ? AND L_SystemPrice <= ? AND L_Keyword2 = ? AND LM_Dec_3 = ?"
        );
        expect(values).toEqual(["Irvine", "100", "200", "3", "2"]);
    });

    test("never puts user input into the SQL string", async () => {
        mockList(0, []);
        const attack = "Irvine' OR '1'='1";

        await request(app).get("/api/properties").query({ city: attack });

        expect(pool.query.mock.calls[0][0]).not.toContain(attack);
        expect(pool.query.mock.calls[0][1]).toEqual([attack]);
    });

    test.each([
        ["limit=0", /limit/],
        ["limit=101", /limit/],
        ["limit=2.5", /limit/],
        ["limit=abc", /limit/],
        ["offset=-1", /offset/],
        ["offset=1.5", /offset/],
        ["minPrice=-5", /minPrice/],
        ["minPrice=abc", /minPrice/],
        ["maxPrice=-1", /maxPrice/],
        ["maxPrice=lots", /maxPrice/],
        ["beds=-1", /beds/],
        ["beds=2.5", /beds/],
        ["baths=-2", /baths/],
        ["baths=many", /baths/]
    ])("returns 400 for invalid input %s", async (qs, message) => {
        const res = await request(app).get(`/api/properties?${qs}`);

        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(message);
        expect(pool.query).not.toHaveBeenCalled();
    });

    test("accepts the boundary values limit=1, limit=100 and offset=0", async () => {
        mockList(0, []);
        expect((await request(app).get("/api/properties?limit=1&offset=0")).status).toBe(200);
        mockList(0, []);
        expect((await request(app).get("/api/properties?limit=100")).status).toBe(200);
    });

    test("returns 500 without leaking details when the database fails", async () => {
        pool.query.mockRejectedValueOnce(new Error("ECONNREFUSED 127.0.0.1:3306"));

        const res = await request(app).get("/api/properties");

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: "Failed to fetch properties" });
        expect(console.error).toHaveBeenCalled();
    });
});

describe("GET /api/properties/:id", () => {
    test("returns the property", async () => {
        pool.query.mockResolvedValueOnce([[house(42)]]);

        const res = await request(app).get("/api/properties/42");

        expect(res.status).toBe(200);
        expect(res.body).toEqual(house(42));
        expect(pool.query).toHaveBeenCalledWith(
            "SELECT * FROM rets_property WHERE id = ?",
            ["42"]
        );
    });

    test("returns 404 when no property has that id", async () => {
        pool.query.mockResolvedValueOnce([[]]);

        const res = await request(app).get("/api/properties/999999");

        expect(res.status).toBe(404);
        expect(res.body.error).toBe("Property with ID 999999 was not found");
    });

    test.each(["abc", "0", "-1", "1.5", "01", "2147483648"])(
        "returns 400 for invalid id %p",
        async (id) => {
            const res = await request(app).get(`/api/properties/${id}`);

            expect(res.status).toBe(400);
            expect(res.body.error).toMatch(/valid positive integer/);
            expect(pool.query).not.toHaveBeenCalled();
        }
    );

    test("accepts the largest INT id", async () => {
        pool.query.mockResolvedValueOnce([[house(2147483647)]]);
        const res = await request(app).get("/api/properties/2147483647");
        expect(res.status).toBe(200);
    });

    test("returns 500 when the database fails", async () => {
        pool.query.mockRejectedValueOnce(new Error("db down"));

        const res = await request(app).get("/api/properties/1");

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: "Failed to fetch property" });
    });
});

describe("GET /api/properties/:id/openhouses", () => {
    const openHouse = (id, date) => ({
        id,
        L_ListingID: "L7",
        OpenHouseDate: date,
        OH_StartTime: "13:00:00",
        OH_EndTime: "16:00:00"
    });

    test("returns open houses for the property's listing id", async () => {
        const rows = [openHouse(1, "2026-12-05"), openHouse(2, "2026-12-06")];
        pool.query
            .mockResolvedValueOnce([[{ L_ListingID: "L7" }]])
            .mockResolvedValueOnce([rows]);

        const res = await request(app).get("/api/properties/7/openhouses");

        expect(res.status).toBe(200);
        expect(res.body).toEqual(rows);

        // Looked up by L_ListingID (the shared key), soonest first
        const [sql, values] = pool.query.mock.calls[1];
        expect(sql).toMatch(/FROM rets_openhouse\s+WHERE L_ListingID = \?/);
        expect(sql).toMatch(/ORDER BY OpenHouseDate ASC, OH_StartTime ASC/);
        expect(values).toEqual(["L7"]);
    });

    test("returns an empty array when the property has no open houses", async () => {
        pool.query
            .mockResolvedValueOnce([[{ L_ListingID: "L7" }]])
            .mockResolvedValueOnce([[]]);

        const res = await request(app).get("/api/properties/7/openhouses");

        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
    });

    test("returns an empty array without a second query when the listing id is missing", async () => {
        pool.query.mockResolvedValueOnce([[{ L_ListingID: null }]]);

        const res = await request(app).get("/api/properties/7/openhouses");

        expect(res.status).toBe(200);
        expect(res.body).toEqual([]);
        expect(pool.query).toHaveBeenCalledTimes(1);
    });

    test("returns 404 for an unknown property", async () => {
        pool.query.mockResolvedValueOnce([[]]);

        const res = await request(app).get("/api/properties/999999/openhouses");

        expect(res.status).toBe(404);
        expect(res.body.error).toBe("Property with ID 999999 was not found");
    });

    test.each(["abc", "0", "-3"])("returns 400 for invalid id %p", async (id) => {
        const res = await request(app).get(`/api/properties/${id}/openhouses`);

        expect(res.status).toBe(400);
        expect(pool.query).not.toHaveBeenCalled();
    });

    test("returns 500 when the database fails", async () => {
        pool.query.mockRejectedValueOnce(new Error("db down"));

        const res = await request(app).get("/api/properties/7/openhouses");

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: "Failed to fetch open houses" });
    });
});

describe("GET /api/health", () => {
    test("reports a connected database", async () => {
        pool.query.mockResolvedValueOnce([[{ 1: 1 }]]);

        const res = await request(app).get("/api/health");

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: "ok", database: "connected" });
    });

    test("reports a disconnected database with 500", async () => {
        pool.query.mockRejectedValueOnce(new Error("down"));

        const res = await request(app).get("/api/health");

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ status: "error", database: "disconnected" });
    });
});
