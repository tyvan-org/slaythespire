import { fetchWikiPages, sourcePages } from "./fetchWikiPages.mjs";
import { parseCharacters } from "./parseCharacters.mjs";
import { parsePotions } from "./parsePotions.mjs";
import { parseRelics } from "./parseRelics.mjs";
import { inferTags, readCachedHtml, readJson, slugify, sortByName, writeJson } from "./importUtils.mjs";

const offline = process.argv.includes("--offline");
const refresh = process.argv.includes("--refresh");

if (!offline) {
  await fetchWikiPages({ refresh });
}

const cards = await buildCards();
const relics = parseRelics(await readCachedHtml("relicsList"));
const potions = parsePotions(await readCachedHtml("potionsList"));
const characters = parseCharacters({
  ironclad: await readCachedHtml("ironclad"),
  silent: await readCachedHtml("silent"),
  defect: await readCachedHtml("defect"),
  watcher: await readCachedHtml("watcher")
});

assertCount("cards", cards, 350);
assertCount("relics", relics, 150);
assertCount("potions", potions, 40);
assertCount("characters", characters, 4);

await writeJson("src/data/cards.json", cards);
await writeJson("src/data/relics.json", relics);
await writeJson("src/data/potions.json", potions);
await writeJson("src/data/characters.json", characters);
await writeJson("src/data/metadata.json", {
  source: "slaythespire.wiki.gg",
  license: "Creative Commons Attribution-ShareAlike 4.0",
  importedAt: new Date().toISOString(),
  sourceUrls: Object.values(sourcePages)
});

console.log(`Imported ${cards.length} cards, ${relics.length} relics, ${potions.length} potions, ${characters.length} characters.`);

async function buildCards() {
  const manifest = await readJson("cards/manifest.json");

  return sortByName(
    manifest
      .filter((entry) => entry.normal_path)
      .map((entry) => {
        const character = getCharacterFromImageUrl(entry.normal_url);
        const cardType = entry.type || (character === "Curse" ? "Curse" : isStatusCard(entry.name) ? "Status" : "Unknown");
        const rarity = entry.rarity === "Basic" ? "Starter" : entry.rarity || "Unknown";
        const text = entry.text || "Card details are available from the wiki image.";

        return {
          id: `card-${slugify(entry.name)}`,
          kind: "card",
          name: entry.name,
          text,
          tags: inferTags(text, [character, cardType, rarity]),
          wikiUrl: entry.page_url || `https://slaythespire.wiki.gg/wiki/${encodeURIComponent(entry.name.replace(/ /g, "_"))}`,
          character,
          cardType,
          cost: -1,
          rarity,
          upgradedText: entry.upgraded_text || undefined,
          images: {
            normal: entry.normal_path,
            upgraded: entry.upgraded_path || undefined
          }
        };
      })
  );
}

function getCharacterFromImageUrl(url) {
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

function isStatusCard(name) {
  return ["Dazed", "Slimed", "Void", "Wound"].includes(name);
}

function assertCount(label, items, minimum) {
  if (items.length < minimum) {
    throw new Error(`Expected at least ${minimum} ${label}, got ${items.length}.`);
  }
}
