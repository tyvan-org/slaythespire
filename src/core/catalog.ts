import cardImageManifest from "../../cards/manifest.json";

const cardImageUrls = import.meta.glob("../../cards/**/*.png", {
  eager: true,
  import: "default",
  query: "?url"
}) as Record<string, string>;

export type Character = "Ironclad" | "Silent" | "Defect" | "Watcher" | "Colorless" | "Curse";
export type CardType = "Attack" | "Skill" | "Power" | "Status" | "Curse" | "Unknown";
export type Rarity = "Common" | "Uncommon" | "Rare" | "Starter" | "Special" | "Curse" | "Unknown";

type BaseCatalogItem = {
  id: string;
  kind: "card" | "relic" | "potion" | "event";
  name: string;
  text: string;
  tags: string[];
};

export type CardItem = BaseCatalogItem & {
  kind: "card";
  character: Character;
  cardType: CardType;
  cost: number;
  rarity: Rarity;
  upgradedText?: string;
  images?: {
    normal: string;
    upgraded?: string;
  };
};

export type RelicItem = BaseCatalogItem & {
  kind: "relic";
  rarity: Rarity | "Boss" | "Shop";
};

export type PotionItem = BaseCatalogItem & {
  kind: "potion";
  rarity: Rarity;
};

export type EventItem = BaseCatalogItem & {
  kind: "event";
  act: "Act 1" | "Act 2" | "Act 3" | "Any";
};

export type CatalogItem = CardItem | RelicItem | PotionItem | EventItem;

export type CatalogFilters = {
  kind?: CatalogItem["kind"];
  character?: Character;
  cardType?: CardType;
  cost?: number;
  tag?: string;
};

type CardImageManifestEntry = {
  name: string;
  normal_url?: string | null;
  normal_path: string | null;
  upgraded_path?: string | null;
  type?: string | null;
  rarity?: string | null;
  text?: string | null;
  upgraded_text?: string | null;
};

const baseCatalogItems: CatalogItem[] = [
  {
    id: "card-strike",
    kind: "card",
    name: "Strike",
    text: "Deal 6 damage.",
    tags: ["damage", "starter"],
    character: "Ironclad",
    cardType: "Attack",
    cost: 1,
    rarity: "Starter"
  },
  {
    id: "card-defend",
    kind: "card",
    name: "Defend",
    text: "Gain 5 Block.",
    tags: ["block", "starter"],
    character: "Ironclad",
    cardType: "Skill",
    cost: 1,
    rarity: "Starter"
  },
  {
    id: "card-bash",
    kind: "card",
    name: "Bash",
    text: "Deal 8 damage. Apply 2 Vulnerable.",
    tags: ["damage", "vulnerable", "starter"],
    character: "Ironclad",
    cardType: "Attack",
    cost: 2,
    rarity: "Starter"
  },
  {
    id: "card-pommel-strike",
    kind: "card",
    name: "Pommel Strike",
    text: "Deal 9 damage. Draw 1 card.",
    tags: ["damage", "draw"],
    character: "Ironclad",
    cardType: "Attack",
    cost: 1,
    rarity: "Common"
  },
  {
    id: "card-shrug-it-off",
    kind: "card",
    name: "Shrug It Off",
    text: "Gain 8 Block. Draw 1 card.",
    tags: ["block", "draw"],
    character: "Ironclad",
    cardType: "Skill",
    cost: 1,
    rarity: "Common"
  },
  {
    id: "card-inflame",
    kind: "card",
    name: "Inflame",
    text: "Gain 2 Strength.",
    tags: ["strength", "scaling"],
    character: "Ironclad",
    cardType: "Power",
    cost: 1,
    rarity: "Uncommon"
  },
  {
    id: "relic-burning-blood",
    kind: "relic",
    name: "Burning Blood",
    text: "At the end of combat, heal 6 HP.",
    tags: ["healing", "starter", "ironclad"],
    rarity: "Starter"
  },
  {
    id: "relic-vajra",
    kind: "relic",
    name: "Vajra",
    text: "At the start of each combat, gain 1 Strength.",
    tags: ["strength", "damage"],
    rarity: "Common"
  },
  {
    id: "potion-fire-potion",
    kind: "potion",
    name: "Fire Potion",
    text: "Deal 20 damage.",
    tags: ["damage"],
    rarity: "Common"
  },
  {
    id: "potion-strength-potion",
    kind: "potion",
    name: "Strength Potion",
    text: "Gain 2 Strength.",
    tags: ["strength"],
    rarity: "Common"
  },
  {
    id: "event-neow",
    kind: "event",
    name: "Neow",
    text: "Choose a starting bonus before beginning the run.",
    tags: ["start", "bonus"],
    act: "Any"
  },
  {
    id: "event-big-fish",
    kind: "event",
    name: "Big Fish",
    text: "Choose between a Banana, Donut, or Box.",
    tags: ["healing", "max hp", "relic"],
    act: "Act 1"
  }
];

export const catalogItems: CatalogItem[] = applyCardImages(expandCardCatalog(baseCatalogItems, cardImageManifest), cardImageManifest);

export function expandCardCatalog(items: CatalogItem[], manifest: readonly CardImageManifestEntry[]): CatalogItem[] {
  const existingCardImageKeys = new Set(
    items.filter(isCardItem).map((item) => normalizeName(`${item.name} (${item.character})`))
  );
  const existingNames = new Set(items.map((item) => normalizeName(item.name)));
  const manifestCards = manifest
    .filter((entry) => entry.normal_path)
    .filter((entry) => !existingNames.has(normalizeName(entry.name)) && !existingCardImageKeys.has(normalizeName(entry.name)))
    .map(manifestEntryToCard);

  return [...items, ...manifestCards];
}

