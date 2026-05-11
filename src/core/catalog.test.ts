import { describe, expect, it } from "vitest";
import {
  catalogItems,
  filterCatalog,
  findCatalogItemByName,
  searchCatalog
} from "./catalog";

describe("catalog", () => {
  it("includes seed data for cards, relics, potions, and events", () => {
    expect(catalogItems.some((item) => item.kind === "card" && item.name === "Shrug It Off")).toBe(true);
    expect(catalogItems.some((item) => item.kind === "relic")).toBe(true);
    expect(catalogItems.some((item) => item.kind === "potion")).toBe(true);
    expect(catalogItems.some((item) => item.kind === "event")).toBe(true);
  });

  it("searches names, rules text, tags, character, rarity, and type", () => {
    expect(searchCatalog(catalogItems, "shrug").map((item) => item.name)).toContain("Shrug It Off");
    expect(searchCatalog(catalogItems, "draw").map((item) => item.name)).toContain("Shrug It Off");
    expect(searchCatalog(catalogItems, "strength").map((item) => item.name)).toContain("Inflame");
    expect(searchCatalog(catalogItems, "ironclad").map((item) => item.name)).toContain("Bash");
    expect(searchCatalog(catalogItems, "uncommon").map((item) => item.name)).toContain("Inflame");
    expect(searchCatalog(catalogItems, "skill").map((item) => item.name)).toContain("Defend");
  });

  it("filters by item kind, character, card type, cost, and tag", () => {
    const results = filterCatalog(catalogItems, {
      kind: "card",
      character: "Ironclad",
      cardType: "Skill",
      cost: 1,
      tag: "block"
    });

    expect(results.map((item) => item.name)).toEqual(expect.arrayContaining(["Defend", "Shrug It Off"]));
    expect(results.every((item) => item.kind === "card")).toBe(true);
  });

  it("finds catalog items by normalized name", () => {
    expect(findCatalogItemByName(catalogItems, "shrug it off")?.id).toBe("card-shrug-it-off");
    expect(findCatalogItemByName(catalogItems, "Unknown Card")).toBeUndefined();
  });
});
