import { load } from "cheerio";
import { cleanText, inferTags, slugify, sortByName, toAbsoluteUrl } from "./importUtils.mjs";

export function parseRelics(html) {
  const $ = load(html);

  return sortByName(
    $(".relic-box")
      .map((_, element) => {
        const box = $(element);
        const name = cleanText(box.find(".relic-title").text());
        const rarity = cleanText(box.attr("data-rarity") || box.find(".relic-meta").text().split("-")[0]);
        const character = cleanText(box.attr("data-character") || "Any");
        const description = cleanText(box.find(".relic-desc .relic-desc").first().text());
        const flavorText = cleanText(box.find(".relic-flavor").text());
        const href = box.find(".relic-title a").attr("href");
        const image = toAbsoluteUrl(box.find("img").first().attr("src"));

        return {
          id: `relic-${slugify(name)}`,
          kind: "relic",
          name,
          text: description,
          flavorText,
          tags: inferTags(`${description} ${flavorText}`, [rarity, character]),
          wikiUrl: toAbsoluteUrl(href),
          image,
          rarity,
          character
        };
      })
      .get()
      .filter((item) => item.name && item.text)
  );
}
