# Spire Guide Base Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal Vite + TypeScript Spire Guide app with shared catalog data, Wiki search/filtering, current-run JSON validation, and explainable Run Helper recommendations.

**Architecture:** Core domain logic lives in `src/core` and has no React dependency. React components in `src/App.tsx` call core APIs for catalog browsing and run analysis. Tests are written first with Vitest and React Testing Library, then implementation is added only to satisfy those tests.

**Tech Stack:** Vite, TypeScript, React, Vitest, React Testing Library, jsdom.

---

## File Structure

- Create `package.json`: scripts and dependencies for Vite, TypeScript, React, Vitest, and testing-library.
- Create `tsconfig.json`: strict TypeScript settings for app and tests.
- Create `vite.config.ts`: Vite React plugin and Vitest jsdom setup.
- Create `index.html`: Vite mount point.
- Create `src/main.tsx`: React entry point.
- Create `src/App.tsx`: Spire Guide shell with Wiki and Run Helper tabs.
- Create `src/App.css`: dark app shell styling matching the temp UI shape.
- Create `src/core/catalog.ts`: catalog types, seed data, search/filter helpers, and lookup helpers.
- Create `src/core/runState.ts`: current-run JSON parser, validation, and catalog normalization.
- Create `src/core/recommendations.ts`: explainable recommendation heuristics.
- Create `src/core/catalog.test.ts`: tests for search/filter/lookup behavior.
- Create `src/core/runState.test.ts`: tests for parsing, validation, and normalization warnings.
- Create `src/core/recommendations.test.ts`: tests for recommendation scoring.
- Create `src/App.test.tsx`: smoke test for the app shell and Run Helper error display.

## Task 1: Project Tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`

- [ ] **Step 1: Write the project config**

Create `package.json`:

```json
{
  "name": "spire-guide",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^5.2.0",
    "typescript": "^5.4.5",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.2",
    "@testing-library/react": "^14.2.2",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^24.0.0",
    "vitest": "^1.5.0"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src", "vite.config.ts"]
}
```

Create `vite.config.ts`:

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["@testing-library/jest-dom/vitest"]
  }
});
```

Create `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Spire Guide</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and dependencies install successfully.

- [ ] **Step 3: Verify empty tooling state**

Run: `npm test`

Expected: Vitest starts and reports no test files or exits with a no-tests message. If Vitest treats no tests as failure, continue after confirming the command runs.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html
git commit -m "chore: scaffold TypeScript app tooling"
```

## Task 2: Catalog Core

**Files:**
- Create: `src/core/catalog.test.ts`
- Create: `src/core/catalog.ts`

- [ ] **Step 1: Write failing catalog tests**

Create `src/core/catalog.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/core/catalog.test.ts`

Expected: FAIL because `src/core/catalog.ts` does not exist.

- [ ] **Step 3: Implement catalog core**

Create `src/core/catalog.ts` with union types for `CardItem`, `RelicItem`, `PotionItem`, `EventItem`, exported `catalogItems`, `normalizeName`, `findCatalogItemByName`, `searchCatalog`, and `filterCatalog`. Include the approved seed data: Strike, Defend, Bash, Pommel Strike, Shrug It Off, Inflame, Burning Blood, Vajra, Fire Potion, Strength Potion, Neow, and Big Fish.

Key public API:

```ts
export type CatalogItem = CardItem | RelicItem | PotionItem | EventItem;

export type CatalogFilters = {
  kind?: CatalogItem["kind"];
  character?: Character;
  cardType?: CardType;
  cost?: number;
  tag?: string;
};