export function applyCardImages(
  items: CatalogItem[],
  manifest: readonly CardImageManifestEntry[],
  imageUrlMap: Record<string, string> = cardImageUrls
): CatalogItem[] {
  const imageEntriesByName = new Map(manifest.map((entry) => [normalizeName(entry.name), entry]));

  return items.map((item) => {
    if (!isCardItem(item)) {
      return item;
    }

    const imageEntry = findCardImageEntry(item, imageEntriesByName);

    if (!imageEntry?.normal_path) {
      return item;
    }

    return {
      ...item,
      text: imageEntry.text ?? item.text,
      upgradedText: imageEntry.upgraded_text ?? item.upgradedText,
      images: {
        normal: toCardImageUrl(imageEntry.normal_path, imageUrlMap),
        upgraded: imageEntry.upgraded_path ? toCardImageUrl(imageEntry.upgraded_path, imageUrlMap) : undefined
      }
    };
  });
}

export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function findCatalogItemByName(items: CatalogItem[], name: string): CatalogItem | undefined {
  const normalizedName = normalizeName(name);

  return items.find((item) => normalizeName(item.name) === normalizedName);
}

export function searchCatalog(items: CatalogItem[], query: string): CatalogItem[] {
  const normalizedQuery = normalizeName(query);

  if (!normalizedQuery) {
    return items;
  }

  return items.filter((item) => searchableValues(item).some((value) => normalizeName(value).includes(normalizedQuery)));
}

export function filterCatalog(items: CatalogItem[], filters: CatalogFilters): CatalogItem[] {
  const normalizedTag = filters.tag ? normalizeName(filters.tag) : undefined;

  return items.filter((item) => {
    if (filters.kind && item.kind !== filters.kind) {
      return false;
    }

    if (filters.character && (!isCardItem(item) || item.character !== filters.character)) {
      return false;
    }

    if (filters.cardType && (!isCardItem(item) || item.cardType !== filters.cardType)) {
      return false;
    }

    if (filters.cost !== undefined && (!isCardItem(item) || item.cost !== filters.cost)) {
      return false;
    }

    if (normalizedTag && !item.tags.some((tag) => normalizeName(tag) === normalizedTag)) {
      return false;
    }

    return true;
  });
}

function isCardItem(item: CatalogItem): item is CardItem {
  return item.kind === "card";
}

function findCardImageEntry(
  item: CardItem,
  imageEntriesByName: Map<string, CardImageManifestEntry>
): CardImageManifestEntry | undefined {
  return imageEntriesByName.get(normalizeName(item.name)) ?? imageEntriesByName.get(normalizeName(`${item.name} (${item.character})`));
}

function toCardImageUrl(path: string, imageUrlMap: Record<string, string>): string {
  const normalizedPath = path.replace(/\\/g, "/");

  return imageUrlMap[`../../${normalizedPath}`] ?? `/${normalizedPath}`;
}

function manifestEntryToCard(entry: CardImageManifestEntry): CardItem {
  const character = getCharacterFromImageUrl(entry.normal_url);
  const cardType = toCardType(entry.type) ?? (character === "Curse" ? "Curse" : isStatusCard(entry.name) ? "Status" : "Unknown");
  const rarity = toRarity(entry.rarity) ?? "Unknown";

  return {
    id: `card-${slugify(entry.name)}`,
    kind: "card",
    name: entry.name,
    text: entry.text ?? "Card details are available from the wiki image.",
    tags: [character.toLowerCase(), cardType.toLowerCase(), rarity.toLowerCase()],
    character,
    cardType,
    cost: -1,
    rarity,
    upgradedText: entry.upgraded_text ?? undefined
  };
}

function getCharacterFromImageUrl(url?: string | null): Character {
  const colorPrefix = url?.match(/\/thumb\/([^-/]+)-/)?.[1];

  switch (colorPrefix) {
    case "Red":
      return "Ironclad";
    case "Green":
      return "Silent";
    case "Blue":
      return "Defect";
    case "Purple":
      return "Watcher";
    case "Curse":
      return "Curse";
    default:
      return "Colorless";
  }
}

function isStatusCard(name: string): boolean {
  return ["Dazed", "Slimed", "Void", "Wound"].includes(name);
}

function toCardType(value?: string | null): CardType | undefined {
  return isOneOf(value, ["Attack", "Skill", "Power", "Status", "Curse", "Unknown"]);
}

function toRarity(value?: string | null): Rarity | undefined {
  if (value === "Basic") {
    return "Starter";
  }

  return isOneOf(value, ["Common", "Uncommon", "Rare", "Starter", "Special", "Curse", "Unknown"]);
}

function isOneOf<T extends string>(value: string | null | undefined, options: readonly T[]): T | undefined {
  return options.find((option) => option === value);
}

function slugify(value: string): string {
  return normalizeName(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function searchableValues(item: CatalogItem): string[] {
  const values = [item.name, item.text, item.kind, ...item.tags];

  if (isCardItem(item)) {
    values.push(item.character, item.rarity, item.cardType, String(item.cost));
  } else if (item.kind === "event") {
    values.push(item.act);
  } else {
    values.push(item.rarity);
  }

  return values;
}
