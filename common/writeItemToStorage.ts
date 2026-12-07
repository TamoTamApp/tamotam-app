
import { analytics, crashlytics } from "../helpers/firebase";
import { Alert } from "react-native";
import { Event } from "../interfaces/event";
import { writeEventsCache } from "./eventsCache";

export const writeItemToStorage: (eventsToAsyncStorage: Event[]) => Promise<void> = async (eventsToAsyncStorage: Event[]) => {
  if (!Array.isArray(eventsToAsyncStorage)) {
    return;
  }

  try {
    await writeEventsCache(eventsToAsyncStorage);

    analytics().logEvent("custom_log", {
      description: "--- Analytics: common -> writeItemToStorage -> try, events count: " + eventsToAsyncStorage.length,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      Alert.alert(
        "Error ❌",
        "Problem with saving events on a local device to avoid a big load during next application launch.",
        [{ text: "Okay" }]
      );

      analytics().logEvent("custom_log", {
        description: "--- Analytics: common -> writeItemToStorage -> catch, error: " + error,
      });
      crashlytics().recordError(error);
    }
  } finally {
    analytics().logEvent("custom_log", {
      description: "--- Analytics: common -> writeItemToStorage -> finally",
    });
  }
};

export default writeItemToStorage;
