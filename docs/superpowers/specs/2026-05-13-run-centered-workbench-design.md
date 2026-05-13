# Run-Centered Workbench UI Design

Date: 2026-05-13

## Goal

Redesign Spire Guide so it feels like a clean modern Slay the Spire run helper backed by a visual game wiki. The current app has the data and core behavior, but the interface reads like a generic productivity app. This design changes the information architecture and visual language while keeping scope focused.

The app should open as an empty helper workspace waiting for a `.run` file. It should not present a sample run as if the user is in a demo. The wiki side should remain useful before a run is loaded, then become contextual evidence after analysis.

## Chosen Direction

Use a run-centered workbench. The layout has two persistent areas on desktop:

- Run Helper: upload a `.run` file, paste or edit RUN file contents, analyze, show parse errors and warnings, summarize the run, and show recommendations.
- Wiki Evidence: browse visual tiles for cards, relics, potions, and characters with search and compact filters.

This is not a pure wiki and not a pure dashboard. The run is the organizing context once available, and the wiki is the evidence surface that helps explain recommendations.

## Visual Style

Use a clean modern dark tool style with Slay the Spire flavor as accents. Avoid heavy fantasy framing, beige parchment dominance, and generic SaaS blue.

The base palette should use dark charcoal surfaces with readable warm text. Use gold for primary actions, selected states, and recommendation focus. Use restrained character accents for Ironclad, Silent, Defect, and Watcher. Borders can hint at metal or worn paper, but they should remain subtle and practical.

The wiki should feel visual. Card tiles should prioritize real card images. Relic and potion tiles should show imported item images. Character tiles should use character art where available. Tile dimensions must be stable so images, badges, hover states, and selected states do not shift the grid.

## Information Architecture

The app shell has a compact top bar with the product name, source/count status, and high-level navigation only where it earns its keep. The primary work happens in the workbench.

Desktop layout:

- Left pane: Run Helper.
- Right pane: Wiki Evidence.

Mobile layout:

- Run Helper appears first.
- Wiki Evidence follows as a stacked section or via simple tabs if the page becomes too long.

The old global `Wiki Catalog` / `Run Helper` split should be replaced or deemphasized because it makes the two features feel separate. The new structure should make the run and wiki feel connected.

## Run Helper Pane

The empty state should make the next action obvious without feeling like marketing copy. It should offer:

- Upload `.run` file.
- Paste or edit RUN file contents.
- Analyze run.

The text area label and button copy should say RUN file or run contents, not JSON file. The parser will continue accepting the current JSON-shaped data and official `.run` payloads internally, but the user-facing model is "RUN file."

After analysis, the pane shows:

- Character, act, floor, HP, max HP, and gold.
- Recognized relics and potions.
- Warnings for unknown entries.
- Recommendation cards ordered by priority or impact.

Recommendation cards should be compact but expressive. Each one should show title, priority, explanation, and enough affordance to indicate it can focus the wiki side.

## Wiki Evidence Pane

The wiki pane uses visual tiles rather than compact rows. It supports:

- Kind tabs for Cards, Relics, Potions, and Characters.
- Search across names, text, tags, character, rarity, and type.
- Compact filters appropriate to the active kind.
- Attribution to wiki.gg and CC BY-SA 4.0.

Card tiles show normal card art, name, cost, rarity, character, type, and short rules text. Upgrade viewing remains available, but it should fit tile interaction without making every tile expand unpredictably.

Relic and potion tiles show image, name, rarity, availability, text, and flavor or Sacred Bark text where useful. Character tiles show identity, HP, starting relic, starting deck, and unique items.

## Recommendation Focus

Add a recommendation selection workflow. Recommendations already expose `relatedItemIds`; the UI should use that field to connect helper output to wiki evidence.

When a recommendation is clicked:

- Store it as the selected recommendation.
- Focus the wiki pane on related catalog items.
- Visually highlight related tiles.
- Show a clear "Clear focus" action.

If related items span multiple kinds, the wiki pane should show a focused mixed results view with small counts by kind. This keeps the recommendation-to-evidence link clear and avoids hiding relevant relics or potions behind a single active catalog kind.

This workflow is intentionally scoped. It does not add combat simulation, route planning, or optimal-play claims.

## Data And State

Keep core catalog and recommendation logic in `src/core`. UI should not duplicate recommendation rules.

New UI state likely includes:

- Active catalog kind.
- Search and filters.
- Selected recommendation id or title.
- Focused related item ids derived from the selected recommendation.
- RUN file text and analysis state.

The run parser can keep its current internal data shape, but visible labels, empty states, tests, and accessibility names should describe RUN file contents rather than JSON.

## Error Handling

Invalid run contents should show clear parse errors near the run input. Unknown catalog names should stay warnings and should not block partial analysis.

If a selected recommendation has no related items, show the recommendation normally and leave the wiki pane in its existing browse mode rather than producing an empty dead end.

If filters conflict with recommendation focus, recommendation focus should win until cleared. This keeps the click outcome predictable.

## Testing

Update focused tests around behavior rather than pixel styling:

- App opens with an empty RUN file workspace, not a preloaded sample recommendation state.
- User-facing labels refer to RUN file contents, not JSON file.
- Uploading an official `.run` file still populates the editor and can be analyzed.
- Wiki uses visual tile-oriented articles for cards, relics, potions, and characters.
- Clicking a recommendation focuses or highlights related wiki evidence.
- Clearing recommendation focus returns to normal browsing.
- Existing catalog filters, attribution, run parsing, and recommendation tests continue to pass.

Visual QA should check desktop and mobile layouts for stable tile sizing, no text overlap, readable contrast, and a game-adjacent but modern dark feel.

## Non-Goals

- No new scraper or data import scope.
- No full deck simulator.
- No map pathing or enemy prediction.
- No backend, accounts, or persistence.
- No heavy parchment/fantasy skin that makes the app harder to scan.
