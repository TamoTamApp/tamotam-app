/**
 * SET_EVENTS used to append every payload. Each source also re-sent the
 * cache, so the same events were stored once per source and the iOS map
 * crashed once that list got large. Later payloads only add ids that are
 * not already shown, which lets the first source paint immediately.
 */
export function appendUniqueEvents(existing: any[], incoming: unknown): any[] {
  if (!Array.isArray(existing)) {
    existing = [];
  }
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return existing;
  }

  const seen = new Set(existing.map((event: { id?: string | number }) => event?.id));
  const next = existing.slice();
  let added = false;

  for (const event of incoming) {
    if (event == null || typeof event !== "object") {
      continue;
    }
    const id = (event as { id?: string | number }).id;
    if (id == null || seen.has(id)) {
      continue;
    }
    seen.add(id);
    next.push(event);
    added = true;
  }

  return added ? next : existing;
}
