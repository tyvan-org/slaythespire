import { useMemo, useState } from "react";
import { type CardItem, catalogItems, normalizeName } from "./core/catalog";
import { type Recommendation, getRunRecommendations } from "./core/recommendations";
import { type CurrentRunState, parseRunStateJson } from "./core/runState";

type ActiveTab = "wiki" | "run-helper";
type RarityFilter = "All" | CardItem["rarity"];
type TypeFilter = "All" | CardItem["cardType"];
type ColorFilter = "All" | CardItem["character"];
type AnalysisState =
  | { status: "idle"; errors: string[]; warnings: string[]; recommendations: Recommendation[]; run?: CurrentRunState }
  | { status: "error"; errors: string[]; warnings: string[]; recommendations: Recommendation[]; run?: CurrentRunState }
  | { status: "ready"; errors: string[]; warnings: string[]; recommendations: Recommendation[]; run: CurrentRunState };

const defaultRunJson = JSON.stringify(
  {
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
  },
  null,
  2
);

const cardItems = catalogItems.filter((item): item is CardItem => item.kind === "card");
const rarityOptions: RarityFilter[] = ["All", "Starter", "Common", "Uncommon", "Rare", "Special", "Curse", "Unknown"];
const typeOptions: TypeFilter[] = ["All", "Attack", "Skill", "Power", "Status", "Curse", "Unknown"];
const colorOptions: ColorFilter[] = ["All", "Ironclad", "Silent", "Defect", "Watcher", "Colorless", "Curse"];

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("wiki");
  const [searchQuery, setSearchQuery] = useState("");
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>("All");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const [colorFilter, setColorFilter] = useState<ColorFilter>("All");
  const [runJson, setRunJson] = useState(defaultRunJson);
  const [analysis, setAnalysis] = useState<AnalysisState>({
    status: "idle",
    errors: [],
    warnings: [],
    recommendations: []
  });

  const visibleCards = useMemo(() => {
    const normalizedQuery = normalizeName(searchQuery);

    return cardItems.filter((card) => {
      const searchableText = [getDisplayName(card), card.name, card.text, card.character, card.cardType, card.rarity, ...card.tags]
        .map(normalizeName)
        .join(" ");

      if (normalizedQuery && !searchableText.includes(normalizedQuery)) {
        return false;
      }

      if (rarityFilter !== "All" && card.rarity !== rarityFilter) {
        return false;
      }

      if (typeFilter !== "All" && card.cardType !== typeFilter) {
        return false;
      }

      if (colorFilter !== "All" && card.character !== colorFilter) {
        return false;
      }

      return true;
    });
  }, [colorFilter, rarityFilter, searchQuery, typeFilter]);

  function resetFilters() {
    setSearchQuery("");
    setRarityFilter("All");
    setTypeFilter("All");
    setColorFilter("All");
  }

  function analyzeRun() {
    const parsed = parseRunStateJson(runJson, catalogItems);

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

  return (
    <div className="app-shell">
      <header className="app-header" aria-label="Primary">
        <div className="brand-block">
          <p className="eyebrow">Slay the Spire</p>
          <h1>Spire Guide</h1>
        </div>

        <nav className="tab-list" aria-label="Guide sections">
          <button
            type="button"
            className={activeTab === "wiki" ? "tab-button active" : "tab-button"}
            aria-pressed={activeTab === "wiki"}
            onClick={() => setActiveTab("wiki")}
          >
            Wiki Catalog
          </button>
          <button
            type="button"
            className={activeTab === "run-helper" ? "tab-button active" : "tab-button"}
            aria-pressed={activeTab === "run-helper"}
            onClick={() => setActiveTab("run-helper")}
          >
            Run Helper
          </button>
        </nav>

        <div className="sidebar-summary">
          <span>{cardItems.length} cards</span>
          <span>{analysis.recommendations.length} recommendations</span>
        </div>
      </header>

      <main className="workspace">
        {activeTab === "wiki" ? (
          <section className="wiki-view" aria-label="Wiki catalog">
            <form className="filter-bar" aria-label="Card filters">
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search for a card"
                aria-label="Search for a card"
              />

              <label className="select-field">
                <span>Rarity:</span>
                <select
                  value={rarityFilter}
                  onChange={(event) => setRarityFilter(event.target.value as RarityFilter)}
                  aria-label="Rarity"
                >
                  {rarityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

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

              <button type="button" className="reset-button" onClick={resetFilters}>
                Reset All Filters
              </button>
            </form>

            <section className="card-results" aria-label="Card results">
              {visibleCards.length > 0 ? (
                <ul aria-label="Card results">
                  {visibleCards.map((card) => (
                    <CardRow key={card.id} card={card} />
                  ))}
                </ul>
              ) : (
                <p className="empty-state">No cards match the current filters.</p>
              )}
            </section>
          </section>
        ) : (
          <section className="run-helper-view" aria-label="Run helper">
            <div className="run-editor">
              <label htmlFor="run-json">Current run JSON</label>
              <textarea
                id="run-json"
                value={runJson}
                onChange={(event) => setRunJson(event.target.value)}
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
                <RunSummary run={analysis.run} recommendations={analysis.recommendations} />
              ) : (
                <div className="empty-panel">
                  <h2>Run Helper</h2>
                  <p>Paste a current run payload to surface deck risks and card-choice recommendations.</p>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function CardRow({ card }: { card: CardItem }) {
  const [showUpgraded, setShowUpgraded] = useState(false);
  const displayName = getDisplayName(card);
  const imageSource = showUpgraded && card.images?.upgraded ? card.images.upgraded : card.images?.normal;
  const rulesText = showUpgraded && card.upgradedText ? card.upgradedText : card.text;
  const hasUpgrade = Boolean(card.images?.upgraded);

  return (
    <li>
      <article className="card-row" aria-label={displayName}>
        {imageSource ? <img src={imageSource} alt={`${displayName} card art`} className="card-image" /> : null}

        <div className="card-copy">
          <h2>{displayName}</h2>
          <p className="card-meta">
            {card.rarity} - {card.character} - {card.cardType}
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

function RunSummary({ run, recommendations }: { run: CurrentRunState; recommendations: Recommendation[] }) {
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

      <div className="recommendation-list" aria-label="Recommendations">
        {recommendations.length > 0 ? (
          recommendations.map((recommendation) => (
            <article key={recommendation.title} className="recommendation-card">
              <div>
                <h2>{recommendation.title}</h2>
                <p>{recommendation.explanation}</p>
              </div>
              <span className={`priority priority-${recommendation.priority}`}>{recommendation.priority}</span>
            </article>
          ))
        ) : (
          <p className="empty-state">No recommendations for this run state yet.</p>
        )}
      </div>
    </>
  );
}

function getDisplayName(card: CardItem): string {
  if (card.rarity === "Starter" && (card.name === "Defend" || card.name === "Strike")) {
    return `${card.name} (${card.character})`;
  }

  return card.name;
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
