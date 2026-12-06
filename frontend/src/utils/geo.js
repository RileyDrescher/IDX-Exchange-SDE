// Some listings have no coordinates, or 0 / "0.000000000000000" in place of
// a real value. A 0,0 point is in the Atlantic Ocean off Africa, so it is
// treated as missing rather than drawn as a map of open water. DECIMAL
// columns arrive from mysql2 as strings, so values are converted first.
export function hasValidCoordinates(latitude, longitude) {
    if (latitude === null || latitude === undefined || latitude === "") {
        return false;
    }
    if (longitude === null || longitude === undefined || longitude === "") {
        return false;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    return Number.isFinite(lat)
        && Number.isFinite(lng)
        && lat !== 0
        && lng !== 0
        && Math.abs(lat) <= 90
        && Math.abs(lng) <= 180;
}
