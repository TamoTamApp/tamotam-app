jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  multiRemove: jest.fn(),
  multiSet: jest.fn(),
  setItem: jest.fn(),
}));

const {
  CACHE_CHUNK_CHARS,
  isCursorWindowError,
  joinCachePayload,
  splitCachePayload,
} = require("../eventsCache");

describe("eventsCache", () => {
  it("keeps a small payload in one piece", () => {
    expect(splitCachePayload("[]")).toEqual(["[]"]);
  });

  it("splits a payload so each piece fits a CursorWindow row", () => {
    const payload = "x".repeat(CACHE_CHUNK_CHARS + 25);
    const parts = splitCachePayload(payload);

    expect(parts.length).toBe(2);
    expect(parts.every((part) => part.length <= CACHE_CHUNK_CHARS)).toBe(true);
    expect(joinCachePayload(parts)).toBe(payload);
  });

  it("recognizes the Android CursorWindow failure", () => {
    expect(
      isCursorWindowError(
        new Error(
          "Row too big to fit into CursorWindow requiredPos=0, totalRows=1",
        ),
      ),
    ).toBe(true);
    expect(isCursorWindowError(new Error("network down"))).toBe(false);
  });
});
