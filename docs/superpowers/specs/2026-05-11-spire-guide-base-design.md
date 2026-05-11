# Spire Guide Base Design

Date: 2026-05-11

## Goal

Build the first TypeScript foundation for a Spire Guide app. The app has two features:

- Wiki: browses and filters shared game data.
- Run Helper: accepts a current run/start-state JSON file and explains recommendations using the same shared data.

This first pass is intentionally local and deterministic. It does not fetch wiki.gg data, parse official save files exhaustively, or implement combat simulation.

## Architecture

Use a Vite + TypeScript app with Vitest for tests.

Core logic lives in `src/core`:

- Catalog types and sample data for cards, relics, potions, and events.
- Search and filter helpers for the Wiki.
- Current-run input schema and validation.
- Name normalization between run JSON entries and catalog entries.
- Recommendation scoring with plain explanations.

UI code stays thin. Components consume core APIs rather than duplicating rules. The first screen follows the approved temp UI shape: a `Spire Guide` shell with Wiki and Run Helper tabs, a searchable Wiki panel, item details, and a Run Helper JSON entry area.

## Catalog Scope

Seed data starts with enough examples to prove the model:

- Ironclad cards: Strike, Defend, Bash, Pommel Strike, Shrug It Off, Inflame.
- A few relics, potions, and events with tags and short descriptions.

Card records include normal and upgraded values when relevant, cost, character, rarity, type, text, tags, and lightweight numeric hints such as damage, block, draw, and strength.

The data model should support other characters later without changing the public search or recommendation APIs.

## Current Run Input

Run Helper accepts a JSON object with these primary fields:

- `character`
- `act`
- `floor`
- `hp`
- `maxHp`
- `gold`
- `deck`
- `relics`
- `potions`
- optional `availableChoices`

The parser validates primitive field types and reasonable bounds. It normalizes known card, relic, and potion names against the catalog. Unknown entries are preserved and reported as warnings instead of causing the whole input to fail.

## Recommendation Behavior

Recommendations are explainable heuristics, not optimal play claims. The first version scores the current run around:

- Deck balance between attack, defense, scaling, draw, and utility.
- Energy curve pressure from card costs.
- HP pressure and defensive gaps.
- Synergy tags such as strength, block, draw, and exhaust.
- Available choices when the uploaded state includes them.

Each recommendation returns a title, priority, score impact, related catalog item ids, and a short explanation suitable for display in the UI.

## Error Handling

Invalid JSON produces a clear parse error. Valid JSON with missing or malformed required fields returns validation errors. Unknown catalog names produce warnings and still allow partial recommendations.

UI errors should be visible near the Run Helper input and should not crash the app.

## Testing

Use Vitest for focused unit tests:

- Catalog search matches names, text, tags, character, rarity, and type.
- Filtering supports item type, character, card type, cost, and tag.
- Current-run validation accepts a valid start/current state and rejects malformed required fields.
- Normalization reports unknown entries without dropping them.
- Recommendation scoring returns explainable advice for simple deck states.
- A smoke test renders the app shell.

No test should require network access.

## Non-Goals

- No official Slay the Spire save-file compatibility guarantee.
- No map pathing, combat simulation, or enemy AI.
- No remote wiki/wiki.gg scraping.
- No full production data set.
- No account, persistence, or backend service.
