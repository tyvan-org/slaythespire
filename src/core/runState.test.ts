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
