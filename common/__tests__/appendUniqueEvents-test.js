const { appendUniqueEvents } = require("../appendUniqueEvents");

describe("appendUniqueEvents", () => {
  const first = { id: "a", title: "First" };
  const second = { id: "b", title: "Second" };

  it("keeps the first events when a later source sends them again", () => {
    const existing = [first];
    const next = appendUniqueEvents(existing, [first, second]);

    expect(next).toEqual([first, second]);
    expect(appendUniqueEvents(next, [first, second])).toBe(next);
  });

  it("does not grow the list when the payload is empty or not a list", () => {
    const existing = [first];

    expect(appendUniqueEvents(existing, [])).toBe(existing);
    expect(appendUniqueEvents(existing, null)).toBe(existing);
    expect(appendUniqueEvents(existing, [{ title: "no id" }])).toBe(existing);
  });
});