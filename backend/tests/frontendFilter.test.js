'EOF'
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import vm from "node:vm";

// Loads js/store.js the way a browser would, with a fake localStorage.
function loadNyumba() {
  const source = fs.readFileSync(new URL("../../js/store.js", import.meta.url), "utf8");
  const sandbox = { localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source + "\n;globalThis.__Nyumba = Nyumba;", sandbox);
  return sandbox.__Nyumba;
}

const sample = [
  { title: "Cheap bedsitter", location: "Umoja", neighbourhood: "Umoja", category: "Bedsitter", rent: 8000, bedrooms: 0, amenities: ["Security"], createdAt: "2026-11-01T00:00:00Z" },
  { title: "Big flat", location: "Karen", neighbourhood: "Karen", category: "3 BR", rent: 60000, bedrooms: 3, amenities: ["Parking", "Security"], createdAt: "2026-11-10T00:00:00Z" },
  { title: "Mid flat", location: "Ruaka", neighbourhood: "Ruaka", category: "1 BR", rent: 20000, bedrooms: 1, amenities: ["Parking"], createdAt: "2026-11-05T00:00:00Z" }
];

describe("Nyumba.filterListings", () => {
  const N = loadNyumba();

  it("searches by title or location", () => {
    expect(N.filterListings(sample, { q: "karen" })).toHaveLength(1);
  });
  it("filters by rent range", () => {
    expect(N.filterListings(sample, { min: "10000", max: "30000" }).map((x) => x.title)).toEqual(["Mid flat"]);
  });
  it("requires every ticked amenity", () => {
    expect(N.filterListings(sample, { amenities: ["Parking", "Security"] })).toHaveLength(1);
  });
  it("sorts by lowest rent and by newest", () => {
    expect(N.filterListings(sample, { sort: "lowest" })[0].rent).toBe(8000);
    expect(N.filterListings(sample, { sort: "newest" })[0].title).toBe("Big flat");
  });
});
EOF
