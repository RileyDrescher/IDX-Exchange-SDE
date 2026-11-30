// L_Photos holds the listing's photo URLs as JSON text, e.g. '["a.jpg","b.jpg"]'.
// The MLS feed isn't consistent: some rows are NULL, empty, not valid JSON or
// contain blank entries. Parsing must never throw, because one bad row would
// otherwise crash the whole listings grid. Anything unusable becomes [], which
// the UI shows as "No Photo Available".
export function parsePhotos(photosData) {
    try {
        if (!photosData) {
            return [];
        }

        const photos = typeof photosData === "string"
            ? JSON.parse(photosData)
            : photosData;

        if (!Array.isArray(photos)) {
            return [];
        }

        return photos.filter(
            (photo) => typeof photo === "string" && photo.trim()
        );
    } catch {
        return [];
    }
}
