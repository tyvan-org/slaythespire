import { type ChangeEvent, useMemo, useState } from "react";
import {
  type CardItem,
  type CatalogItem,
  type CharacterItem,
  type PotionItem,
  type RelicItem,
  catalogItems,
  isCardItem,
  isCharacterItem,
  isPotionItem,
  isRelicItem,
  normalizeName
} from "./core/catalog";
import { type Recommendation, getRunRecommendations } from "./core/recommendations";
import { type CurrentRunState, parseRunStateJson } from "./core/runState";
import metadata from "./data/metadata.json";

type CatalogKindFilter = "card" | "relic" | "character" | "potion";
type RarityFilter = "All" | CardItem["rarity"];
type RelicRarityFilter = "All" | RelicItem["rarity"];
type TypeFilter = "All" | CardItem["cardType"];
type ColorFilter = "All" | CardItem["character"];
type AvailabilityFilter = "All" | "Any" | "Ironclad" | "Silent" | "Defect" | "Watcher";
type AnalysisState =
  | { status: "idle"; errors: string[]; warnings: string[]; recommendations: Recommendation[]; run?: CurrentRunState }
  | { status: "error"; errors: string[]; warnings: string[]; recommendations: Recommendation[]; run?: CurrentRunState }
  | { status: "ready"; errors: string[]; warnings: string[]; recommendations: Recommendation[]; run: CurrentRunState };

const defaultRunContents = "";

const cardItems = catalogItems.filter((item): item is CardItem => item.kind === "card");
const relicItems = catalogItems.filter(isRelicItem);
const potionItems = catalogItems.filter(isPotionItem);
const characterItems = catalogItems.filter(isCharacterItem);
const rarityOptions: RarityFilter[] = ["All", "Starter", "Common", "Uncommon", "Rare", "Special", "Curse", "Unknown"];
const relicRarityOptions: RelicRarityFilter[] = [
  "All",
  "Starter",
  "Common",
  "Uncommon",
  "Rare",
  "Boss",
  "Shop",
  "Event",
  "Special",
  "Blight"
];
const typeOptions: TypeFilter[] = ["All", "Attack", "Skill", "Power", "Status", "Curse", "Unknown"];
const colorOptions: ColorFilter[] = ["All", "Ironclad", "Silent", "Defect", "Watcher", "Colorless", "Curse"];
const availabilityOptions: AvailabilityFilter[] = ["All", "Any", "Ironclad", "Silent", "Defect", "Watcher"];
const catalogKindOptions: { value: CatalogKindFilter; label: string }[] = [
  { value: "card", label: "Cards" },
  { value: "relic", label: "Relics" },
  { value: "character", label: "Characters" },
  { value: "potion", label: "Potions" }
];