export function normalizeName(value: string): string;
export function findCatalogItemByName(items: CatalogItem[], name: string): CatalogItem | undefined;
export function searchCatalog(items: CatalogItem[], query: string): CatalogItem[];
export function filterCatalog(items: CatalogItem[], filters: CatalogFilters): CatalogItem[];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/core/catalog.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/catalog.ts src/core/catalog.test.ts
git commit -m "feat: add shared catalog core"
```

## Task 3: Current Run Parser

**Files:**
- Create: `src/core/runState.test.ts`
- Create: `src/core/runState.ts`

- [ ] **Step 1: Write failing run-state tests**

Create `src/core/runState.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/core/runState.test.ts`

Expected: FAIL because `src/core/runState.ts` does not exist.

- [ ] **Step 3: Implement run-state parser**

Create `src/core/runState.ts` with:

```ts
export type RunEntry = {
  name: string;
  catalogItem?: CatalogItem;
};

export type CurrentRunState = {
  character: Character;
  act: number;
  floor: number;
  hp: number;
  maxHp: number;
  gold: number;
  deck: RunEntry[];
  relics: RunEntry[];
  potions: RunEntry[];
  availableChoices: RunEntry[];
  warnings: string[];
};

export type ParseRunStateResult =
  | { ok: true; value: CurrentRunState }
  | { ok: false; errors: string[] };

export function parseRunStateJson(rawJson: string, catalog: CatalogItem[]): ParseRunStateResult;
```

Validation rules:

- `character` must be `"Ironclad"`, `"Silent"`, `"Defect"`, or `"Watcher"`.
- `act` must be an integer from 1 to 4.
- `floor` must be an integer from 0 to 57.
- `maxHp` must be a positive number.
- `hp` must be a number from 0 through `maxHp`.
- `gold` must be a number from 0 upward.
- `deck`, `relics`, and `potions` must be arrays of strings.
- `availableChoices` is optional; when present it must be an array of strings.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/core/runState.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/runState.ts src/core/runState.test.ts
git commit -m "feat: parse current run state"
```

## Task 4: Recommendation Core

**Files:**
- Create: `src/core/recommendations.test.ts`
- Create: `src/core/recommendations.ts`

- [ ] **Step 1: Write failing recommendation tests**

Create `src/core/recommendations.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { catalogItems } from "./catalog";
import { getRunRecommendations } from "./recommendations";
import { parseRunStateJson } from "./runState";

function parsedRun(deck: string[], hp = 70) {
  const result = parseRunStateJson(
    JSON.stringify({
      character: "Ironclad",
      act: 1,
      floor: 5,
      hp,
      maxHp: 80,
      gold: 99,
      deck,
      relics: ["Burning Blood"],
      potions: [],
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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/core/recommendations.test.ts`

Expected: FAIL because `src/core/recommendations.ts` does not exist.

- [ ] **Step 3: Implement recommendation core**

Create `src/core/recommendations.ts`:

```ts
export type RecommendationPriority = "low" | "medium" | "high";

export type Recommendation = {
  title: string;
  priority: RecommendationPriority;
  scoreImpact: number;
  relatedItemIds: string[];
  explanation: string;
};

export function getRunRecommendations(run: CurrentRunState): Recommendation[];
```

Implementation rules:

