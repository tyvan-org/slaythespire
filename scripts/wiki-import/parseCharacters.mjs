import { load } from "cheerio";
import { cleanText, inferTags, slugify, toAbsoluteUrl } from "./importUtils.mjs";

const pageNames = {
  ironclad: "Ironclad",
  silent: "Silent",
  defect: "Defect",
  watcher: "Watcher"
};

export function parseCharacters(pages) {
  return Object.entries(pageNames).map(([key, name]) => parseCharacter(name, pages[key]));
}

function parseCharacter(name, html) {
  const $ = load(html);
  const infobox = $(".druid-infobox");
  const hpText = cleanText(infobox.find(".druid-data-MaxHealth").text());
  const hpMatches = [...hpText.matchAll(/\d+/g)].map((match) => Number(match[0]));
  const startingRelicText = textAfterHeading($, "Starting Relic");
  const startingDeckText = listAfterHeading($, "Starting Deck");
  const uniqueRelics = tableValuesAfterHeading($, "Unique Relics");
  const uniquePotions = tableValuesAfterHeading($, "Unique Potions");

  return {
    id: `character-${slugify(name)}`,
    kind: "character",
    name,
    text: cleanText(infobox.find(".druid-data-Desc").text()) || cleanText($(".mw-parser-output > p").first().text()),
    tags: inferTags(`${name} ${uniqueRelics.join(" ")} ${uniquePotions.join(" ")}`, [name]),
    wikiUrl: `https://slaythespire.wiki.gg/wiki/${name}`,
    image: toAbsoluteUrl(infobox.find(".druid-main-images img").first().attr("src")),
    maxHp: hpMatches[0],
    ascensionMaxHp: hpMatches[1],
    startingRelic: cleanText(startingRelicText.split("-")[0]),
    bossRelicUpgrade: cleanText(startingRelicText.match(/replaced by ([^.]+)/i)?.[1] || ""),
    startingDeck: parseStartingDeck(startingDeckText),
    uniqueRelics,
    uniquePotions
  };
}

function textAfterHeading($, headingText) {
  const heading = findHeading($, headingText);
  return cleanText(heading.nextAll("p").first().text());
}

function listAfterHeading($, headingText) {
  const heading = findHeading($, headingText);
  return cleanText(heading.nextAll("ul").first().text());
}

function tableValuesAfterHeading($, headingText) {
  const heading = findHeading($, headingText);
  return heading
    .nextAll("table")
    .first()
    .find("tr")
    .slice(1)
    .map((_, row) =>
      $(row)
        .find("td")
        .eq(1)
        .find("a")
        .map((__, link) => cleanText($(link).text()))
        .get()
    )
    .get()
    .flat()
    .filter(Boolean);
}

function findHeading($, headingText) {
  return $("h2, h3")
    .filter((_, element) => cleanText($(element).text()).replace(/\[edit\]$/, "") === headingText)
    .first();
}

function parseStartingDeck(text) {
  return [...text.matchAll(/([A-Za-z][A-Za-z '\-.()]+)\s*x(\d+)/g)].map((match) => ({
    name: cleanText(match[1]),
    count: Number(match[2])
  }));
}