function App() {
  const [activeCatalogKind, setActiveCatalogKind] = useState<CatalogKindFilter>("card");
  const [searchQuery, setSearchQuery] = useState("");
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>("All");
  const [relicRarityFilter, setRelicRarityFilter] = useState<RelicRarityFilter>("All");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const [colorFilter, setColorFilter] = useState<ColorFilter>("All");
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>("All");
  const [runContents, setRunContents] = useState(defaultRunContents);
  const [selectedRecommendation, setSelectedRecommendation] = useState<Recommendation | undefined>();
  const [analysis, setAnalysis] = useState<AnalysisState>({
    status: "idle",
    errors: [],
    warnings: [],
    recommendations: []
  });

  const filteredCatalogItems = useMemo(() => {
    const normalizedQuery = normalizeName(searchQuery);

    return catalogItems.filter((item) => {
      if (item.kind !== activeCatalogKind) {
        return false;
      }

      const searchableText = searchableValues(item).map(normalizeName).join(" ");

      if (normalizedQuery && !searchableText.includes(normalizedQuery)) {
        return false;
      }

      if (isCardItem(item) && rarityFilter !== "All" && item.rarity !== rarityFilter) {
        return false;
      }

      if (isCardItem(item) && typeFilter !== "All" && item.cardType !== typeFilter) {
        return false;
      }

      if (isCardItem(item) && colorFilter !== "All" && item.character !== colorFilter) {
        return false;
      }

      if (isRelicItem(item) && relicRarityFilter !== "All" && item.rarity !== relicRarityFilter) {
        return false;
      }

      if (isPotionItem(item) && rarityFilter !== "All" && item.rarity !== rarityFilter) {
        return false;
      }

      if ((isRelicItem(item) || isPotionItem(item)) && availabilityFilter !== "All" && item.character !== availabilityFilter) {
        return false;
      }

      return true;
    });
  }, [activeCatalogKind, availabilityFilter, colorFilter, rarityFilter, relicRarityFilter, searchQuery, typeFilter]);

  const focusedItemIds = useMemo(
    () => new Set(selectedRecommendation?.relatedItemIds ?? []),
    [selectedRecommendation]
  );

  const focusedCatalogItems = useMemo(() => {
    if (focusedItemIds.size === 0) {
      return undefined;
    }

    return catalogItems.filter((item) => focusedItemIds.has(item.id));
  }, [focusedItemIds]);

  const visibleCatalogItems = focusedCatalogItems ?? filteredCatalogItems;

  function resetFilters() {
    setSearchQuery("");
    setRarityFilter("All");
    setRelicRarityFilter("All");
    setTypeFilter("All");
    setColorFilter("All");
    setAvailabilityFilter("All");
  }

  function analyzeRun() {
    const parsed = parseRunStateJson(runContents, catalogItems);

    setSelectedRecommendation(undefined);

    if (!parsed.ok) {
      setAnalysis({ status: "error", errors: parsed.errors, warnings: [], recommendations: [] });
      return;
    }

    setAnalysis({
      status: "ready",
      errors: [],
      warnings: parsed.value.warnings,
      recommendations: getRunRecommendations(parsed.value),
      run: parsed.value
    });
  }

  function handleRunContentsChange(value: string) {
    setRunContents(value);
    setSelectedRecommendation(undefined);
    setAnalysis({ status: "idle", errors: [], warnings: [], recommendations: [] });
  }

  function handleRunFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const reader = new FileReader();

    reader.addEventListener("load", () => {
      setRunContents(typeof reader.result === "string" ? reader.result : "");
      setSelectedRecommendation(undefined);
      setAnalysis({ status: "idle", errors: [], warnings: [], recommendations: [] });
    });

    reader.addEventListener("error", () => {
      setAnalysis({
        status: "error",
        errors: ["Could not read the selected .run file."],
        warnings: [],
        recommendations: []
      });
    });

    reader.readAsText(file);
    event.target.value = "";
  }

  function clearRecommendationFocus() {
    setSelectedRecommendation(undefined);
  }

  return (
    <div className="app-shell">
      <header className="app-header" aria-label="Primary">
        <div className="brand-block">
          <p className="eyebrow">Slay the Spire</p>
          <h1>Spire Guide</h1>
        </div>

        <div className="sidebar-summary">
          <span>{cardItems.length} cards</span>
          <span>{relicItems.length} relics</span>
          <span>{potionItems.length} potions</span>
          <span>{characterItems.length} characters</span>
          <span>{analysis.recommendations.length} recommendations</span>
        </div>
      </header>

      <main className="workbench">
          <section className="run-helper-pane" aria-label="Run helper">
            <div className="run-editor">
              <label className="file-upload">
                <span>Upload .run file</span>
                <input
                  aria-label="Upload .run file"
                  type="file"
                  accept=".run,.json,application/json,text/plain"
                  onChange={handleRunFileUpload}
                />
              </label>
              <label htmlFor="run-contents">RUN file contents</label>
              <textarea
                id="run-contents"
                value={runContents}
                onChange={(event) => handleRunContentsChange(event.target.value)}
                spellCheck={false}
              />
              <button type="button" className="primary-action" onClick={analyzeRun}>
                Analyze Run
              </button>
            </div>

            <div className="analysis-panel">
              {analysis.errors.length > 0 ? (
                <div className="notice error" role="alert">
                  {analysis.errors.map((error) => (
                    <p key={error}>{error}</p>
                  ))}
                </div>
              ) : null}

              {analysis.warnings.length > 0 ? (
                <div className="notice warning">
                  {analysis.warnings.map((warning) => (
                    <p key={warning}>{warning}</p>
                  ))}
                </div>
              ) : null}

              {analysis.status === "ready" ? (
                <RunSummary
                  run={analysis.run}
                  recommendations={analysis.recommendations}
                  onSelectRecommendation={setSelectedRecommendation}
                  selectedRecommendationTitle={selectedRecommendation?.title}
                />
              ) : (
                <div className="empty-panel">
                  <h2>Run Helper</h2>
                  <p>Paste or upload a .run file to begin.</p>
                </div>
              )}
            </div>
          </section>

          <section className="wiki-evidence-pane" aria-label="Wiki evidence">
            <form className="filter-bar" aria-label="Catalog filters">
              <div className="kind-switcher" aria-label="Catalog sections">
                {catalogKindOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={activeCatalogKind === option.value ? "kind-button active" : "kind-button"}
                    aria-pressed={activeCatalogKind === option.value}
                    onClick={() => {
                      setActiveCatalogKind(option.value);
                      resetFilters();
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={searchPlaceholder(activeCatalogKind)}
                aria-label={searchPlaceholder(activeCatalogKind)}
              />

              {activeCatalogKind === "card" ? (
                <>
                  <RaritySelect value={rarityFilter} options={rarityOptions} onChange={setRarityFilter} />
                  <label className="select-field">
                    <span>Type:</span>
                    <select
                      value={typeFilter}
                      onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
                      aria-label="Type"
                    >
                      {typeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="select-field">
                    <span>Color:</span>
                    <select
                      value={colorFilter}
                      onChange={(event) => setColorFilter(event.target.value as ColorFilter)}
                      aria-label="Color"
                    >
                      {colorOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : null}

              {activeCatalogKind === "relic" ? (
                <>
                  <RaritySelect value={relicRarityFilter} options={relicRarityOptions} onChange={setRelicRarityFilter} />
                  <AvailabilitySelect value={availabilityFilter} onChange={setAvailabilityFilter} />
                </>
              ) : null}

              {activeCatalogKind === "potion" ? (
                <>
                  <RaritySelect value={rarityFilter} options={rarityOptions} onChange={setRarityFilter} />
                  <AvailabilitySelect value={availabilityFilter} onChange={setAvailabilityFilter} />
                </>
              ) : null}

              <button type="button" className="reset-button" onClick={resetFilters}>
                Reset All Filters
              </button>
            </form>

            {selectedRecommendation ? (
              <div className="focus-banner">
                <span>Focused by: {selectedRecommendation.title}</span>
                <button type="button" onClick={clearRecommendationFocus}>
                  Clear focus
                </button>
              </div>
            ) : null}

            <section className="wiki-results" aria-label="Wiki evidence results">
              {visibleCatalogItems.length > 0 ? (
                <ul className="wiki-tile-grid" aria-label="Wiki evidence results">
                  {visibleCatalogItems.map((item) => (
                    <CatalogTile key={item.id} item={item} focused={focusedItemIds.has(item.id)} />
                  ))}
                </ul>
              ) : (
                <p className="empty-state">No items match the current filters.</p>
              )}
            </section>

            <p className="catalog-attribution">
              Data from{" "}
              <a href="https://slaythespire.wiki.gg/" target="_blank" rel="noreferrer">
                {metadata.source}
              </a>{" "}
              under {metadata.license}.
            </p>
          </section>
      </main>
    </div>
  );
}

function CardTile({ card, focused }: { card: CardItem; focused: boolean }) {
  const [showUpgraded, setShowUpgraded] = useState(false);
  const displayName = getDisplayName(card);
  const imageSource = showUpgraded && card.images?.upgraded ? card.images.upgraded : card.images?.normal;
  const rulesText = showUpgraded && card.upgradedText ? card.upgradedText : card.text;
  const hasUpgrade = Boolean(card.images?.upgraded);

  return (
    <li>
      <article className={focused ? "wiki-tile card-tile focused" : "wiki-tile card-tile"} aria-label={displayName}>
        {imageSource ? <img src={imageSource} alt={`${displayName} card art`} className="card-image" /> : null}

        <div className="card-copy">
          <h2>{displayName}</h2>
          <p className="tile-meta">
            <span>{card.rarity}</span>
            <span>{card.character}</span>
            <span>{card.cardType}</span>
          </p>
          <p className="card-text">{renderCardText(rulesText)}</p>
          <div className="card-actions">
            <button
              type="button"
              className={showUpgraded ? "card-toggle active" : "card-toggle"}
              onClick={() => setShowUpgraded((currentValue) => !currentValue)}
              disabled={!hasUpgrade}
            >
              Upgrade
            </button>
          </div>
        </div>
      </article>
    </li>
  );
}

function CatalogTile({ item, focused }: { item: CatalogItem; focused: boolean }) {
  if (isCardItem(item)) {
    return <CardTile card={item} focused={focused} />;
  }

  if (isRelicItem(item)) {
    return <RelicTile relic={item} focused={focused} />;
  }

  if (isPotionItem(item)) {
    return <PotionTile potion={item} focused={focused} />;
  }

  if (isCharacterItem(item)) {
    return <CharacterTile character={item} focused={focused} />;
  }

  return null;
}

function RelicTile({ relic, focused }: { relic: RelicItem; focused: boolean }) {
  return (
    <li>
      <article className={focused ? "wiki-tile relic-tile focused" : "wiki-tile relic-tile"} aria-label={relic.name}>
        {relic.image ? <img src={relic.image} alt={`${relic.name} relic`} className="item-image" /> : null}
        <div className="card-copy">
          <h2>{relic.name}</h2>
          <p className="tile-meta">
            <span>{relic.rarity}</span>
            <span>{relic.character ?? "Any"}</span>
          </p>
          <p className="card-text">{renderCardText(relic.text)}</p>
          {relic.flavorText ? <p className="flavor-text">{relic.flavorText}</p> : null}
        </div>
      </article>
    </li>
  );
}

function PotionTile({ potion, focused }: { potion: PotionItem; focused: boolean }) {
  return (
    <li>
      <article className={focused ? "wiki-tile potion-tile focused" : "wiki-tile potion-tile"} aria-label={potion.name}>
        {potion.image ? <img src={potion.image} alt={`${potion.name} potion`} className="item-image" /> : null}
        <div className="card-copy">
          <h2>{potion.name}</h2>
          <p className="tile-meta">
            <span>{potion.rarity}</span>
            <span>{potion.character ?? "Any"}</span>
          </p>
          <p className="card-text">{renderCardText(potion.text)}</p>
          {potion.upgradedText && potion.upgradedText !== potion.text ? (
            <p className="card-text">
              <strong>Sacred Bark:</strong> {renderCardText(potion.upgradedText)}
            </p>
          ) : null}
        </div>
      </article>
    </li>
  );
}

function CharacterTile({ character, focused }: { character: CharacterItem; focused: boolean }) {
  return (
    <li>
      <article className={focused ? "wiki-tile character-tile focused" : "wiki-tile character-tile"} aria-label={character.name}>
        {character.image ? <img src={character.image} alt={`${character.name}`} className="character-image" /> : null}
        <div className="card-copy">
          <h2>{character.name}</h2>
          <p className="tile-meta">
            <span>{character.maxHp} HP</span>
            <span>{character.startingRelic}</span>
          </p>
          <p className="card-text">{character.text}</p>
          <p className="card-text">
            Starting deck: {character.startingDeck.map((entry) => `${entry.name} x${entry.count}`).join(", ")}
          </p>
          <p className="card-text">Unique potions: {character.uniquePotions.join(", ")}</p>
        </div>
      </article>
    </li>
  );
}

function RaritySelect<T extends string>({
  value,
  options,
  onChange
}: {
  value: T;
  options: T[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="select-field">
      <span>Rarity:</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)} aria-label="Rarity">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function AvailabilitySelect({
  value,
  onChange
}: {
  value: AvailabilityFilter;
  onChange: (value: AvailabilityFilter) => void;
}) {
  return (
    <label className="select-field">
      <span>Available:</span>
      <select value={value} onChange={(event) => onChange(event.target.value as AvailabilityFilter)} aria-label="Available">
        {availabilityOptions.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function RunSummary({
  run,
  recommendations,
  onSelectRecommendation,
  selectedRecommendationTitle
}: {
  run: CurrentRunState;
  recommendations: Recommendation[];
  onSelectRecommendation: (recommendation: Recommendation) => void;
  selectedRecommendationTitle?: string;
}) {
  return (
    <>
      <div className="run-stats">
        <div>
          <span>Character</span>
          <strong>{run.character}</strong>
        </div>
        <div>
          <span>Floor</span>
          <strong>{run.floor}</strong>
        </div>
        <div>
          <span>HP</span>
          <strong>
            {run.hp}/{run.maxHp}
          </strong>
        </div>
        <div>
          <span>Gold</span>
          <strong>{run.gold}</strong>
        </div>
      </div>

      <div className="run-inventory" aria-label="Recognized inventory">
        <InventoryGroup title="Relics" entries={run.relics} />
        <InventoryGroup title="Potions" entries={run.potions} />
      </div>

      <div className="recommendation-list" aria-label="Recommendations">
        {recommendations.length > 0 ? (
          recommendations.map((recommendation) => (
            <button
              key={recommendation.title}
              type="button"
              aria-label={recommendation.title}
              className={
                selectedRecommendationTitle === recommendation.title
                  ? "recommendation-card selected"
                  : "recommendation-card"
              }
              onClick={() => onSelectRecommendation(recommendation)}
            >
              <span className="recommendation-copy">
                <strong>{recommendation.title}</strong>
                <span>{recommendation.explanation}</span>
              </span>
              <span className={`priority priority-${recommendation.priority}`}>{recommendation.priority}</span>
            </button>
          ))
        ) : (
          <p className="empty-state">No recommendations for this run state yet.</p>
        )}
      </div>
    </>
  );
}

function InventoryGroup({ title, entries }: { title: string; entries: CurrentRunState["relics"] }) {
  const knownEntries = entries.filter((entry) => entry.catalogItem);

  return (
    <section>
      <h2>{title}</h2>
      {knownEntries.length > 0 ? (
        <ul>
          {knownEntries.map((entry) => (
            <li key={`${title}-${entry.name}`}>{entry.catalogItem?.name ?? entry.name}</li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">None recognized.</p>
      )}
    </section>
  );
}

function getDisplayName(card: CardItem): string {
  if (card.rarity === "Starter" && (card.name === "Defend" || card.name === "Strike")) {
    return `${card.name} (${card.character})`;
  }

  return card.name;
}

function searchPlaceholder(kind: CatalogKindFilter): string {
  switch (kind) {
    case "relic":
      return "Search for a relic";
    case "character":
      return "Search for a character";
    case "potion":
      return "Search for a potion";
    case "card":
    default:
      return "Search for a card";
  }
}

function searchableValues(item: CatalogItem): string[] {
  const values = [item.name, item.text, item.kind, ...item.tags];

  if (isCardItem(item)) {
    values.push(getDisplayName(item), item.character, item.cardType, item.rarity);
  } else if (isRelicItem(item)) {
    values.push(item.rarity, item.character ?? "Any", item.flavorText ?? "");
  } else if (isPotionItem(item)) {
    values.push(item.rarity, item.character ?? "Any", item.upgradedText ?? "");
  } else if (isCharacterItem(item)) {
    values.push(
      String(item.maxHp),
      item.startingRelic,
      item.bossRelicUpgrade ?? "",
      ...item.startingDeck.map((entry) => entry.name),
      ...item.uniqueRelics,
      ...item.uniquePotions
    );
  }

  return values;
}

function renderCardText(text: string) {
  const parts = text.split(" ");

  return parts.map((part, index) => {
    const suffix = index === parts.length - 1 ? "" : " ";

    if (part.replace(".", "") === "Block") {
      return (
        <span key={`${part}-${index}`} className="keyword">
          Block{part.endsWith(".") ? "." : ""}
          {suffix}
        </span>
      );
    }

    if (part.replace(".", "") === "Vulnerable") {
      return (
        <span key={`${part}-${index}`} className="keyword">
          Vulnerable{part.endsWith(".") ? "." : ""}
          {suffix}
        </span>
      );
    }

    return `${part}${suffix}`;
  });
}

export default App;
