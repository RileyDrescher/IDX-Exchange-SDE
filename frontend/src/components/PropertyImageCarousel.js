import { useState } from "react";
import { parsePhotos } from "../utils/photos";
import PropTypes from "prop-types";
import { photosDataType } from "../utils/propTypes";

function PropertyImageCarousel({ photosData, alt }) {
    const [currentIndex, setCurrentIndex] = useState(0);

    // Parse the photos received from the property
    const photos = parsePhotos(photosData);
    function handlePrevious(event) {
    event.preventDefault();
    event.stopPropagation();

    // Adding photos.length before % keeps the index positive, because
    // in JavaScript -1 % 5 is -1, not 4. This wraps from the first photo
    // back to the last.
    setCurrentIndex((prev) =>
        (prev - 1 + photos.length) % photos.length
    );
}

function handleNext(event) {
    event.preventDefault();
    event.stopPropagation();

    setCurrentIndex((prev) =>
        (prev + 1) % photos.length
    );
}

    return (
    <div className="property-image-carousel">
        {photos.length === 0 ? (
            <div className="property-image-placeholder">
                No Photo Available
            </div>
        ) : (
            <>
                <img
                    src={photos[currentIndex]}
                    alt={`${alt || "Property"} (${currentIndex + 1} of ${photos.length})`}
                    className="property-image"
                />

                {photos.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={handlePrevious}
                            aria-label="Previous photo"
                        >
                            &#10094;
                        </button>

                        <span className="photo-counter">
                            {currentIndex + 1} / {photos.length}
                        </span>

                        <button
                            type="button"
                            onClick={handleNext}
                            aria-label="Next photo"
                        >
                            &#10095;
                        </button>
                    </>
                )}
            </>
        )}
    </div>
);
}

PropertyImageCarousel.propTypes = {
    photosData: photosDataType,
    alt: PropTypes.string
};

export default PropertyImageCarousel;
