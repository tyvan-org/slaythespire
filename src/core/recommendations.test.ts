import { describe, expect, it } from "vitest";
import { catalogItems } from "./catalog";
import { getRunRecommendations } from "./recommendations";
import { parseRunStateJson } from "./runState";

function parsedRun(deck: string[], hp = 70, relics = ["Burning Blood"], potions: string[] = []) {
  const result = parseRunStateJson(
    JSON.stringify({
      character: "Ironclad",
      act: 1,
      floor: 5,
      hp,
      maxHp: 80,
      gold: 99,
      deck,
      relics,
      potions,
      availableChoices: ["Shrug It Off", "Inflame", "Pommel Strike"]
    }),
    catalogItems
  );

  if (!result.ok) throw new Error(result.errors.join(", "));
  return result.value;
}

describe("getRunRecommendations", () => {
  it("recommends block when the deck is attack-heavy", () => {
    const recommendations = getRunRecommendations(parsedRun(["Strike", "Strike", "Strike", "Bash"]));

    expect(recommendations[0].title).toBe("Add reliable block");
    expect(recommendations[0].relatedItemIds).toContain("card-shrug-it-off");
    expect(recommendations[0].explanation).toContain("few defensive cards");
  });

  it("recommends scaling when the deck lacks scaling", () => {
    const recommendations = getRunRecommendations(parsedRun(["Strike", "Defend", "Bash", "Pommel Strike"]));

    expect(recommendations.some((rec) => rec.title === "Find scaling damage")).toBe(true);
  });

  it("raises priority when HP is low", () => {
    const recommendations = getRunRecommendations(parsedRun(["Strike", "Strike", "Bash"], 18));

    expect(recommendations[0].priority).toBe("high");
    expect(recommendations[0].explanation).toContain("low HP");
  });

  it("warns when Sozu blocks potion rewards", () => {
    const recommendations = getRunRecommendations(parsedRun(["Strike", "Defend", "Bash"], 70, ["Sozu"]));

    expect(recommendations.some((item) => item.title.includes("Potion rewards"))).toBe(true);
  });

  it("values potion inventory with Sacred Bark", () => {
    const recommendations = getRunRecommendations(
      parsedRun(["Strike", "Defend", "Bash"], 70, ["Sacred Bark"], ["Fire Potion"])
    );

    expect(recommendations.some((item) => item.title.includes("Potion value"))).toBe(true);
  });

  it("does not warn about expensive cards when energy relics help the curve", () => {
    const recommendations = getRunRecommendations(parsedRun(["Bash", "Bash", "Bash"], 70, ["Coffee Dripper"]));

    expect(recommendations.some((item) => item.title.includes("energy curve"))).toBe(false);
  });
});