- Count known deck cards by tag and card type.
- If defensive cards are less than 35 percent of known deck cards, add `Add reliable block`.
- If no known card has `strength` or `scaling`, add `Find scaling damage`.
- If average known card cost is greater than 1.25, add `Watch the energy curve`.
- If `hp / maxHp` is below 0.35, raise defensive recommendation priority to `high` and mention low HP.
- Prefer related item ids from `availableChoices` when they fit the recommendation; otherwise use matching catalog ids from the known deck/catalog entries.
- Sort by `scoreImpact` descending.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/core/recommendations.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/recommendations.ts src/core/recommendations.test.ts
git commit -m "feat: recommend current run improvements"
```

## Task 5: React App Shell

**Files:**
- Create: `src/App.test.tsx`
- Create: `src/App.tsx`
- Create: `src/App.css`
- Create: `src/main.tsx`

- [ ] **Step 1: Write failing app tests**

Create `src/App.test.tsx`:

```tsx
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

  it("filters wiki results by search text", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByPlaceholderText("Search cards, relics, potions, events"), "inflame");

    expect(screen.getByText("Inflame")).toBeInTheDocument();
    expect(screen.queryByText("Shrug It Off")).not.toBeInTheDocument();
  });

  it("shows run-helper recommendations for valid JSON", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Run Helper" }));
    await user.clear(screen.getByLabelText("Current run JSON"));
    await user.type(
      screen.getByLabelText("Current run JSON"),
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
    );
    await user.click(screen.getByRole("button", { name: "Analyze Run" }));

    expect(screen.getByText("Add reliable block")).toBeInTheDocument();
  });

  it("shows parse errors for invalid JSON", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Run Helper" }));
    await user.clear(screen.getByLabelText("Current run JSON"));
    await user.type(screen.getByLabelText("Current run JSON"), "{ nope");
    await user.click(screen.getByRole("button", { name: "Analyze Run" }));

    expect(screen.getByText(/Invalid JSON/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- src/App.test.tsx`

Expected: FAIL because `src/App.tsx` does not exist.

- [ ] **Step 3: Implement app shell**

Create `src/App.tsx` with:

- Local state for active tab, search query, selected item, JSON input, parse result, and recommendations.
- Wiki tab with search input, filter buttons for Ironclad/Attack/Cost 1/Strength, result rows, and detail panel.
- Run Helper tab with textarea labelled `Current run JSON`, `Analyze Run` button, validation errors, warnings, and recommendation cards.
- Default JSON example that matches the parser shape.

Create `src/App.css` with a dark, compact layout resembling the temp UI: left sidebar, top controls, result rows, detail panel, and run-helper panel. Keep card radius at 8px or less.

Create `src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./App.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 4: Run app test to verify it passes**

Run: `npm test -- src/App.test.tsx`

Expected: PASS.

- [ ] **Step 5: Run all tests**

Run: `npm test`

Expected: PASS for all core and app tests.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/App.css src/main.tsx src/App.test.tsx
git commit -m "feat: add Spire Guide app shell"
```

## Task 6: Build And Browser Verification

**Files:**
- Modify if needed after verification: `src/App.tsx`
- Modify if needed after verification: `src/App.css`

- [ ] **Step 1: Run production build**

Run: `npm run build`

Expected: TypeScript and Vite build pass with no errors.

- [ ] **Step 2: Start local dev server**

Run: `npm run dev -- --host 127.0.0.1`

Expected: Vite prints a local URL such as `http://127.0.0.1:5173/`.

- [ ] **Step 3: Verify in browser**

Open the local Vite URL in the in-app browser. Confirm:

- The shell renders without overlap at desktop width.
- Search for `inflame` narrows Wiki results to Inflame.
- Run Helper accepts the default JSON and shows recommendations.
- Invalid JSON shows a visible parse error.

- [ ] **Step 4: Run final checks**

Run:

```bash
npm test
npm run build
git status --short
```

Expected: tests pass, build passes, and git status only shows intentional tracked changes plus the pre-existing untracked `.gitignore` if it remains uncommitted.

- [ ] **Step 5: Commit final polish if needed**

```bash
git add src/App.tsx src/App.css
git commit -m "fix: polish Spire Guide browser experience"
```

Only run this commit if browser verification required code changes.

## Self-Review

- Spec coverage: The plan covers project setup, shared catalog data, Wiki search/filtering, current-run JSON validation, name normalization warnings, recommendation scoring, React shell, tests, build, and browser verification.
- Placeholder scan: No red-flag placeholder terms or unspecified implementation-only steps remain.
- Type consistency: Public names are consistent across tasks: `CatalogItem`, `catalogItems`, `searchCatalog`, `filterCatalog`, `findCatalogItemByName`, `parseRunStateJson`, `CurrentRunState`, and `getRunRecommendations`.
