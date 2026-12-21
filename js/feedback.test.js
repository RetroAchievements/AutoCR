import { beforeEach, describe, expect, it, test } from "bun:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

import { Achievement, CodeNote } from "./achievements";
/** @import { Leaderboard } from "./achievements" */
import { CodeNoteFeedback } from "./checks/code-notes";
import { LogicFeedback } from "./checks/logic";
import { LogicNoteFeedback } from "./checks/logic-notes";
import { RichPresenceFeedback } from "./checks/rich-presence";
import { SetFeedback } from "./checks/set";
import { WritingFeedback } from "./checks/writing";
import { Feedback, assess_achievement, assess_game, assess_leaderboard } from "./feedback";
import { Game } from "./game";
import { ConditionFormatter, Logic } from "./logic";
/** @import { FeedbackRule } from "./checks/issue" */
/** @import { Requirement } from "./logic" */
/** @import { Assessment } from "./feedback" */

const FIXTURE_ROOT = new URL("../test/fixtures/", import.meta.url);
const notesFixtureText = readFileSync(new URL("228-Notes.json", FIXTURE_ROOT), "utf8");
const userFixtureText = readFileSync(new URL("228-User.txt", FIXTURE_ROOT), "utf8");

/** @type {Map<FeedbackRule, string>} */
const NAME_BY_FEEDBACK_TYPE = new Map(Object.entries(Feedback).map(([name, type]) => [type, name]));
const DELTA_FEEDBACK_TYPES = new Set(["MISSING_DELTA", "IMPROPER_DELTA"]);

/** @param {Assessment} assessment */
function collectFeedbackNames(assessment) {
  return (
    assessment.issues
      .flat()
      // Feedback lists every issue type.
      .map((issue) => /** @type {string} */ (NAME_BY_FEEDBACK_TYPE.get(issue.type)))
      .sort()
  );
}

/** @param {Assessment} assessment */
function collectDeltaFeedbackNames(assessment) {
  return collectFeedbackNames(assessment).filter((name) => DELTA_FEEDBACK_TYPES.has(name));
}

/** @param {string[]} names */
function describeExpectation(names) {
  return names.length ? `flags ${names.join(", ")}` : "flags nothing";
}

/** @type {Game} */
let game;

// Load the code notes before the user file, because the user file can replace notes.
function loadFixtureSet() {
  game.addCodeNotes(JSON.parse(notesFixtureText));
  game.addUserFile(userFixtureText);
}

/** @param {number} id */
function findFixtureAchievement(id) {
  return /** @type {Achievement} */ (
    game.set.getAchievements().find((achievement) => achievement.id === id)
  );
}

/** @param {number} id */
function findFixtureLeaderboard(id) {
  return /** @type {Leaderboard} */ (
    game.set.getLeaderboards().find((leaderboard) => leaderboard.id === id)
  );
}

/** @param {{ logic: string, name?: string, summary?: string }} options */
function makeAchievement({
  logic,
  name = "Find the Hidden Coin",
  summary = "Find the hidden coin in the first level",
}) {
  return Object.assign(new Achievement(), {
    desc: summary,
    logic: Logic.fromString(logic),
    title: name,
  });
}

/** @param {string} name */
function titleCaseIssues(name) {
  const report = assess_achievement(
    makeAchievement({ logic: "0xH001234=1_d0xH001234=0", name }),
    game,
  );
  return report.issues.flat().filter((issue) => issue.type === Feedback.TITLE_CASE);
}

beforeEach(() => {
  game = new Game();
});

describe("Feedback", () => {
  it("merges all check modules without key collisions", () => {
    const tables = [
      WritingFeedback,
      SetFeedback,
      CodeNoteFeedback,
      RichPresenceFeedback,
      LogicFeedback,
      LogicNoteFeedback,
    ];
    const keyCount = tables.reduce((sum, table) => sum + Object.keys(table).length, 0);

    expect(Object.keys(Feedback)).toHaveLength(keyCount);
  });
});

