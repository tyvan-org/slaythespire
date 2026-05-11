import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the Spire Guide shell and wiki catalog", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Spire Guide" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search cards, relics, potions, events")).toBeInTheDocument();
    expect(screen.getByText("Shrug It Off")).toBeInTheDocument();
  });

  it("exposes active and selected states to assistive technology", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole("button", { name: "Wiki Catalog" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Run Helper" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Ironclad" })).toHaveAttribute("aria-pressed", "false");
    expect(catalogRow("Strike")).toHaveAttribute("aria-current", "true");

    await user.click(screen.getByRole("button", { name: "Run Helper" }));
    await user.click(screen.getByRole("button", { name: "Wiki Catalog" }));
    await user.click(screen.getByRole("button", { name: "Ironclad" }));
    await user.click(catalogRow("Shrug It Off"));

    expect(screen.getByRole("button", { name: "Wiki Catalog" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Ironclad" })).toHaveAttribute("aria-pressed", "true");
    expect(catalogRow("Shrug It Off")).toHaveAttribute("aria-current", "true");
  });

  it("filters wiki results by search text", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText("Search cards, relics, potions, events"), "inflame");

    expect(catalogRow("Inflame")).toBeInTheDocument();
    expect(screen.queryByText("Shrug It Off")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Inflame" })).toBeInTheDocument();
  });

  it("shows run-helper recommendations for valid JSON", async () => {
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

  it("shows parse errors for invalid JSON", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Run Helper" }));
    await user.clear(screen.getByLabelText("Current run JSON"));
    await user.type(screen.getByLabelText("Current run JSON"), literalKeyboardInput("{ nope"));
    await user.click(screen.getByRole("button", { name: "Analyze Run" }));

    expect(screen.getByText(/Invalid JSON/)).toBeInTheDocument();
  });
});

function literalKeyboardInput(value: string): string {
  return value.replace(/[{\[]/g, (character) => `${character}${character}`);
}

function catalogRow(name: string): HTMLElement {
  const row = screen.getAllByRole("button").find((button) => button.querySelector("strong")?.textContent === name);

  if (!row) {
    throw new Error(`Unable to find catalog row: ${name}`);
  }

  return row;
}
