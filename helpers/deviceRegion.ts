import { Region } from "../interfaces/region";

/**
 * Camera used until a device fix arrives. The span has to be non-zero:
 * MapScreen used to start at 0,0 with both deltas at 0, and that region is
 * what Google Maps receives if the map mounts before GPS returns.
 */
export const FALLBACK_REGION: Region = {
  latitude: 52.3676,
  longitude: 4.9041,
  latitudeDelta: 10,
  longitudeDelta: 10,
};

export const LOCATION_READ_TIMEOUT_MS = 8000;

export function regionFromCoordinates(latitude: number, longitude: number): Region {
  return {
    latitude,
    longitude,
    latitudeDelta: FALLBACK_REGION.latitudeDelta,
    longitudeDelta: FALLBACK_REGION.longitudeDelta,
  };
}

/**
 * expo-location 15.1.1 is built against play-services-location 16.0.0, where
 * FusedLocationProviderClient is a class. react-native-maps 1.11.3 depends on
 * play-services-location 21.0.1, where that type is an interface. Gradle keeps
 * 21.0.1, so Location.getCurrentPositionAsync crashes on Android with
 * IncompatibleClassChangeError. iOS does not use that class.
 */
export function canReadCurrentPosition(platform: string): boolean {
  return platform === "ios";
}

type PositionReading = {
  coords: {
    latitude: number;
    longitude: number;
  };
};

export async function readPositionWithTimeout(
  read: () => Promise<PositionReading>,
  timeoutMs: number = LOCATION_READ_TIMEOUT_MS,
): Promise<{ latitude: number; longitude: number } | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    const result = await Promise.race([
      read(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);

    if (!result) {
      return null;
    }

    const { latitude, longitude } = result.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return null;
    }

    return { latitude, longitude };
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
