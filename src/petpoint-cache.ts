import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { config } from "./config.js";
import { readPetRecord } from "./computer-use.js";
import type { PetRecord, PetRecordSource } from "./types.js";

type CacheEntry = {
  key: string;
  petId?: string;
  petName: string;
  record: PetRecord;
  fetchedAt: string;
  lastAccessedAt: string;
};

export type PetRecordResult = {
  record: PetRecord;
  source: PetRecordSource;
};

const cachePath = join(process.cwd(), ".petconnect", "petpoint-cache.json");
const temporaryCachePath = `${cachePath}.next`;
const entries = new Map<string, CacheEntry>();
const pendingReads = new Map<string, Promise<CacheEntry>>();

function keyFor(petName: string, petId?: string) {
  return (petId?.trim() || petName.trim()).toLocaleLowerCase();
}

function loadCache() {
  if (!existsSync(cachePath)) return;
  try {
    const parsed = JSON.parse(readFileSync(cachePath, "utf8")) as CacheEntry[];
    for (const entry of parsed) {
      if (entry?.key && entry.petName && entry.record && entry.fetchedAt) entries.set(entry.key, entry);
    }
  } catch {
    console.warn("[petpoint-cache] Ignoring an unreadable cache file.");
  }
}

function persist() {
  mkdirSync(dirname(cachePath), { recursive: true });
  writeFileSync(temporaryCachePath, JSON.stringify(Array.from(entries.values()), null, 2));
  renameSync(temporaryCachePath, cachePath);
}

function sourceFor(entry: CacheEntry, mode: PetRecordSource["mode"], warning?: string): PetRecordSource {
  const fetchedMs = new Date(entry.fetchedAt).getTime();
  return {
    system: "PetPoint",
    demo: config.petPointDemoMode,
    mode,
    fetchedAt: entry.fetchedAt,
    freshUntil: new Date(fetchedMs + config.petPointCacheTtlMs).toISOString(),
    ageMs: Math.max(0, Date.now() - fetchedMs),
    nextRefreshAt: new Date(fetchedMs + config.petPointRefreshIntervalMs).toISOString(),
    warning,
  };
}

async function performRead(petName: string, petId: string | undefined, questionContext: string) {
  const key = keyFor(petName, petId);
  const existing = pendingReads.get(key);
  if (existing) return existing;

  const read = (async () => {
    const record = await readPetRecord(petName, petId, questionContext);
    const now = new Date().toISOString();
    const entry: CacheEntry = { key, petId, petName, record, fetchedAt: now, lastAccessedAt: now };
    entries.set(key, entry);
    persist();
    return entry;
  })();
  pendingReads.set(key, read);
  try {
    return await read;
  } finally {
    pendingReads.delete(key);
  }
}

export async function getPetPointRecord(
  petName: string,
  petId: string | undefined,
  questionContext: string,
  forceRefresh = false,
): Promise<PetRecordResult> {
  const key = keyFor(petName, petId);
  const cached = entries.get(key);
  const ageMs = cached ? Date.now() - new Date(cached.fetchedAt).getTime() : Number.POSITIVE_INFINITY;

  if (cached && !forceRefresh && ageMs <= config.petPointCacheTtlMs) {
    cached.lastAccessedAt = new Date().toISOString();
    persist();
    return { record: cached.record, source: sourceFor(cached, "cache") };
  }

  try {
    const refreshed = await performRead(petName, petId, questionContext);
    return { record: refreshed.record, source: sourceFor(refreshed, "live") };
  } catch (error) {
    if (cached && ageMs <= config.petPointMaxStaleMs) {
      cached.lastAccessedAt = new Date().toISOString();
      persist();
      return {
        record: cached.record,
        source: sourceFor(
          cached,
          "stale_cache",
          `PetPoint could not be checked right now. This answer uses the record from ${cached.fetchedAt}. Confirm time-sensitive instructions with shelter staff.`,
        ),
      };
    }
    throw error;
  }
}

export function getPetPointCacheStatus(petName: string, petId?: string) {
  const entry = entries.get(keyFor(petName, petId));
  if (!entry) return null;
  const ageMs = Date.now() - new Date(entry.fetchedAt).getTime();
  if (ageMs <= config.petPointCacheTtlMs) return sourceFor(entry, "cache");
  if (ageMs <= config.petPointMaxStaleMs) {
    return sourceFor(entry, "stale_cache", "This cached record needs a new PetPoint check before routine care guidance is given.");
  }
  return null;
}

async function refreshRecentlyUsedRecords() {
  const now = Date.now();
  const candidates = Array.from(entries.values()).filter((entry) => {
    const activeAge = now - new Date(entry.lastAccessedAt).getTime();
    const recordAge = now - new Date(entry.fetchedAt).getTime();
    return activeAge <= config.petPointActiveWindowMs && recordAge >= config.petPointRefreshIntervalMs;
  });

  for (const entry of candidates) {
    await performRead(entry.petName, entry.petId, "Scheduled freshness check for an active foster-care conversation")
      .catch((error) => console.warn(`[petpoint-cache] Scheduled refresh failed for ${entry.petName}: ${error instanceof Error ? error.message : String(error)}`));
  }
}

export function startPetPointRefreshScheduler() {
  const tickMs = Math.max(30_000, Math.min(60_000, config.petPointRefreshIntervalMs));
  const timer = setInterval(() => void refreshRecentlyUsedRecords(), tickMs);
  timer.unref();
  return () => clearInterval(timer);
}

loadCache();
