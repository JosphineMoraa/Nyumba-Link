import { describe, expect, it } from "vitest";
import { buildListingQuery, readPagination } from "../src/utils/listingQuery.js";

describe("buildListingQuery", () => {
  it("builds an empty filter and newest-first sort by default", () => {
    const { filter, sort } = buildListingQuery({});
    expect(filter).toEqual({});
    expect(sort).toEqual({ createdAt: -1, _id: -1 });
  });

  it("sorts by lowest rent", () => {
    expect(buildListingQuery({ sort: "lowest" }).sort.rent).toBe(1);
  });

  it("searches title, location and neighbourhood case-insensitively", () => {
    const { filter } = buildListingQuery({ q: "ruaka" });
    expect(filter.$or).toHaveLength(3);
    expect(filter.$or[0].title.test("One-bedroom in RUAKA")).toBe(true);
  });

  it("escapes regex characters in the search text", () => {
    const { filter } = buildListingQuery({ q: ".*" });
    expect(filter.$or[0].title.test("anything at all")).toBe(false);
  });

  it("applies rent range, category, area and bedrooms", () => {
    const { filter } = buildListingQuery({ min: "8000", max: "20000", type: "1 BR", area: "kilimani", beds: "4" });
    expect(filter.rent).toEqual({ $gte: 8000, $lte: 20000 });
    expect(filter.category).toBe("1 BR");
    expect(filter.neighbourhood.test("Kilimani")).toBe(true);
    expect(filter.neighbourhood.test("Kilimani West")).toBe(false);
    expect(filter.bedrooms).toEqual({ $gte: 4 });
  });

  it("treats 0 bedrooms as bedsitter or studio", () => {
    expect(buildListingQuery({ beds: "0" }).filter.bedrooms).toBe(0);
  });

  it("requires every chosen amenity, from repeated or comma-separated params", () => {
    expect(buildListingQuery({ amenity: ["Parking", "Wi-Fi"] }).filter.amenities).toEqual({ $all: ["Parking", "Wi-Fi"] });
    expect(buildListingQuery({ amenity: "Parking,Security" }).filter.amenities).toEqual({ $all: ["Parking", "Security"] });
  });

  it("ignores operator objects sent in the query string (NoSQL injection)", () => {
    const { filter } = buildListingQuery({ type: { $ne: "x" }, q: { $gt: "" }, min: { $gt: 0 } });
    expect(filter).toEqual({});
  });
});

describe("readPagination", () => {
  it("uses defaults and caps the page size", () => {
    expect(readPagination({})).toEqual({ page: 1, limit: 12, skip: 0 });
    expect(readPagination({ page: "3", limit: "500" })).toEqual({ page: 3, limit: 50, skip: 100 });
  });
});
