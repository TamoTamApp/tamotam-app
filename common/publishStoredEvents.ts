import { readEventsCacheOnce } from "./eventsCache";
import { Event } from "../interfaces/event";

/**
 * Publish the cache when the read finishes, without making the network
 * request wait for it. Returns a copy the caller can append new events to.
 */
export function publishStoredEvents(dispatch: (action: any) => void): Promise<Event[]> {
  return readEventsCacheOnce().then((stored: Event[] | null) => {
    const events: Event[] = Array.isArray(stored) ? stored : [];
    if (events.length > 0) {
      dispatch({
        type: "SET_EVENTS",
        events,
      });
    }
    return events.slice();
  }).catch(() => []);
}
