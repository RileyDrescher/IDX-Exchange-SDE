import { formatPrice, formatNumber, formatCity } from "./format";

test("formatPrice adds a dollar sign and thousands separators", () => {
    expect(formatPrice(1250000)).toBe("$1,250,000");
    expect(formatPrice("995000")).toBe("$995,000");
});

test("formatPrice handles missing values", () => {
    expect(formatPrice(null)).toBe("Price on request");
    expect(formatPrice(undefined)).toBe("Price on request");
    expect(formatPrice("")).toBe("Price on request");
    expect(formatPrice("abc")).toBe("Price on request");
});

test("formatPrice treats a zero or negative price as not listed", () => {
    expect(formatPrice(0)).toBe("Price on request");
    expect(formatPrice("0")).toBe("Price on request");
    expect(formatPrice(-1)).toBe("Price on request");
});

test("formatNumber keeps a real zero (e.g. a studio with 0 beds)", () => {
    expect(formatNumber(0)).toBe("0");
});

test("formatCity normalizes all-lowercase and all-uppercase names", () => {
    expect(formatCity("irvine")).toBe("Irvine");
    expect(formatCity("IRVINE")).toBe("Irvine");
    expect(formatCity("  los angeles ")).toBe("Los Angeles");
    expect(formatCity("SAN JUAN CAPISTRANO")).toBe("San Juan Capistrano");
    expect(formatCity("winston-salem")).toBe("Winston-Salem");
});

test("formatCity keeps names that are already mixed case", () => {
    expect(formatCity("Irvine")).toBe("Irvine");
    expect(formatCity("McKinney")).toBe("McKinney");
});

test("formatCity returns an empty string for missing values", () => {
    expect(formatCity(null)).toBe("");
    expect(formatCity("   ")).toBe("");
});

test("formatNumber formats decimals and thousands", () => {
    expect(formatNumber(1800)).toBe("1,800");
    expect(formatNumber("2.5")).toBe("2.5");
});

test("formatNumber shows a dash for missing values", () => {
    expect(formatNumber(null)).toBe("—");
    expect(formatNumber("")).toBe("—");
});