describe("Util: assess_achievement", () => {
  describe("given the 228 fixture set", () => {
    beforeEach(() => {
      loadFixtureSet();
    });

    // Every fixture title states the problem that its achievement should trip.
    // 111000009, 111000016, 111000027, and 111000040 are missing from the table:
    // AutoCR has no check for the problems those titles name yet.
    const fixtureCases = [
      { expected: ["MISSING_DELTA", "NO_EMOJI"], id: 111_000_002, title: "Emoji in Title" },
      { expected: ["MISSING_DELTA", "NO_EMOJI"], id: 111_000_003, title: "Emoji in Description" },
      { expected: ["FOREIGN_CHARS", "MISSING_DELTA"], id: 111_000_004, title: "タイトルの外国語" },
      {
        expected: ["FOREIGN_CHARS", "MISSING_DELTA"],
        id: 111_000_005,
        title: "Foreign Language in Description",
      },
      {
        expected: ["MISSING_DELTA", "SPECIAL_CHARS", "TITLE_CASE"],
        id: 111_000_006,
        title: "Uni©ode  in Ti±le",
      },
      {
        expected: ["MISSING_DELTA", "SPECIAL_CHARS"],
        id: 111_000_007,
        title: "Unicode in the Description",
      },
      {
        expected: ["MISSING_DELTA", "SPECIAL_CHARS", "SPECIAL_CHARS"],
        id: 111_000_008,
        title: "Smart Quotes in the Title and Description",
      },
      { expected: ["MISSING_NOTE", "MISSING_NOTE"], id: 111_000_010, title: "Missing Code Note" },
      { expected: ["BAD_CHAIN"], id: 111_000_011, title: "Bad Chain" },
      { expected: ["ONE_CONDITION"], id: 111_000_012, title: "One-Condition: Simple" },
      { expected: ["ONE_CONDITION"], id: 111_000_013, title: "One-Condition: Complex" },
      { expected: ["BAD_PRIOR"], id: 111_000_014, title: "Bad Prior #1" },
      { expected: ["BAD_PRIOR"], id: 111_000_015, title: "Bad Prior #2" },
      { expected: ["STALE_ADDADDRESS"], id: 111_000_017, title: "Stale AddAddress" },
      { expected: ["PAUSELOCK_NO_RESET"], id: 111_000_018, title: "PauseLock Without Reset" },
      { expected: [], id: 111_000_019, title: "[PASS] PauseLock Fixed #1 (RNI)" },
      { expected: [], id: 111_000_020, title: "[PASS] PauseLock Fixed #2 (ResetIf in Alt)" },
      { expected: ["HIT_NO_RESET"], id: 111_000_021, title: "Hits Without a Reset" },
      {
        expected: ["USELESS_ANDNEXT", "USELESS_ANDNEXT"],
        id: 111_000_022,
        title: "Useless AndNext",
      },
      { expected: ["UUO_RESET"], id: 111_000_023, title: "Useless Use of Reset" },
      { expected: [], id: 111_000_024, title: "[PASS] Valid Use of Reset #1 (Same Group)" },
      { expected: [], id: 111_000_025, title: "[PASS] Valid Use of Reset #2 (Reset in Core)" },
      { expected: [], id: 111_000_026, title: "[PASS] Valid Use of Reset #3 (Reset in Alt)" },
      { expected: ["UUO_RNI"], id: 111_000_028, title: "Useless Use of ResetNextIf #1" },
      {
        expected: ["HIT_NO_RESET", "UUO_RNI"],
        id: 111_000_029,
        title: "Useless Use of ResetNextIf #2",
      },
      {
        expected: ["USELESS_ANDNEXT", "UUO_RNI"],
        id: 111_000_030,
        title: "Useless Use of ResetNextIf #3",
      },
      { expected: [], id: 111_000_031, title: "[PASS] Valid Use of ResetNextIf #1 (Hitcounts)" },
      {
        expected: ["USELESS_ANDNEXT"],
        id: 111_000_032,
        title: "[PASS] Valid Use of ResetNextIf #2 (Pause Until)",
      },
      { expected: ["UUO_PAUSE"], id: 111_000_034, title: "Useless Use of Pause #1" },
      { expected: [], id: 111_000_035, title: "[PASS] Valid Use of Pause #1 (Hitcounts)" },
      {
        expected: ["PAUSING_MEASURED"],
        id: 111_000_036,
        title: "[PASS] Valid Use of Pause #2 (Pausing Measured)",
      },
      { expected: ["RESET_HITCOUNT_1"], id: 111_000_037, title: "ResetIf with Hitcount=1" },
      {
        expected: [
          "MISSING_DELTA",
          "TYPE_MISMATCH",
          "TYPE_MISMATCH",
          "TYPE_MISMATCH",
          "TYPE_MISMATCH",
        ],
        id: 111_000_038,
        title: "Type Mismatch",
      },
    ];

    for (const { expected, id, title } of fixtureCases) {
      it(`given fixture achievement ${id} (${title}), ${describeExpectation(expected)}`, () => {
        const target = findFixtureAchievement(id);

        const report = assess_achievement(target, game);

        expect(collectFeedbackNames(report)).toEqual(expected);
      });
    }

    for (const { id, title } of fixtureCases.filter((entry) => entry.title.startsWith("[PASS]"))) {
      it(`given fixture achievement ${id} (${title}), passes the assessment`, () => {
        const target = findFixtureAchievement(id);

        const report = assess_achievement(target, game);

        expect(report.pass()).toBe(true);
      });
    }
  });

  describe("given logic that compares a value to its Prior", () => {
    it.each(
      /** @type {[string, "BAD_PRIOR"[], string][]} */ ([
        ["10 != Prior", ["BAD_PRIOR"], "0xH001234=10_10!=p0xH001234"],
        ["10 = Prior", [], "0xH001234=10_10=p0xH001234"],
      ]),
    )("given Mem = 10 and %s, flags %j", (_label, expected, logic) => {
      const report = assess_achievement(makeAchievement({ logic }), game);

      expect(collectFeedbackNames(report).filter((name) => name === "BAD_PRIOR")).toEqual(expected);
    });
  });

  describe("given logic that uses Delta", () => {
    it("given logic with no Delta at all, flags MISSING_DELTA", () => {
      const target = makeAchievement({ logic: "0xH001234=1_0xH005678=2" });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["MISSING_DELTA"]);
    });

    it("given a Delta matched by a Mem on the same address, flags no Delta feedback", () => {
      const target = makeAchievement({ logic: "0xH001234=1_d0xH001234=0" });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual([]);
    });

    it("given a core-only group holding an unmatched Delta, flags IMPROPER_DELTA", () => {
      const target = makeAchievement({ logic: "d0xH001234=0_0xH005678=1" });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["IMPROPER_DELTA"]);
    });

    it("given a Delta that lives only inside a ResetIf, flags IMPROPER_DELTA", () => {
      const target = makeAchievement({ logic: "0xH001234=1_R:d0xH001234=0" });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["IMPROPER_DELTA"]);
    });

    it("given a Delta that lives only inside a PauseIf, flags IMPROPER_DELTA", () => {
      const target = makeAchievement({ logic: "0xH001234=1_P:d0xH001234=0" });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["IMPROPER_DELTA"]);
    });

    it("given a matched Delta present in every alt group, flags no Delta feedback", () => {
      const target = makeAchievement({
        logic: "0xH005678=1S0xH001234=1_d0xH001234=0S0xH001234=2_d0xH001234=1",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual([]);
    });

    it("given a matched Delta present in only some alt groups, flags IMPROPER_DELTA", () => {
      const target = makeAchievement({
        logic: "0xH005678=1S0xH001234=1_d0xH001234=0S0xH001234=2",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["IMPROPER_DELTA"]);
    });

    it("given a core Delta matched by a Mem in every alt group, flags no Delta feedback", () => {
      const target = makeAchievement({
        logic: "d0xH001234=0_0xH005678=1S0xH001234=1S0xH001234=2",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual([]);
    });

    it("given a core Delta left unmatched by one alt group, flags IMPROPER_DELTA", () => {
      const target = makeAchievement({
        logic: "d0xH001234=0_0xH005678=1S0xH001234=1S0xH009999=2",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["IMPROPER_DELTA"]);
    });

    it("given an alt group that can never be true, does not need its own Delta", () => {
      const target = makeAchievement({
        logic: "0xH005678=1S0xH001234=1_d0xH001234=0S0=1",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual([]);
    });

    it("given a Delta and Mem reached through the same AddAddress pointer, flags no Delta feedback", () => {
      const target = makeAchievement({
        logic: "I:0xX001000_0xH000010=1_I:0xX001000_d0xH000010=0",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual([]);
    });

    it("given an alt group whose Delta and Mem use different AddAddress pointers, flags IMPROPER_DELTA", () => {
      const target = makeAchievement({
        logic:
          "0xH005678=1SI:0xX001000_0xH000010=1_I:0xX002000_d0xH000010=0S0xH001234=2_d0xH001234=1",
      });

      const report = assess_achievement(target, game);

      expect(collectDeltaFeedbackNames(report)).toEqual(["IMPROPER_DELTA"]);
    });
  });
});

describe("Util: array note coverage", () => {
  it.each([
    [8, false],
    [56, false],
    [64, true],
    [12, true],
  ])("checks array offset %d against its record fields and bounds", (offset, missing) => {
    game.notes.add(
      new CodeNote(
        0x1000,
        "[32-bit pointer] Root\n+0x00: [4x16 bytes] Records\n+|0x08: [8-bit] State",
      ),
    );
    const address = offset.toString(16).padStart(6, "0");
    const target = makeAchievement({
      logic: `I:0xX001000_0xH${address}=1_I:0xX001000_d0xH${address}=0`,
    });
    const issues = collectFeedbackNames(assess_achievement(target, game));
    expect(issues.filter((name) => name === "MISSING_NOTE")).toHaveLength(missing ? 2 : 0);
  });
});

describe("Util: direct array note coverage", () => {
  it.each([
    [8, false],
    [56, false],
    [64, true],
    [12, false],
  ])("checks direct offset %d against the containing array", (offset, missing) => {
    game.notes.add(new CodeNote(0x1000, "[4x16 bytes] Records\n|0x08: [8-bit] State"));
    const address = (0x1000 + offset).toString(16).padStart(6, "0");
    const target = makeAchievement({ logic: `0xH${address}=1_d0xH${address}=0` });
    const issues = collectFeedbackNames(assess_achievement(target, game));
    expect(issues.filter((name) => name === "MISSING_NOTE")).toHaveLength(missing ? 2 : 0);
  });

  it("keeps every in-bounds OAM byte in the 228 fixture documented", () => {
    loadFixtureSet();
    expect(game.notes.get_text(0x204)).toBe(/** @type {CodeNote} */ (game.notes.get(0x200)).note);
    for (let address = 0x204; address <= 0x2ff; address++) {
      expect(game.notes.get_text(address)).toBeTruthy();
    }
    const target = makeAchievement({ logic: "0xH000204=1_d0xH0002ff=0" });
    const issues = collectFeedbackNames(assess_achievement(target, game));
    expect(issues).not.toContain("MISSING_NOTE");
  });
});

describe("Util: inferred pointer feedback", () => {
  it.each([
    ["Player - Powerup [2 Bytes]\n--- +00 | Mario [8bit]\n--- +01 | Luigi [8bit]", true, true],
    ["[32-bit] Player\n+0x04: [8-bit] Pointer flags", true, true],
    ["[32-bit] Player\r+0x04: [8-bit] State", true, true],
    ["[32-bit pointer] Player\n+0x04: [8-bit] State", false, true],
    ["[32-bit ptr] Player\n+0x04: [8-bit] State", false, true],
    ["[32-bit] PlayerPtr\n+0x04: [8-bit] State", false, true],
    ["[8-bit] State", false, false],
    ["[2x8 bytes] Records\n|0x04: [8-bit] State", false, false],
    ["", false, false],
    ["--- +00 | Yellow Switch Palace [8bit]\n------ 00 | Not activated", false, false],
  ])("explains only inferred pointers for %j", (text, inferred, warns) => {
    const note = new CodeNote(0x1000, text);
    game.notes.add(note);
    expect(note.isInferredPointer()).toBe(inferred);
    const report = assess_achievement(makeAchievement({ logic: "0xH001000=2" }), game);
    const issues = report.issues
      .flat()
      .filter((issue) => issue.type === Feedback.POINTER_COMPARISON);
    expect(issues).toHaveLength(warns ? 1 : 0);
    if (warns) {
      if (inferred) {
        const html = renderToStaticMarkup(issues[0].detail);
        expect(html).toStartWith("<ul><li>");
        expect(html).toEndWith("</li></ul>");
        expect(html).toContain("plus-prefixed fields");
        expect(html).toContain("inline array/struct notation");
      } else {
        expect(issues[0].detail).toBeNull();
      }
    }
  });

  for (const logic of ["0xH001000=0", "0xH001000=0xH001004", "I:0xX001000_0xH000004=1"]) {
    it(`does not add a pointer comparison warning for ${logic}`, () => {
      game.notes.add(new CodeNote(0x1000, "[32-bit] Player\n+0x04: [8-bit] State"));
      const issues = collectFeedbackNames(assess_achievement(makeAchievement({ logic }), game));
      expect(issues).not.toContain("POINTER_COMPARISON");
    });
  }
});

describe("Util: indexed pointer notes", () => {
  test.each(["0xX000200", "{recall}"])("does not require a leaf note with RHS %s", (rhs) => {
    game.notes.add(new CodeNote(0x100, "[32-bit pointer] Player"));
    game.notes.add(new CodeNote(0x200, "[32-bit] Dynamic offset"));
    const target = makeAchievement({ logic: `K:0xX000200_I:0xX000100+${rhs}_0xH000004=1` });
    expect(collectFeedbackNames(assess_achievement(target, game))).not.toContain("MISSING_NOTE");
  });

  test.each([
    ["[32-bit] Slot", true, 0, "000100"],
    ["[32-bit] Slot", false, 1, "000100"],
    [null, true, 2, "000100"],
    ["[4x4 bytes] Slots\n|0x00: [32-bit] Slot", true, 0, "000104"],
  ])(
    "checks the indexed chain with index note %j and leaf note %s",
    (indexNote, leafNote, expectedMissingNoteCount, indexAddress) => {
      if (indexNote) {
        game.notes.add(new CodeNote(0x100, indexNote));
      }
      game.notes.add(
        new CodeNote(0x2000, `[32-bit pointer] Player${leafNote ? "\n+0x04: [8-bit] State" : ""}`),
      );
      const target = makeAchievement({ logic: `I:0xX${indexAddress}*4_I:0xX002000_0xH000004=1` });
      const issues = collectFeedbackNames(assess_achievement(target, game));
      expect(issues.filter((name) => name === "MISSING_NOTE")).toHaveLength(
        expectedMissingNoteCount,
      );
      const alias = ConditionFormatter.resolveAlias(
        "0x000004",
        game.notes,
        ConditionFormatter.getAddressChainForRow(target.logic.groups[0], 2, game.notes),
      );
      if (indexNote && leafNote) {
        expect(alias).toContain("State");
      } else {
        expect(alias).toBe("");
      }
    },
  );
});

describe("Util: assess_achievement title case", () => {
  it("given a miscased title, flags TITLE_CASE with the suggestion, the changed words and the converter links", () => {
    const issues = titleCaseIssues("Sit On It!");

    expect(issues).toHaveLength(1);
    expect(issues[0].target).toBe("title");
    const html = renderToStaticMarkup(issues[0].detail);
    expect(html).toContain("<em>Sit on It!</em>");
    expect(html).toContain("<code>On</code> → <code>on</code>: seems to be used as a preposition");
    expect(html).not.toContain("<code>Sit</code>");
    expect(html).toContain("titlecaseconverter.com/?style=CMOS");
    expect(html).toContain(`title=${encodeURIComponent("Sit On It!")}`);
  });
});

describe("Util: assess_leaderboard", () => {
  describe("given the 228 fixture set", () => {
    beforeEach(() => {
      loadFixtureSet();
    });

    // 111000039 is missing from the table -- AutoCR does not run the check its title names.
    it("given fixture leaderboard 111000001 (Press Buttons to Win), flags MISSING_DELTA, ONE_CONDITION", () => {
      const target = findFixtureLeaderboard(111_000_001);

      const report = assess_leaderboard(target, game);

      expect(collectFeedbackNames(report)).toEqual(["MISSING_DELTA", "ONE_CONDITION"]);
    });
  });
});

describe("Util: assess_game rich presence", () => {
  it("given two lookups whose names differ only in case, flags RP_MACRO_CASE_COLLISION once with both names", () => {
    game.addRichPresence(
      "Lookup:foo\n0=a\n\nLookup:Foo\n0=b\n\nDisplay:\n@Foo(0xH001234) @foo(0xH001234)",
    );

    assess_game(game);

    const issues = (game.rp?.feedback?.issues ?? [])
      .flat()
      .filter((issue) => issue.type === Feedback.RP_MACRO_CASE_COLLISION);
    expect(issues).toHaveLength(1);
    const html = renderToStaticMarkup(issues[0].detail);
    expect(html).toContain("Macro <code>Foo</code> conflicts with");
    expect(html).toContain("<code>foo</code>");
  });

  it("given a macro that reads a note with the wrong size, targets the macro's own requirement", () => {
    game.notes.add(new CodeNote(0x0020, "[16-bit] Value"));
    game.addRichPresence("Display:\n@Num(0xH000020)");

    assess_game(game);

    const issues = (game.rp?.feedback?.issues ?? [])
      .flat()
      .filter((issue) => issue.type === Feedback.TYPE_MISMATCH);
    expect(issues).toHaveLength(1);
    const macroReq = /** @type {Requirement} */ (
      game.rp?.displayStrings[0].parts[0].logic?.groups[0][0]
    );
    expect(issues[0].target).toBe(macroReq);
  });

  it("given rich presence display addresses with no code notes, lists them as missing notes and skips comments", () => {
    game.notes.add(new CodeNote(0x0001, "[8-bit] Unrelated"));
    game.addRichPresence("Display:\n// @Number(0xH000030)\n?0xH000010=1?At @Lv(0xH000020)\nPlain");

    assess_game(game);

    const missing = game.set.feedback?.stats.missing_notes;
    expect([...(missing?.keys() ?? [])].sort((a, b) => a - b)).toEqual([0x10, 0x20]);
  });
});
