import { render, screen, within } from "@testing-library/react";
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
    expect(screen.getByRole("searchbox", { name: "Search for a card" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "View Upgrades" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Beta Art" })).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Bash" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Bash card art" })).toHaveAttribute(
      "src",
      expect.stringContaining("/cards/Bash/normal.png")
    );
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
          potions: [],
          availableChoices: ["Shrug It Off", "Inflame"]
        })
      )
    );
    await user.click(screen.getByRole("button", { name: "Analyze Run" }));

    expect(screen.getByText("Add reliable block")).toBeInTheDocument();
  });
});

function literalKeyboardInput(value: string): string {
  return value.replace(/[{\[]/g, (character) => `${character}${character}`);
}
