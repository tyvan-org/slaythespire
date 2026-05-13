import fs from "node:fs/promises";
import path from "node:path";
import { cacheDir } from "./importUtils.mjs";

export const sourcePages = {
  relicsList: "https://slaythespire.wiki.gg/wiki/Relics_List",
  relics: "https://slaythespire.wiki.gg/wiki/Relics",
  potionsList: "https://slaythespire.wiki.gg/wiki/Potions_List",
  potions: "https://slaythespire.wiki.gg/wiki/Potions",
  ironclad: "https://slaythespire.wiki.gg/wiki/Ironclad",
  silent: "https://slaythespire.wiki.gg/wiki/Silent",
  defect: "https://slaythespire.wiki.gg/wiki/Defect",
  watcher: "https://slaythespire.wiki.gg/wiki/Watcher"
};

export async function fetchWikiPages({ refresh = false } = {}) {
  await fs.mkdir(cacheDir, { recursive: true });

  for (const [key, url] of Object.entries(sourcePages)) {
    const target = path.join(cacheDir, `${key}.html`);
    const cached = await fileExists(target);

    if (cached && !refresh) {
      continue;
    }

    const response = await fetch(url, {
      headers: {
        "user-agent": "Mozilla/5.0 Codex Wiki Import (local development)"
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }

    await fs.writeFile(target, await response.text());
  }
}

async function fileExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}`) {
  await fetchWikiPages({ refresh: process.argv.includes("--refresh") });
}
