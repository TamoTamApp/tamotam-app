
import { analytics, crashlytics } from "../helpers/firebase";
import { Alert } from "react-native";
import { Event } from "../interfaces/event";
import { isCursorWindowError, readEventsCache } from "./eventsCache";

export const readItemFromStorage: () => Promise<Event[] | null> = async () => {
  let eventsParsed: Event[] | null = null;

  try {
    eventsParsed = await readEventsCache();

    analytics().logEvent("custom_log", {
      description: "--- Analytics: common -> readItemFromStorage -> try, events count: " + (eventsParsed ? eventsParsed.length : 0),
    });
  } catch (error: unknown) {
    if (error instanceof Error && !isCursorWindowError(error)) {
      Alert.alert(
        "Error ❌",
        "Problem with reading events from a local device.",
        [{ text: "Okay" }]
      );

      analytics().logEvent("custom_log", {
        description: "--- Analytics: common -> readItemFromStorage -> catch, error: " + error,
      });
      crashlytics().recordError(error);
    }
  } finally {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: common -> readItemFromStorage -> finally",
    });
  }

  return eventsParsed ? eventsParsed : [];
};

export default readItemFromStorage;
