import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useParams } from "react-router-dom";
import PropertyCard from "./PropertyCard";
import { resetFavoritesCache } from "../hooks/useFavorites";

const property = {
    id: 42,
    L_Address: "42 Ocean Ave",
    L_SystemPrice: 1250000,
    L_City: "Irvine",
    L_State: "CA",
    L_Keyword2: 3,
    LM_Dec_3: "2.5",
    LM_Int2_3: 1800,
    L_Photos: null
};

function renderCard() {
    render(
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }} initialEntries={["/"]}>
            <Routes>
                <Route path="/" element={<PropertyCard property={property} />} />
                <Route path="/property/:id" element={<p>Detail page</p>} />
            </Routes>
        </MemoryRouter>
    );
}

beforeEach(() => {
    window.localStorage.clear();
    resetFavoritesCache();
});

test("shows price, address and stats", () => {
    renderCard();
    expect(screen.getByText("$1,250,000")).toBeInTheDocument();
    expect(screen.getByText("42 Ocean Ave")).toBeInTheDocument();
    expect(screen.getByText("2.5")).toBeInTheDocument();
});

test("heart toggles favorite without navigating", () => {
    renderCard();

    const heart = screen.getByRole("button", { name: "Save 42 Ocean Ave to favorites" });
    expect(heart).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(heart);

    expect(screen.queryByText("Detail page")).not.toBeInTheDocument();
    expect(
        screen.getByRole("button", { name: "Remove 42 Ocean Ave from favorites" })
    ).toHaveAttribute("aria-pressed", "true");
});

test("clicking the card details still navigates", () => {
    renderCard();
    fireEvent.click(screen.getByText("42 Ocean Ave"));
    expect(screen.getByText("Detail page")).toBeInTheDocument();
});

test("handles a missing price", () => {
    render(
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <PropertyCard property={{ ...property, L_SystemPrice: null }} />
        </MemoryRouter>
    );
    expect(screen.getByText("Price on request")).toBeInTheDocument();
});

describe("rendering and navigation", () => {
    function renderAt(cardProperty) {
        render(
            <MemoryRouter
                initialEntries={["/"]}
                future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
            >
                <Routes>
                    <Route path="/" element={<PropertyCard property={cardProperty} />} />
                    <Route path="/property/:id" element={<DetailStub />} />
                </Routes>
            </MemoryRouter>
        );
    }

    function DetailStub() {
        const { id } = useParams();
        return <p>Detail for {id}</p>;
    }

    test("renders location, beds, baths and square feet", () => {
        renderAt(property);

        expect(screen.getByText("Irvine, CA")).toBeInTheDocument();
        expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
            "3 Beds",
            "2.5 Baths",
            "1,800 Sqft"
        ]);
    });

    test("the details link points at this property's detail page", () => {
        renderAt(property);
        expect(screen.getByRole("link")).toHaveAttribute("href", "/property/42");
    });

    test("clicking the price navigates to the detail page for its id", () => {
        renderAt(property);
        fireEvent.click(screen.getByText("$1,250,000"));
        expect(screen.getByText("Detail for 42")).toBeInTheDocument();
    });

    test("shows the first photo and a counter when photos exist", () => {
        renderAt({ ...property, L_Photos: '["a.jpg","b.jpg","c.jpg"]' });

        expect(screen.getByRole("img")).toHaveAttribute("src", "a.jpg");
        expect(screen.getByText("1 / 3")).toBeInTheDocument();
    });

    test("photo arrows change the photo without navigating", () => {
        renderAt({ ...property, L_Photos: '["a.jpg","b.jpg","c.jpg"]' });

        fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
        expect(screen.getByRole("img")).toHaveAttribute("src", "b.jpg");

        fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
        fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
        expect(screen.getByRole("img")).toHaveAttribute("src", "c.jpg");   // wraps around

        expect(screen.queryByText(/Detail for/)).not.toBeInTheDocument();
    });

    test("shows a placeholder when there are no photos", () => {
        renderAt(property);
        expect(screen.getByText("No Photo Available")).toBeInTheDocument();
        expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    test("shows fallbacks for missing address and stats", () => {
        renderAt({ id: 9 });
        expect(screen.getByText("Address not listed")).toBeInTheDocument();
        expect(screen.getAllByText("—")).toHaveLength(3);
    });
});
