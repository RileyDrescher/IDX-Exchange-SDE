import { render, screen } from "@testing-library/react";
import PropertyMap from "./PropertyMap";

const ORIGINAL_ENV = process.env;

beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
});

afterAll(() => {
    process.env = ORIGINAL_ENV;
});

test("renders nothing without coordinates", () => {
    const { container } = render(<PropertyMap latitude={null} longitude="-117.8" />);
    expect(container).toBeEmptyDOMElement();
});

test.each([
    ["0.000000000000000", "0.000000000000000"],
    [0, -117.8],
    ["", ""]
])("renders nothing for placeholder coordinates (%p, %p)", (lat, lng) => {
    const { container } = render(<PropertyMap latitude={lat} longitude={lng} />);
    expect(container).toBeEmptyDOMElement();
});

test("embeds a Google map when an API key is configured", () => {
    process.env.REACT_APP_GOOGLE_MAPS_API_KEY = "test-key";

    render(<PropertyMap latitude="33.68" longitude="-117.82" />);

    const map = screen.getByTitle("Property Location Map");
    expect(map.getAttribute("src")).toContain("key=test-key");
    expect(map.getAttribute("src")).toContain(encodeURIComponent("33.68,-117.82"));
});

test("explains the missing key instead of showing a broken map", () => {
    delete process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

    render(<PropertyMap latitude="33.68" longitude="-117.82" />);

    expect(screen.queryByTitle("Property Location Map")).not.toBeInTheDocument();
    expect(screen.getByText(/API key is not configured/)).toBeInTheDocument();
});

test("always links to directions in a new tab", () => {
    render(<PropertyMap latitude="33.68" longitude="-117.82" />);

    const link = screen.getByRole("link", { name: "Get Directions" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link.getAttribute("href")).toContain("destination=33.68%2C-117.82");
});
