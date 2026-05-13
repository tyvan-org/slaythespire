import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the original shell with the wiki card content", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Spire Guide" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Wiki Catalog" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Run Helper" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("370 cards")).toBeInTheDocument();
    expect(screen.getByText("193 relics")).toBeInTheDocument();
    expect(screen.getByText("42 potions")).toBeInTheDocument();
    expect(screen.getByText("4 characters")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cards" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Relics" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Characters" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Potions" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "slaythespire.wiki.gg" })).toHaveAttribute(
      "href",
      "https://slaythespire.wiki.gg/"
    );
    expect(screen.getByText(/Creative Commons Attribution-ShareAlike 4.0/)).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search for a card" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "View Upgrades" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Beta Art" })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Bash" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bash card art" })).toHaveAttribute(
      "src",
      expect.stringContaining("/cards/Bash/normal.png")
    );
  });

  it("switches between relics, potions, and characters in the wiki catalog", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Relics" }));
    expect(screen.getByRole("article", { name: "Burning Blood" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Potions" }));
    expect(screen.getByRole("article", { name: "Ambrosia" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Characters" }));
    expect(screen.getByRole("article", { name: "Ironclad" })).toBeInTheDocument();
  });

  it("filters against the full card manifest", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole("searchbox", { name: "Search for a card" }), "adrenaline");

    expect(screen.getByRole("article", { name: "Adrenaline" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Bash" })).not.toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox", { name: "Search for a card" }));
    await user.selectOptions(screen.getByLabelText("Color"), "Silent");

    expect(screen.getByRole("article", { name: "Adrenaline" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Bash" })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Color"), "Curse");

    expect(screen.getByRole("article", { name: "Writhe" })).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Adrenaline" })).not.toBeInTheDocument();
  });

  it("shows upgraded art from the row upgrade button and resets filters", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(within(screen.getByRole("article", { name: "Bash" })).getByRole("button", { name: "Upgrade" }));

    expect(screen.getByRole("img", { name: "Bash card art" })).toHaveAttribute(
      "src",
      expect.stringContaining("/cards/Bash/upgraded.png")
    );
    expect(within(screen.getByRole("article", { name: "Bash" })).getByRole("button", { name: "Upgrade" })).toHaveClass(
      "active"
    );

    await user.type(screen.getByRole("searchbox", { name: "Search for a card" }), "adrenaline");
    await user.click(screen.getByRole("button", { name: "Reset All Filters" }));

    expect(screen.getByRole("searchbox", { name: "Search for a card" })).toHaveValue("");
    expect(screen.getByRole("article", { name: "Bash" })).toBeInTheDocument();
  });

  it("keeps the run helper feature working", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Run Helper" }));
    await user.clear(screen.getByLabelText("Current run JSON"));
    await user.type(
      screen.getByLabelText("Current run JSON"),
      literalKeyboardInput(
        JSON.stringify({
          character: "Ironclad",
          act: 1,
          floor: 5,
          hp: 18,
          maxHp: 80,
          gold: 99,
          deck: ["Strike", "Strike", "Bash"],
          relics: ["Burning Blood"],
          potions: ["Fire Potion"],
          availableChoices: ["Shrug It Off", "Inflame"]
        })
      )
    );
    await user.click(screen.getByRole("button", { name: "Analyze Run" }));

    expect(screen.getByText("Add reliable block")).toBeInTheDocument();
    expect(screen.getByText("Burning Blood")).toBeInTheDocument();
    expect(screen.getByText("Fire Potion")).toBeInTheDocument();
  });

  it("loads an uploaded official run file into the run helper", async () => {
    const user = userEvent.setup();
    const officialRunFile = new File(
      [
        JSON.stringify({
          character_chosen: "DEFECT",
          floor_reached: 16,
          current_hp_per_floor: [79, 79, 43],
          max_hp_per_floor: [82, 82, 82],
          gold: 663,
          master_deck: ["Strike_B", "Defend_B", "Zap", "Dualcast", "Sunder+1"],
          relics: ["Cracked Core", "Bag of Preparation"],
          card_choices: [{ picked: "Melter", not_picked: ["Compile Driver", "Doom and Gloom"], floor: 14 }]
        })
      ],
      "example.run",
      { type: "application/json" }
    );

    render(<App />);

    await user.click(screen.getByRole("button", { name: "Run Helper" }));
    await user.upload(screen.getByLabelText("Upload run file"), officialRunFile);

    await waitFor(() =>
      expect((screen.getByLabelText("Current run JSON") as HTMLTextAreaElement).value).toContain("DEFECT")
    );

    await user.click(screen.getByRole("button", { name: "Analyze Run" }));

    expect(screen.getByText("Defect")).toBeInTheDocument();
    expect(screen.getByText("16")).toBeInTheDocument();
  });
});

function literalKeyboardInput(value: string): string {
  return value.replace(/[{\[]/g, (character) => `${character}${character}`);
}
