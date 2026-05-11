import { useMemo, useState } from "react";
import {
  type CardItem,
  type CatalogFilters,
  type CatalogItem,
  catalogItems,
  filterCatalog,
  searchCatalog
} from "./core/catalog";
import { type Recommendation, getRunRecommendations } from "./core/recommendations";
import { type CurrentRunState, parseRunStateJson } from "./core/runState";

type ActiveTab = "wiki" | "run-helper";
type FilterKey = "ironclad" | "attack" | "cost-1" | "strength";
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

const filterConfig: Array<{ key: FilterKey; label: string; filters: CatalogFilters }> = [
  { key: "ironclad", label: "Ironclad", filters: { character: "Ironclad" } },
  { key: "attack", label: "Attack", filters: { cardType: "Attack" } },
  { key: "cost-1", label: "Cost 1", filters: { cost: 1 } },
  { key: "strength", label: "Strength", filters: { tag: "strength" } }
];

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("wiki");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<FilterKey[]>([]);
  const [selectedItemId, setSelectedItemId] = useState("card-strike");
  const [runJson, setRunJson] = useState(defaultRunJson);
  const [analysis, setAnalysis] = useState<AnalysisState>({
    status: "idle",
    errors: [],
    warnings: [],
    recommendations: []
  });

  const visibleItems = useMemo(() => {
    const searchedItems = searchCatalog(catalogItems, searchQuery);

    return activeFilters.reduce((items, filterKey) => {
      const config = filterConfig.find((filter) => filter.key === filterKey);

      return config ? filterCatalog(items, config.filters) : items;
    }, searchedItems);
  }, [activeFilters, searchQuery]);

  const selectedItem = visibleItems.find((item) => item.id === selectedItemId) ?? visibleItems[0] ?? catalogItems[0];

  function toggleFilter(filterKey: FilterKey) {
    setActiveFilters((currentFilters) =>
      currentFilters.includes(filterKey)
        ? currentFilters.filter((currentFilter) => currentFilter !== filterKey)
        : [...currentFilters, filterKey]
    );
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
      <aside className="sidebar" aria-label="Primary">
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
          <span>{catalogItems.length} entries</span>
          <span>{analysis.recommendations.length} recommendations</span>
        </div>
      </aside>

      <main className="workspace">
        {activeTab === "wiki" ? (
          <section className="wiki-view" aria-label="Wiki catalog">
            <div className="topbar">
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search cards, relics, potions, events"
                aria-label="Search catalog"
              />
              <div className="filter-strip" aria-label="Catalog filters">
                {filterConfig.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    className={activeFilters.includes(filter.key) ? "filter-button active" : "filter-button"}
                    aria-pressed={activeFilters.includes(filter.key)}
                    onClick={() => toggleFilter(filter.key)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="catalog-layout">
              <div className="result-list" aria-label="Catalog results">
                {visibleItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={item.id === selectedItem.id ? "result-row active" : "result-row"}
                    aria-current={item.id === selectedItem.id ? "true" : undefined}
                    onClick={() => setSelectedItemId(item.id)}
                  >
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.text}</small>
                    </span>
                    <span className="pill">{item.kind}</span>
                  </button>
                ))}
                {visibleItems.length === 0 ? <p className="empty-state">No entries match the current filters.</p> : null}
              </div>

              <ItemDetail item={selectedItem} />
            </div>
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

function ItemDetail({ item }: { item: CatalogItem }) {
  const meta = getItemMeta(item);

  return (
    <aside className="detail-panel" aria-label="Selected catalog item">
      <p className="eyebrow">{item.kind}</p>
      <h2>{item.name}</h2>
      <p>{item.text}</p>
      <dl>
        {meta.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="tag-list">
        {item.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </aside>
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

function getItemMeta(item: CatalogItem): Array<[string, string | number]> {
  if (isCardItem(item)) {
    return [
      ["Character", item.character],
      ["Type", item.cardType],
      ["Cost", item.cost],
      ["Rarity", item.rarity]
    ];
  }

  if (item.kind === "event") {
    return [["Act", item.act]];
  }

  return [["Rarity", item.rarity]];
}

function isCardItem(item: CatalogItem): item is CardItem {
  return item.kind === "card";
}

export default App;
