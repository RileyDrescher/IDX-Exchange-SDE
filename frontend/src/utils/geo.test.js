import { hasValidCoordinates } from "./geo";

test("accepts real coordinates as numbers or DECIMAL strings", () => {
    expect(hasValidCoordinates(33.68, -117.82)).toBe(true);
    expect(hasValidCoordinates("33.684000000000000", "-117.826000000000000")).toBe(true);
});

test.each([
    [null, -117.8],
    [33.6, undefined],
    ["", ""],
    [0, 0],
    ["0.000000000000000", "0.000000000000000"],
    [33.6, 0],
    ["abc", -117.8],
    [95, -117.8],
    [33.6, -200]
])("rejects missing, zero or impossible coordinates (%p, %p)", (lat, lng) => {
    expect(hasValidCoordinates(lat, lng)).toBe(false);
});
