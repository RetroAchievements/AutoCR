import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { fetchServerPack } from "./connect";

/** @param {object} body */
function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("fetchServerPack", () => {
  afterEach(() => {
    mock.restore();
  });

  it("given RA's warning achievement, automatically removes it from the pack", async () => {
    spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse({
          Success: true,
          GameId: 7,
          Title: "Some Game",
          Sets: [{ Achievements: [{ ID: 101_000_001 }, { ID: 3456 }], Leaderboards: [] }],
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ Success: true, CodeNotes: [] }));

    const pack = await fetchServerPack({ user: "Scott", token: "abc" }, 7);

    const achievements = /** @type {{ ID: number }[]} */ (pack.game.Sets?.[0].Achievements);
    expect(achievements.map((achievement) => achievement.ID)).toEqual([3456]);
  });
});
