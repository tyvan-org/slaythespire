import { type CatalogItem, type Character, findCatalogItemByName } from "./catalog";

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

const playableCharacters = ["Ironclad", "Silent", "Defect", "Watcher"] as const;

type ParsedRunState = {
  character?: unknown;
  act?: unknown;
  floor?: unknown;
  hp?: unknown;
  maxHp?: unknown;
  gold?: unknown;
  deck?: unknown;
  relics?: unknown;
  potions?: unknown;
  availableChoices?: unknown;
};

type OfficialRunState = {
  character_chosen?: unknown;
  floor_reached?: unknown;
  current_hp_per_floor?: unknown;
  max_hp_per_floor?: unknown;
  gold?: unknown;
  master_deck?: unknown;
  relics?: unknown;
  card_choices?: unknown;
};

export function parseRunStateJson(rawJson: string, catalog: CatalogItem[]): ParseRunStateResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawJson);
  } catch (error) {
    return { ok: false, errors: [`Invalid JSON: ${error instanceof Error ? error.message : "Unable to parse."}`] };
  }

  if (!isRecord(parsed)) {
    return { ok: false, errors: ["Run state must be a JSON object."] };
  }

  const run = isOfficialRunState(parsed) ? mapOfficialRunState(parsed) : (parsed as ParsedRunState);
  const errors: string[] = [];

  if (!isPlayableCharacter(run.character)) {
    errors.push("character must be Ironclad, Silent, Defect, or Watcher.");
  }

  if (!isIntegerInRange(run.act, 1, 4)) {
    errors.push("act must be an integer between 1 and 4.");
  }

  if (!isIntegerInRange(run.floor, 0, 57)) {
    errors.push("floor must be an integer between 0 and 57.");
  }

  if (!isPositiveNumber(run.maxHp)) {
    errors.push("maxHp must be a positive number.");
  }

  if (!isNumber(run.hp) || (isNumber(run.maxHp) && (run.hp < 0 || run.hp > run.maxHp))) {
    errors.push("hp must be a number between 0 and maxHp.");
  }

  if (!isNumber(run.gold) || run.gold < 0) {
    errors.push("gold must be a number from 0 upward.");
  }

  validateStringArray(run.deck, "deck", errors);
  validateStringArray(run.relics, "relics", errors);
  validateStringArray(run.potions, "potions", errors);

  if (run.availableChoices !== undefined) {
    validateStringArray(run.availableChoices, "availableChoices", errors);
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const character = run.character as Character;
  const act = run.act as number;
  const floor = run.floor as number;
  const hp = run.hp as number;
  const maxHp = run.maxHp as number;
  const gold = run.gold as number;
  const deck = run.deck as string[];
  const relics = run.relics as string[];
  const potions = run.potions as string[];
  const availableChoices = (run.availableChoices ?? []) as string[];
  const warnings: string[] = [];

  return {
    ok: true,
    value: {
      character,
      act,
      floor,
      hp,
      maxHp,
      gold,
      deck: mapEntries(deck, catalog, "deck", warnings),
      relics: mapEntries(relics, catalog, "relic", warnings),
      potions: mapEntries(potions, catalog, "potion", warnings),
      availableChoices: mapEntries(availableChoices, catalog, "available choice", warnings),
      warnings
    }
  };
}

function isOfficialRunState(value: Record<string, unknown>): value is OfficialRunState {
  return "character_chosen" in value || "master_deck" in value || "floor_reached" in value;
}

function mapOfficialRunState(run: OfficialRunState): ParsedRunState {
  const floor = isNumber(run.floor_reached) ? run.floor_reached : undefined;
  const latestHp = latestNumber(run.current_hp_per_floor);
  const latestMaxHp = latestNumber(run.max_hp_per_floor);

  return {
    character: mapOfficialCharacter(run.character_chosen),
    act: typeof floor === "number" ? actFromFloor(floor) : undefined,
    floor,
    hp: latestHp,
    maxHp: latestMaxHp,
    gold: run.gold,
    deck: normalizeOfficialNameArray(run.master_deck),
    relics: normalizeOfficialNameArray(run.relics),
    potions: [],
    availableChoices: latestCardChoiceNames(run.card_choices)
  };
}

function mapOfficialCharacter(value: unknown): Character | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const characters: Record<string, Character> = {
    IRONCLAD: "Ironclad",
    THE_SILENT: "Silent",
    SILENT: "Silent",
    DEFECT: "Defect",
    WATCHER: "Watcher"
  };

  return characters[value.toUpperCase()];
}

function actFromFloor(floor: number): number {
  if (floor <= 17) {
    return 1;
  }

  if (floor <= 34) {
    return 2;
  }

  if (floor <= 50) {
    return 3;
  }

  return 4;
}

function latestNumber(value: unknown): number | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  for (let index = value.length - 1; index >= 0; index -= 1) {
    if (isNumber(value[index])) {
      return value[index] as number;
    }
  }

  return undefined;
}

function normalizeOfficialNameArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    return undefined;
  }

  return value.map(normalizeOfficialName);
}

function latestCardChoiceNames(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const latestChoice = [...value].reverse().find(isCardChoiceRecord);

  if (!latestChoice) {
    return [];
  }

  return [
    latestChoice.picked,
    ...latestChoice.not_picked.filter((choice): choice is string => typeof choice === "string")
  ].map(normalizeOfficialName);
}

function isCardChoiceRecord(value: unknown): value is { picked: string; not_picked: unknown[] } {
  return (
    isRecord(value) &&
    typeof value.picked === "string" &&
    Array.isArray(value.not_picked)
  );
}

function normalizeOfficialName(value: string): string {
  return value
    .replace(/\+\d+$/, "")
    .replace(/_[A-Z]$/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPlayableCharacter(value: unknown): value is Character {
  return typeof value === "string" && playableCharacters.includes(value as (typeof playableCharacters)[number]);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return isNumber(value) && Number.isInteger(value) && value >= min && value <= max;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPositiveNumber(value: unknown): value is number {
  return isNumber(value) && value > 0;
}

function validateStringArray(value: unknown, fieldName: string, errors: string[]): asserts value is string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    errors.push(`${fieldName} must be an array of strings.`);
  }
}

function mapEntries(names: string[], catalog: CatalogItem[], label: string, warnings: string[]): RunEntry[] {
  return names.map((name) => {
    const catalogItem = findCatalogItemByName(catalog, name);

    if (!catalogItem) {
      warnings.push(`Unknown ${label}: ${name}`);
    }

    return { name, catalogItem };
  });
}
