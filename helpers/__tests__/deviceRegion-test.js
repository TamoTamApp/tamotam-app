const {
  FALLBACK_REGION,
  canReadCurrentPosition,
  readPositionWithTimeout,
  regionFromCoordinates,
} = require("../deviceRegion");

describe("deviceRegion", () => {
  it("keeps a non-zero camera span so the map can mount before GPS returns", () => {
    expect(FALLBACK_REGION.latitudeDelta).toBeGreaterThan(0);
    expect(FALLBACK_REGION.longitudeDelta).toBeGreaterThan(0);
    expect(regionFromCoordinates(1, 2)).toEqual({
      latitude: 1,
      longitude: 2,
      latitudeDelta: FALLBACK_REGION.latitudeDelta,
      longitudeDelta: FALLBACK_REGION.longitudeDelta,
    });
  });

  it("does not call expo-location's current-position API on Android", () => {
    expect(canReadCurrentPosition("android")).toBe(false);
    expect(canReadCurrentPosition("ios")).toBe(true);
    expect(canReadCurrentPosition("web")).toBe(false);
  });

  it("gives up when a position read does not settle", async () => {
    const reading = readPositionWithTimeout(
      () => new Promise(() => undefined),
      20,
    );

    await expect(reading).resolves.toBeNull();
  });

  it("returns finite coordinates from a settled read", async () => {
    await expect(
      readPositionWithTimeout(
        async () => ({ coords: { latitude: 52.3, longitude: 4.9 } }),
        50,
      ),
    ).resolves.toEqual({ latitude: 52.3, longitude: 4.9 });
  });
});
