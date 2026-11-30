import { render, screen, fireEvent, within } from "@testing-library/react";
import Pagination from "./Pagination";

test("disables Previous button on first page", () => {
    const mockPageChange = jest.fn();

    render (
        <Pagination
            currentPage={1}
            totalPages={10}
            onPageChange={mockPageChange}
        />
    );

    expect(screen.getByRole("button", {name: "Previous"})).toBeDisabled();
})

test("disables Next button on last page", () => {
    const mockPageChange = jest.fn();

    render (
        <Pagination
            currentPage={10}
            totalPages={10}
            onPageChange={mockPageChange}
        />
    );

    expect(screen.getByRole("button", {name: "Next"})).toBeDisabled();
});

test("clicking a page number calls onPageChange", () => {
    const mockPageChange = jest.fn();

    render(
        <Pagination
            currentPage={1}
            totalPages={10}
            onPageChange={mockPageChange}
        />
    );

    fireEvent.click(screen.getByRole("button", { name: "3" }));

    expect(mockPageChange).toHaveBeenCalledWith(3);
});

test("Previous and Next buttons navigate correctly", () => {
    const mockPageChange = jest.fn();

    render(
        <Pagination
            currentPage={5}
            totalPages={10}
            onPageChange={mockPageChange}
        />
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(mockPageChange).toHaveBeenCalledWith(4);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(mockPageChange).toHaveBeenCalledWith(6);
});

test("displays ellipses for middle pages", () => {
    const mockPageChange = jest.fn();

    render(
        <Pagination
            currentPage={5}
            totalPages={24}
            onPageChange={mockPageChange}
        />
    );

    expect(screen.getAllByText("...")).toHaveLength(2);

    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "4" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "6" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "24" })).toBeInTheDocument();
});

test("hides pagination when there is only one page", () => {
    const mockPageChange = jest.fn();

    render(
        <Pagination
            currentPage={1}
            totalPages={1}
            onPageChange={mockPageChange}
        />
    );

    expect(
        screen.queryByRole("navigation", { name: "Property pagination" })
    ).not.toBeInTheDocument();
});

test("does not duplicate the last page number near the end", () => {
    const mockPageChange = jest.fn();

    render(
        <Pagination
            currentPage={23}
            totalPages={24}
            onPageChange={mockPageChange}
        />
    );

    expect(
        screen.getAllByRole("button", { name: "24" })
    ).toHaveLength(1);

    expect(
        screen.getAllByRole("button", { name: "1" })
    ).toHaveLength(1);

    expect(
        screen.getByRole("button", { name: "23" })
    ).toHaveAttribute("aria-current", "page");
});

describe("edge cases", () => {
    function showPagination(currentPage, totalPages, onPageChange = jest.fn()) {
        render(
            <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={onPageChange}
            />
        );
        return onPageChange;
    }

    function pageLabels() {
        // Page buttons and "..." markers, in the order they appear
        const nav = screen.getByRole("navigation", { name: "Property pagination" });
        return within(nav)
            .getAllByText(/^(\d+|\.\.\.)$/)
            .map((element) => element.textContent);
    }

    test("hides pagination when there are no results", () => {
        showPagination(1, 0);
        expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });

    test("shows every page without ellipsis when there are only a few", () => {
        showPagination(1, 5);
        expect(pageLabels()).toEqual(["1", "2", "3", "4", "5"]);
    });

    test("shows one ellipsis after the first pages", () => {
        showPagination(1, 20);
        expect(pageLabels()).toEqual(["1", "2", "3", "4", "...", "20"]);
    });

    test("shows one ellipsis before the last pages", () => {
        showPagination(20, 20);
        expect(pageLabels()).toEqual(["1", "...", "17", "18", "19", "20"]);
    });

    test("fills a one-page gap with the number instead of an ellipsis", () => {
        // Pages 1 and 3 are visible, so 2 is shown rather than "..."
        showPagination(4, 20);
        expect(pageLabels().slice(0, 5)).toEqual(["1", "2", "3", "4", "5"]);
    });

    test("marks only the current page with aria-current", () => {
        showPagination(5, 24);
        const current = screen.getAllByRole("button").filter(
            (button) => button.getAttribute("aria-current") === "page"
        );
        expect(current).toHaveLength(1);
        expect(current[0]).toHaveTextContent("5");
    });

    test("both arrows are enabled on a middle page", () => {
        showPagination(5, 24);
        expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
        expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    });

    test("clicking the first and last page buttons jumps directly", () => {
        const onPageChange = showPagination(10, 24);
        fireEvent.click(screen.getByRole("button", { name: "1" }));
        fireEvent.click(screen.getByRole("button", { name: "24" }));
        expect(onPageChange.mock.calls).toEqual([[1], [24]]);
    });

    test("the ellipsis is not clickable", () => {
        showPagination(10, 24);
        expect(screen.queryByRole("button", { name: "..." })).not.toBeInTheDocument();
    });
});
