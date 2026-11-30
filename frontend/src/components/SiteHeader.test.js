import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SiteHeader from "./SiteHeader";
import { resetFavoritesCache, FAVORITES_STORAGE_KEY } from "../hooks/useFavorites";

function renderAt(path) {
    render(
        <MemoryRouter
            initialEntries={[path]}
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
            <SiteHeader />
        </MemoryRouter>
    );
}

beforeEach(() => {
    window.localStorage.clear();
    resetFavoritesCache();
});

test("shows a muted 0 badge when there are no favorites", () => {
    renderAt("/");
    const badge = within(screen.getByRole("link", { name: /Favorites/ })).getByText("0");
    expect(badge).toHaveClass("is-empty");
});

test("shows the saved count", () => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([{ id: 1 }, { id: 2 }]));
    resetFavoritesCache();
    renderAt("/");

    const badge = within(screen.getByRole("link", { name: /Favorites/ })).getByText("2");
    expect(badge).not.toHaveClass("is-empty");
});

test("highlights the link for the current page", () => {
    renderAt("/favorites");
    expect(screen.getByRole("link", { name: /Favorites/ })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Listings" })).not.toHaveClass("active");
});
