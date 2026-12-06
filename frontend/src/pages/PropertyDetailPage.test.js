import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import PropertyDetailPage from "./PropertyDetailPage";
import { fetchPropertyDetail, fetchPropertyOpenHouses } from "../api/client";
import { resetFavoritesCache } from "../hooks/useFavorites";

jest.mock("../api/client");

const fullProperty = {
    id: 53,
    L_Address: "1461 Laurel Way",
    L_City: "BEVERLY HILLS",
    L_State: "CA",
    L_Zip: "90210",
    L_SystemPrice: 3950000,
    L_Keyword2: 4,
    LM_Dec_3: "5.0",
    LM_Int2_3: 3677,
    LMD_MP_Latitude: "34.098",
    LMD_MP_Longitude: "-118.413",
    L_Photos: '["a.jpg","b.jpg"]',
    L_Remarks: "Hillside home with views."
};

function renderDetail() {
    render(
        <MemoryRouter
            initialEntries={["/property/53"]}
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
            <Routes>
                <Route path="/property/:id" element={<PropertyDetailPage />} />
            </Routes>
        </MemoryRouter>
    );
}

beforeEach(() => {
    jest.resetAllMocks();
    window.localStorage.clear();
    resetFavoritesCache();
    fetchPropertyOpenHouses.mockResolvedValue([]);
});

test("shows the property's price, normalized city, stats and map", async () => {
    fetchPropertyDetail.mockResolvedValue(fullProperty);
    renderDetail();

    expect(await screen.findByRole("heading", { name: "1461 Laurel Way" })).toBeInTheDocument();
    expect(screen.getByText("$3,950,000")).toBeInTheDocument();
    expect(screen.getByText("Beverly Hills, CA 90210")).toBeInTheDocument();
    expect(screen.getByText(/4 Beds \| 5 Baths \| 3,677 Sqft/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Get Directions" })).toBeInTheDocument();
    expect(fetchPropertyDetail).toHaveBeenCalledWith("53");
});

test("handles a listing with missing price, beds, baths, coordinates and photos", async () => {
    fetchPropertyDetail.mockResolvedValue({
        id: 53,
        L_Address: null,
        L_City: "irvine",
        L_State: "CA",
        L_SystemPrice: 0,
        L_Keyword2: null,
        LM_Dec_3: null,
        LM_Int2_3: null,
        LMD_MP_Latitude: "0.000000000000000",
        LMD_MP_Longitude: "0.000000000000000",
        L_Photos: "not json"
    });
    renderDetail();

    expect(await screen.findByRole("heading", { name: "Address not listed" })).toBeInTheDocument();
    expect(screen.getByText("Price on request")).toBeInTheDocument();
    expect(screen.getByText("Irvine, CA")).toBeInTheDocument();
    expect(screen.getByText(/— Beds \| — Baths \| — Sqft/)).toBeInTheDocument();
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Get Directions" })).not.toBeInTheDocument();
    expect(screen.getByText("No Photo Available")).toBeInTheDocument();
    expect(screen.getByText("No description available.")).toBeInTheDocument();
});

test("shows open houses with remarks pulled from the all_data JSON", async () => {
    fetchPropertyDetail.mockResolvedValue(fullProperty);
    fetchPropertyOpenHouses.mockResolvedValue([
        {
            id: 1,
            OpenHouseDate: "2026-12-12",
            OH_StartTime: "13:00:00",
            OH_EndTime: "16:00:00",
            all_data: JSON.stringify({ OpenHouseRemarks: "Bring ID" })
        },
        {
            id: 2,
            OpenHouseDate: "2026-12-13",
            OH_StartTime: "10:00:00",
            OH_EndTime: "12:00:00",
            all_data: "{broken"
        }
    ]);
    renderDetail();

    expect(await screen.findByText("December 12, 2026")).toBeInTheDocument();
    expect(screen.getByText("1:00 PM - 4:00 PM")).toBeInTheDocument();
    expect(screen.getByText("Bring ID")).toBeInTheDocument();
    expect(screen.getByText("December 13, 2026")).toBeInTheDocument();
    expect(screen.getAllByText(/Remarks:/)).toHaveLength(1);
});

test("says when there are no open houses", async () => {
    fetchPropertyDetail.mockResolvedValue(fullProperty);
    renderDetail();

    expect(await screen.findByText("No open houses scheduled.")).toBeInTheDocument();
});

test("keeps the page usable when open houses fail to load", async () => {
    fetchPropertyDetail.mockResolvedValue(fullProperty);
    fetchPropertyOpenHouses.mockRejectedValue(new Error("HTTP 500"));
    renderDetail();

    expect(await screen.findByText("Unable to load open houses.")).toBeInTheDocument();
    expect(screen.getByText("$3,950,000")).toBeInTheDocument();
});

test("shows an error with a way back when the property can't be loaded", async () => {
    fetchPropertyDetail.mockRejectedValue(new Error("Failed to fetch property details: HTTP 404"));
    renderDetail();

    expect(await screen.findByText(/Failed to load property: .*HTTP 404/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← Back to Listings" })).toHaveAttribute("href", "/");
});
