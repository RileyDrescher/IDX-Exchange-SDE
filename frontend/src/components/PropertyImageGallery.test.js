import { render, screen, fireEvent } from "@testing-library/react";
import PropertyImageGallery from "./PropertyImageGallery";

const photos = '["a.jpg","b.jpg","c.jpg"]';

function mainImage() {
    return screen.getByAltText(/^House \(\d+ of 3\)$/, { selector: ".gallery-main-image" });
}

test("shows a placeholder when there are no photos", () => {
    render(<PropertyImageGallery photosData={null} alt="House" />);
    expect(screen.getByText("No Photo Available")).toBeInTheDocument();
});

test("shows the first photo and one thumbnail per photo", () => {
    render(<PropertyImageGallery photosData={photos} alt="House" />);

    expect(mainImage()).toHaveAttribute("src", "a.jpg");
    expect(screen.getAllByRole("button", { name: /View photo/ })).toHaveLength(3);
    expect(screen.getByRole("button", { name: "View photo 1" })).toHaveClass("active");
});

test("clicking a thumbnail switches the main photo", () => {
    render(<PropertyImageGallery photosData={photos} alt="House" />);

    fireEvent.click(screen.getByRole("button", { name: "View photo 3" }));

    expect(mainImage()).toHaveAttribute("src", "c.jpg");
    expect(screen.getByRole("button", { name: "View photo 3" })).toHaveClass("active");
});

describe("lightbox", () => {
    function openLightbox() {
        render(<PropertyImageGallery photosData={photos} alt="House" />);
        fireEvent.click(mainImage());
    }

    test("opens on main image click with a counter", () => {
        openLightbox();
        expect(screen.getByRole("button", { name: "Close gallery" })).toBeInTheDocument();
        expect(screen.getByText("1 / 3")).toBeInTheDocument();
    });

    test("arrows move through photos and wrap around", () => {
        openLightbox();

        fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
        expect(screen.getByText("2 / 3")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
        fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
        expect(screen.getByText("3 / 3")).toBeInTheDocument();
    });

    test("clicking an arrow or the photo does not close it", () => {
        openLightbox();

        fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
        // The lightbox repeats the main image's alt text; the second match is the big one
        fireEvent.click(screen.getAllByAltText("House (2 of 3)")[1]);

        expect(screen.getByRole("dialog", { name: "Photo gallery" })).toBeInTheDocument();
    });

    test("closes with the close button", () => {
        openLightbox();
        fireEvent.click(screen.getByRole("button", { name: "Close gallery" }));
        expect(screen.queryByRole("button", { name: "Close gallery" })).not.toBeInTheDocument();
    });

    test("closes when the dark backdrop is clicked", () => {
        openLightbox();
        fireEvent.click(screen.getByRole("dialog", { name: "Photo gallery" }));
        expect(screen.queryByRole("button", { name: "Close gallery" })).not.toBeInTheDocument();
    });

    test("closes with the Escape key", () => {
        openLightbox();
        fireEvent.keyDown(window, { key: "Enter" });
        expect(screen.getByRole("button", { name: "Close gallery" })).toBeInTheDocument();

        fireEvent.keyDown(window, { key: "Escape" });
        expect(screen.queryByRole("button", { name: "Close gallery" })).not.toBeInTheDocument();
    });

    test("hides arrows when there is only one photo", () => {
        render(<PropertyImageGallery photosData='["only.jpg"]' alt="House" />);
        fireEvent.click(screen.getByAltText("House (1 of 1)", { selector: ".gallery-main-image" }));

        expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
        expect(screen.getByText("1 / 1")).toBeInTheDocument();
    });
});
