import { describe, expect, test } from "bun:test"
import { modelForTier, normalizeTier } from "./index.ts"

describe("tier-router tier mapping", () => {
  test("Java prefixed tiers normalize to short agent labels", () => {
    expect(normalizeTier("04-l-sergeant")).toBe("sergeant")
    expect(normalizeTier("08-l-warrant-officer")).toBe("warrant-officer")
    expect(normalizeTier("11-l-lieutenant")).toBe("lieutenant")
    expect(normalizeTier("null")).toBe("")
    expect(normalizeTier("")).toBe("")
  })

  test("prefixed and short tiers map to the live proxy ranks", () => {
    expect(modelForTier("11-l-lieutenant")).toBe("11-l-lieutenant")
    expect(modelForTier("lieutenant")).toBe("11-l-lieutenant")
    expect(modelForTier("04-l-sergeant")).toBe("08-l-warrant-officer")
    expect(modelForTier("sergeant")).toBe("08-l-warrant-officer")
    expect(modelForTier("08-l-warrant-officer")).toBe("08-l-warrant-officer")
  })
})
