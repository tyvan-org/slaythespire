import { describe, expect, it } from "vitest";
import {
  applyCardImages,
  catalogItems,
  expandCardCatalog,
  filterCatalog,
  findCatalogItemByName,
  searchCatalog
} from "./catalog";

describe("catalog", () => {
  it("loads generated wiki catalog data", () => {
    expect(catalogItems.filter((item) => item.kind === "card").length).toBeGreaterThanOrEqual(370);
    expect(catalogItems.filter((item) => item.kind === "relic").length).toBeGreaterThanOrEqual(170);
    expect(catalogItems.filter((item) => item.kind === "potion").length).toBeGreaterThanOrEqual(40);
    expect(catalogItems.filter((item) => item.kind === "character").map((item) => item.name)).toEqual([
      "Ironclad",
      "Silent",
      "Defect",
      "Watcher"
    ]);
  });

  it("includes seed data for cards, relics, potions, and events", () => {
    expect(catalogItems.some((item) => item.kind === "card" && item.name === "Shrug It Off")).toBe(true);
    expect(catalogItems.filter((item) => item.kind === "card")).toHaveLength(370);
    expect(catalogItems.some((item) => item.kind === "card" && item.name === "Adrenaline")).toBe(true);
    expect(catalogItems.some((item) => item.kind === "card" && item.name === "Writhe")).toBe(true);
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

  it("attaches normal and upgraded card images from manifest entries", () => {
    const [card] = applyCardImages(
      [
        {
          id: "card-bash",
          kind: "card",
          name: "Bash",
          text: "Deal 8 damage. Apply 2 Vulnerable.",
          tags: ["damage"],
          character: "Ironclad",
          cardType: "Attack",
          cost: 2,
          rarity: "Starter"
        }
      ],
      [
        {
          name: "Bash",
          normal_path: "cards\\Bash\\normal.png",
          upgraded_path: "cards\\Bash\\upgraded.png",
          text: "Deal 8 damage. Apply 2 Vulnerable.",
          upgraded_text: "Deal 10 damage. Apply 3 Vulnerable."
        }
      ],
      {}
    );

    expect(card.kind).toBe("card");
    if (card.kind === "card") {
      expect(card.images).toEqual({
        normal: "/cards/Bash/normal.png",
        upgraded: "/cards/Bash/upgraded.png"
      });
      expect(card.text).toBe("Deal 8 damage. Apply 2 Vulnerable.");
      expect(card.upgradedText).toBe("Deal 10 damage. Apply 3 Vulnerable.");
    }
  });

  it("expands image manifest entries into cards without duplicating seeded card data", () => {
    const items = expandCardCatalog(
      [
        {
          id: "card-bash",
          kind: "card",
          name: "Bash",
          text: "Deal 8 damage. Apply 2 Vulnerable.",
          tags: ["damage"],
          character: "Ironclad",
          cardType: "Attack",
          cost: 2,
          rarity: "Starter"
        }
      ],
      [
        {
          name: "Bash",
          normal_path: "cards\\Bash\\normal.png"
        },
        {
          name: "Adrenaline",
          normal_url: "https://slaythespire.wiki.gg/images/thumb/Green-Adrenaline.png/150px-Green-Adrenaline.png",
          normal_path: "cards\\Adrenaline\\normal.png"
        }
      ]
    );

    expect(items.filter((item) => item.kind === "card")).toHaveLength(2);
    expect(items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "card-adrenaline",
          kind: "card",
          name: "Adrenaline",
          character: "Silent"
        })
      ])
    );
  });

  it("uses card type and rarity from manifest entries", () => {
    const items = expandCardCatalog([], [
      {
        name: "Adrenaline",
        normal_url: "https://slaythespire.wiki.gg/images/thumb/Green-Adrenaline.png/150px-Green-Adrenaline.png",
        normal_path: "cards\\Adrenaline\\normal.png",
        type: "Skill",
        rarity: "Rare",
        text: "Gain [G]. Draw 2 cards. Exhaust.",
        upgraded_text: "Gain [G]. Draw 2 cards. Exhaust."
      },
      {
        name: "Curse of the Bell",
        normal_url: "https://slaythespire.wiki.gg/images/thumb/Curse-CurseOfTheBell.png/150px-Curse-CurseOfTheBell.png",
        normal_path: "cards\\Curse of the Bell\\normal.png",
        type: "Curse",
        rarity: "Special"
      },
      {
        name: "Bash",
        normal_url: "https://slaythespire.wiki.gg/images/thumb/Red-Bash.png/150px-Red-Bash.png",
        normal_path: "cards\\Bash\\normal.png",
        type: "Attack",
        rarity: "Basic"
      }
    ]);

    expect(items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "Adrenaline",
          cardType: "Skill",
          rarity: "Rare",
          text: "Gain [G]. Draw 2 cards. Exhaust.",
          tags: expect.arrayContaining(["silent", "skill", "rare"])
        }),
        expect.objectContaining({
          name: "Curse of the Bell",
          cardType: "Curse",
          rarity: "Special",
          tags: expect.arrayContaining(["curse", "special"])
        }),
        expect.objectContaining({
          name: "Bash",
          cardType: "Attack",
          rarity: "Starter",
          tags: expect.arrayContaining(["ironclad", "attack", "starter"])
        })
      ])
    );
  });

  it("uses normal and upgraded rules text from manifest entries", () => {
    const [card] = expandCardCatalog([], [
      {
        name: "Bash",
        normal_url: "https://slaythespire.wiki.gg/images/thumb/Red-Bash.png/150px-Red-Bash.png",
        normal_path: "cards\\Bash\\normal.png",
        type: "Attack",
        rarity: "Starter",
        text: "Deal 8 damage. Apply 2 Vulnerable.",
        upgraded_text: "Deal 10 damage. Apply 3 Vulnerable."
      }
    ]);

    expect(card).toEqual(
      expect.objectContaining({
        name: "Bash",
        text: "Deal 8 damage. Apply 2 Vulnerable.",
        upgradedText: "Deal 10 damage. Apply 3 Vulnerable."
      })
    );
  });

  it("normalizes generated cards with wiki URLs and image paths", () => {
    const cards = catalogItems.filter((item) => item.kind === "card");

    expect(cards.every((card) => card.wikiUrl?.startsWith("https://slaythespire.wiki.gg/wiki/"))).toBe(true);
    expect(cards.every((card) => Number.isInteger(card.cost))).toBe(true);
    expect(cards.every((card) => card.images?.normal)).toBe(true);
  });
});
