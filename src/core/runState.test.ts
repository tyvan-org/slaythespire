import { describe, expect, it } from "vitest";
import { catalogItems } from "./catalog";
import { parseRunStateJson } from "./runState";

const validRun = {
  character: "Ironclad",
  act: 1,
  floor: 3,
  hp: 60,
  maxHp: 80,
  gold: 99,
  deck: ["Strike", "Defend", "Bash", "Shrug It Off"],
  relics: ["Burning Blood"],
  potions: ["Fire Potion"],
  availableChoices: ["Pommel Strike", "Inflame", "Mystery Card"]
};

describe("parseRunStateJson", () => {
  it("accepts an official .run payload and maps it into the helper state", () => {
    const result = parseRunStateJson(
      JSON.stringify({
        character_chosen: "DEFECT",
        floor_reached: 16,
        current_hp_per_floor: [79, 63, 0],
        max_hp_per_floor: [82, 82, 82],
        gold: 663,
        master_deck: ["Strike_B", "Sunder+1", "Machine Learning"],
        relics: ["Cracked Core", "Bag of Preparation"],
        card_choices: [
          { picked: "Coolheaded", not_picked: ["Streamline", "Steam"], floor: 1.0 },
          { picked: "Melter", not_picked: ["Compile Driver", "Doom and Gloom"], floor: 14.0 }
        ]
      }),
      catalogItems
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.character).toBe("Defect");
    expect(result.value.floor).toBe(16);
    expect(result.value.hp).toBe(0);
    expect(result.value.maxHp).toBe(82);
    expect(result.value.gold).toBe(663);
    expect(result.value.deck.map((entry) => entry.name)).toEqual(["Strike", "Sunder", "Machine Learning"]);
    expect(result.value.relics.map((entry) => entry.name)).toEqual(["Cracked Core", "Bag of Preparation"]);
    expect(result.value.potions).toEqual([]);
    expect(result.value.availableChoices.map((entry) => entry.name)).toEqual([
      "Melter",
      "Compile Driver",
      "Doom and Gloom"
    ]);
  });

  it("accepts a valid current run state and normalizes known names", () => {
    const result = parseRunStateJson(JSON.stringify(validRun), catalogItems);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.deck[3].catalogItem?.id).toBe("card-shrug-it-off");
    expect(result.value.relics[0].catalogItem?.id).toBe("relic-burning-blood");
    expect(result.value.availableChoices[1].catalogItem?.id).toBe("card-inflame");
  });

  it("preserves unknown names as warnings", () => {
    const result = parseRunStateJson(JSON.stringify(validRun), catalogItems);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.warnings).toContain("Unknown available choice: Mystery Card");
    expect(result.value.availableChoices[2]).toMatchObject({ name: "Mystery Card", catalogItem: undefined });
  });

  it("rejects malformed required fields", () => {
    const result = parseRunStateJson(JSON.stringify({ ...validRun, hp: "low" }), catalogItems);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContain("hp must be a number between 0 and maxHp.");
  });

  it("returns a parse error for invalid JSON", () => {
    const result = parseRunStateJson("{ nope", catalogItems);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/Invalid JSON/);
  });
});
