import { render, screen, fireEvent, within } from "@testing-library/react";
import PropertyFilters from "./PropertyFilters";


test("renders all six property filters", () => {
    const mockSearch = jest.fn();

    render(<PropertyFilters onSearch={mockSearch} />);
    expect(screen.getByPlaceholderText("City")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("ZIP Code")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Min Price")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Max Price")).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
});

test("submits city filter when Search is clicked", () => {
    const mockSearch = jest.fn();

    render(<PropertyFilters onSearch={mockSearch} />);

    fireEvent.change(screen.getByPlaceholderText("City"), {
        target: { value: "Lathrop" }
    });

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
        expect(mockSearch).toHaveBeenCalledWith(
        expect.objectContaining({ city: "Lathrop" })
    );
});

test("clears filters when Clear Filters is clicked", () => {
    const mockSearch = jest.fn();

    render(<PropertyFilters onSearch={mockSearch} />);

    fireEvent.change(screen.getByPlaceholderText("City"), {
        target: { value: "Lathrop" }
    });

    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));

    expect(screen.getByPlaceholderText("City")).toHaveValue("");
    expect(mockSearch).toHaveBeenCalledWith({});
});

describe("full form behavior", () => {
    function fillAll() {
        fireEvent.change(screen.getByPlaceholderText("City"), { target: { value: "Irvine" } });
        fireEvent.change(screen.getByPlaceholderText("ZIP Code"), { target: { value: "92618" } });
        fireEvent.change(screen.getByPlaceholderText("Min Price"), { target: { value: "500000" } });
        fireEvent.change(screen.getByPlaceholderText("Max Price"), { target: { value: "900000" } });
        fireEvent.change(screen.getByLabelText("Bedrooms"), { target: { value: "3" } });
        fireEvent.change(screen.getByLabelText("Bathrooms"), { target: { value: "2" } });
    }

    test("renders every input with its options and both buttons", () => {
        render(<PropertyFilters onSearch={jest.fn()} />);

        expect(screen.getByLabelText("City")).toHaveValue("");
        expect(screen.getByLabelText("ZIP code")).toHaveValue("");
        expect(screen.getByLabelText("Minimum price")).toHaveAttribute("type", "number");
        expect(screen.getByLabelText("Maximum price")).toHaveAttribute("type", "number");
        expect(screen.getByLabelText("Bedrooms")).toHaveValue("");
        expect(screen.getByLabelText("Bathrooms")).toHaveValue("");

        // "Any" plus 1 through 5
        expect(within(screen.getByLabelText("Bedrooms")).getAllByRole("option")).toHaveLength(6);
        expect(within(screen.getByLabelText("Bathrooms")).getAllByRole("option")).toHaveLength(6);

        expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Clear Filters" })).toBeInTheDocument();
    });

    test("calls onSearch once with every filter value", () => {
        const onSearch = jest.fn();
        render(<PropertyFilters onSearch={onSearch} />);

        fillAll();
        fireEvent.click(screen.getByRole("button", { name: "Search" }));

        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(onSearch).toHaveBeenCalledWith({
            city: "Irvine",
            zipcode: "92618",
            minPrice: "500000",
            maxPrice: "900000",
            beds: "3",
            baths: "2"
        });
    });

    test("sends empty strings for filters the user left blank", () => {
        const onSearch = jest.fn();
        render(<PropertyFilters onSearch={onSearch} />);

        fireEvent.change(screen.getByLabelText("Bedrooms"), { target: { value: "4" } });
        fireEvent.click(screen.getByRole("button", { name: "Search" }));

        expect(onSearch).toHaveBeenCalledWith({
            city: "",
            zipcode: "",
            minPrice: "",
            maxPrice: "",
            beds: "4",
            baths: ""
        });
    });

    test("submits when Enter is pressed in the form", () => {
        const onSearch = jest.fn();
        render(<PropertyFilters onSearch={onSearch} />);

        fireEvent.change(screen.getByPlaceholderText("City"), { target: { value: "Irvine" } });
        fireEvent.submit(screen.getByRole("form", { name: "Filter properties" }));

        expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ city: "Irvine" }));
    });

    test("does not search while the user is still typing", () => {
        const onSearch = jest.fn();
        render(<PropertyFilters onSearch={onSearch} />);

        fillAll();

        expect(onSearch).not.toHaveBeenCalled();
    });

    test("Clear Filters resets every field and searches with no filters", () => {
        const onSearch = jest.fn();
        render(<PropertyFilters onSearch={onSearch} />);

        fillAll();
        fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));

        ["City", "ZIP code", "Minimum price", "Maximum price"].forEach((label) => {
            expect(screen.getByLabelText(label)).toHaveValue(label.includes("price") ? null : "");
        });
        expect(screen.getByLabelText("Bedrooms")).toHaveValue("");
        expect(screen.getByLabelText("Bathrooms")).toHaveValue("");
        expect(onSearch).toHaveBeenCalledWith({});
    });
});

test("labels match the API's exact-match behavior", () => {
    render(<PropertyFilters onSearch={jest.fn()} />);

    expect(screen.getByRole("option", { name: "3 beds" })).toHaveValue("3");
    expect(screen.getByRole("option", { name: "1 bath" })).toHaveValue("1");
    expect(screen.queryByRole("option", { name: /\+/ })).not.toBeInTheDocument();
});
