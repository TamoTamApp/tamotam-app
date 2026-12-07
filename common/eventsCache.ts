import AsyncStorage from "@react-native-async-storage/async-storage";
import { Event } from "../interfaces/event";

/**
 * Android's SQLite CursorWindow refuses a single row larger than about 2MB
 * with "Row too big to fit into CursorWindow". AsyncStorage stores each
 * value as one row, so the events cache is split under that limit.
 */
export const CACHE_CHUNK_CHARS = 200_000;
const SINGLE_KEY = "EVENTS_ASYNC_STORAGE";
const CHUNK_COUNT_KEY = "EVENTS_ASYNC_STORAGE_CHUNK_COUNT";

function chunkKey(index: number): string {
  return `EVENTS_ASYNC_STORAGE_CHUNK_${index}`;
}

export function isCursorWindowError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /CursorWindow|Row too big/i.test(error.message)
  );
}

export function splitCachePayload(payload: string, chunkChars: number = CACHE_CHUNK_CHARS): string[] {
  if (chunkChars < 1) {
    throw new Error("chunk size must be positive");
  }
  if (payload.length <= chunkChars) {
    return [payload];
  }
  const parts: string[] = [];
  for (let index = 0; index < payload.length; index += chunkChars) {
    parts.push(payload.slice(index, index + chunkChars));
  }
  return parts;
}

export function joinCachePayload(parts: string[]): string {
  return parts.join("");
}

async function clearStoredEvents(): Promise<void> {
  const keys: string[] = [SINGLE_KEY, CHUNK_COUNT_KEY];
  const countRaw: string | null = await AsyncStorage.getItem(CHUNK_COUNT_KEY);
  const count: number = Number(countRaw);
  if (Number.isInteger(count) && count > 0) {
    for (let index = 0; index < count; index += 1) {
      keys.push(chunkKey(index));
    }
  }
  await AsyncStorage.multiRemove(keys);
}

let inflightRead: Promise<Event[] | null> | null = null;

/**
 * The map used to read the whole cache once per source. Those parses blocked
 * the first pins. Callers that start together share one read.
 */
export function readEventsCacheOnce(): Promise<Event[] | null> {
  if (!inflightRead) {
    inflightRead = readEventsCache()
      .catch(() => null)
      .finally(() => {
        inflightRead = null;
      });
  }
  return inflightRead;
}

export async function readEventsCache(): Promise<Event[] | null> {
  try {
    const countRaw: string | null = await AsyncStorage.getItem(CHUNK_COUNT_KEY);
    const count: number = Number(countRaw);
    if (Number.isInteger(count) && count > 0) {
      const parts: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const part: string | null = await AsyncStorage.getItem(chunkKey(index));
        if (part == null) {
          return null;
        }
        parts.push(part);
      }
      const parsed: unknown = JSON.parse(joinCachePayload(parts));
      return Array.isArray(parsed) ? parsed as Event[] : null;
    }

    const single: string | null = await AsyncStorage.getItem(SINGLE_KEY);
    if (single == null) {
      return null;
    }
    const parsed: unknown = JSON.parse(single);
    return Array.isArray(parsed) ? parsed as Event[] : null;
  } catch (error: unknown) {
    if (isCursorWindowError(error)) {
      await clearStoredEvents().catch(() => undefined);
      return null;
    }
    throw error;
  }
}

export async function writeEventsCache(events: Event[]): Promise<void> {
  const payload: string = JSON.stringify(events);
  const parts: string[] = splitCachePayload(payload);
  await clearStoredEvents();

  if (parts.length === 1) {
    await AsyncStorage.setItem(SINGLE_KEY, parts[0]);
    return;
  }

  const pairs: [string, string][] = [
    [CHUNK_COUNT_KEY, String(parts.length)],
  ];
  parts.forEach((part: string, index: number) => {
    pairs.push([chunkKey(index), part]);
  });
  await AsyncStorage.multiSet(pairs);
}
