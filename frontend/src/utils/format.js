function isNumeric(value) {
    return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}

// 1250000 -> "$1,250,000". The MLS feed uses NULL and 0 for "no price
// listed", and a $0 home would mislead buyers, so both show a label instead.
export function formatPrice(value) {
    return isNumeric(value) && Number(value) > 0
        ? `$${Number(value).toLocaleString()}`
        : "Price on request";
}

// 1800 -> "1,800"; "2.5" -> "2.5"; missing values -> "—"
export function formatNumber(value) {
    return isNumeric(value)
        ? Number(value).toLocaleString()
        : "—";
}

// City names arrive in mixed casing ("irvine", "IRVINE", "Irvine"). Fully
// lower- or upper-case names are title-cased for display; names that already
// mix cases are left alone so spellings like "McKinney" survive.
export function formatCity(value) {
    if (typeof value !== "string" || !value.trim()) {
        return "";
    }

    const city = value.trim();

    if (city !== city.toLowerCase() && city !== city.toUpperCase()) {
        return city;
    }

    return city
        .toLowerCase()
        .replace(/(^|[\s-])([a-z])/g, (match, separator, letter) => separator + letter.toUpperCase());
}
