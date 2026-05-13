import { load } from "cheerio";
import { cleanText, inferTags, slugify, sortByName, toAbsoluteUrl } from "./importUtils.mjs";

export function parsePotions(html) {
  const $ = load(html);

  return sortByName(
    $(".potion-box")
      .map((_, element) => {
        const box = $(element);
        const name = cleanText(box.find(".potion-title").text());
        const rarity = cleanText(box.attr("data-rarity") || box.find(".potion-meta").text().split("-")[0]);
        const character = cleanText(box.attr("data-character") || "Any");
        const description = cleanText(box.find(".potion-desc .potion-desc").first().text());
        const image = toAbsoluteUrl(box.find("img").first().attr("src"));

        return {
          id: `potion-${slugify(name)}`,
          kind: "potion",
          name,
          text: description,
          upgradedText: description.includes("(") ? cleanText(description.replace(/\(([^)]*)\)/g, "$1")) : undefined,
          tags: inferTags(description, [rarity, character]),
          wikiUrl: `https://slaythespire.wiki.gg/wiki/${encodeURIComponent(name.replace(/ /g, "_"))}`,
          image,
          rarity,
          character
        };
      })
      .get()
      .filter((item) => item.name && item.text)
  );
}
