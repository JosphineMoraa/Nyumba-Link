import { describe, expect, it } from "vitest";
import { summarizeReviews } from "../src/utils/ratings.js";

const review = (overrides = {}) => ({
  water: 4, security: 4, condition: 4, affordability: 4, recommend: true, reported: false, ...overrides
});

describe("summarizeReviews", () => {
  it("returns null when there are no counted reviews", () => {
    expect(summarizeReviews([])).toBeNull();
    expect(summarizeReviews([review({ reported: true })])).toBeNull();
  });

  it("averages each score and the overall rating", () => {
    const result = summarizeReviews([review({ water: 2, security: 4 }), review({ water: 4, security: 4 })]);
    expect(result.count).toBe(2);
    expect(result.scores.water).toBe(3);
    expect(result.scores.security).toBe(4);
    expect(result.average).toBeCloseTo((3 + 4 + 4 + 4) / 4);
  });

  it("leaves reported reviews out of the score", () => {
    const result = summarizeReviews([review({ water: 5 }), review({ water: 1, reported: true })]);
    expect(result.count).toBe(1);
    expect(result.scores.water).toBe(5);
  });

  it("counts recommendations", () => {
    const result = summarizeReviews([review(), review({ recommend: false }), review()]);
    expect(result.recommended).toBe(2);
  });
});
