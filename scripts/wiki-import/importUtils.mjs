import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const cacheDir = path.join(repoRoot, ".cache/wiki.gg/slay-the-spire-1");
export const sourceBaseUrl = "https://slaythespire.wiki.gg";

export function slugify(value) {
  return normalizeName(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function normalizeName(value) {
  return String(value).trim().toLowerCase().replace(/\s+/g, " ");
}

export function cleanText(value) {
  return String(value)
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

export function toAbsoluteUrl(value) {
  if (!value) {
    return undefined;
  }

  return new URL(value, sourceBaseUrl).toString();
}

export function inferTags(text, baseTags = []) {
  const normalized = normalizeName(text);
  const tags = new Set(baseTags.map((tag) => normalizeName(tag)));
  const tagPatterns = [
    ["block", /\bblock\b/],
    ["damage", /\bdamage\b|\battack\b/],
    ["draw", /\bdraw\b/],
    ["energy", /\benergy\b/],
    ["healing", /\bheal|hp\b/],
    ["strength", /\bstrength\b/],
    ["dexterity", /\bdexterity\b/],
    ["focus", /\bfocus\b/],
    ["potion", /\bpotion\b/],
    ["artifact", /\bartifact\b/],
    ["card-generation", /\badd\b.*\bcard|random .* card/],
    ["poison", /\bpoison\b/],
    ["weak", /\bweak\b/],
    ["vulnerable", /\bvulnerable\b/],
    ["exhaust", /\bexhaust\b/],
    ["scry", /\bscry\b/],
    ["stance", /\bstance|wrath|calm|divinity\b/]
  ];

  for (const [tag, pattern] of tagPatterns) {
    if (pattern.test(normalized)) {
      tags.add(tag);
    }
  }

  return [...tags].filter(Boolean);
}

export async function readJson(relativePath) {
  return JSON.parse((await fs.readFile(path.join(repoRoot, relativePath), "utf8")).replace(/^\uFEFF/, ""));
}

export async function writeJson(relativePath, value) {
  const target = path.join(repoRoot, relativePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, `${JSON.stringify(value, null, 2)}\n`);
}

export async function readCachedHtml(key) {
  return fs.readFile(path.join(cacheDir, `${key}.html`), "utf8");
}

export function sortByName(items) {
  return [...items].sort((left, right) => left.name.localeCompare(right.name));
}
