import { config } from "./config.js";

export type ClonePetOption = { petName: string; petId: string };

function text(value: string) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export async function listClonePets(): Promise<ClonePetOption[]> {
  const response = await fetch(config.cloneUrl, { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`Clone returned HTTP ${response.status}.`);
  const html = await response.text();
  const pets = new Map<string, ClonePetOption>();
  for (const row of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const links = Array.from((row[1] ?? "").matchAll(/<a\b[^>]*href=["'][^"']*\/animals\/\d+[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi));
    if (links.length < 2) continue;
    const petId = text(links[0]?.[1] ?? "");
    const petName = text(links[1]?.[1] ?? "");
    if (petId && petName) pets.set(`${petId}:${petName}`, { petId, petName });
  }
  return Array.from(pets.values()).sort((a, b) => a.petName.localeCompare(b.petName));
}
