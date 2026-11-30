import PropTypes from "prop-types";
function Pagination({ currentPage, totalPages, onPageChange}) {

    // Decide which page numbers are worth showing: the first and last page,
    // the current page with one neighbour on each side, and the first/last
    // four pages when the user is near either end (so the bar doesn't jump
    // around while clicking through pages 1-3). Everything else collapses.
    const pages =[];

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1 || (currentPage <= 3 && i <= 4) || 
            (currentPage >= totalPages - 2 && i >= totalPages - 3)) {
            pages.push(i);
        }
    }

    // Walk the chosen pages and fill the gaps between them. A gap of exactly
    // one page shows that page number, because "..." would take the same
    // space and hide a clickable page. Bigger gaps become "...".
    const displayPages = [];
    
    for (let i = 0; i < pages.length; i++) {
        if (i > 0) {
            const gap = pages[i] - pages[i - 1];
            
            if (gap === 2) {
                displayPages.push(pages[i-1] + 1);
            } else if (gap > 2) {
                displayPages.push("...");
            }
        }

        displayPages.push(pages[i]);
    }

    // Nothing to paginate with zero or one page of results.
    if (totalPages <= 1) {
        return null;
    }

    return (
        <nav aria-label="Property pagination">
            <button
                disabled={currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
            >
                Previous
            </button>

            {displayPages.map((page, index) => (
                page === "..." ? (
                    <span key={`ellipsis-${index}`}>
                        ...
                    </span>
                ) : (
                    <button
                        key={page}
                        onClick={() => onPageChange(page)}
                        aria-current={page === currentPage ? "page" : undefined}
                    >
                        {page}
                </button>
                )
            ))}

            <button
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}    
            >
                Next
            </button>

        </nav>
    );
}

Pagination.propTypes = {
    currentPage: PropTypes.number.isRequired,
    totalPages: PropTypes.number.isRequired,
    onPageChange: PropTypes.func.isRequired
};

export default Pagination;