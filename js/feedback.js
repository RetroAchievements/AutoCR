import { RichPresence } from "./achievements";
/** @import { Achievement, Leaderboard } from "./achievements" */
/** @import { Game } from "./game" */
import { CODE_NOTE_TESTS, CodeNoteFeedback } from "./checks/code-notes";
import { FeedbackSeverity } from "./checks/issue";
/** @import { Issue } from "./checks/issue" */
import { LEADERBOARD_TESTS, LOGIC_TESTS, LogicFeedback } from "./checks/logic";
import { LogicNoteFeedback } from "./checks/logic-notes";
import { RICH_PRESENCE_TESTS, RichPresenceFeedback } from "./checks/rich-presence";
import { SET_TESTS, SetFeedback } from "./checks/set";
import { WRITING_TESTS, WritingFeedback } from "./checks/writing";
import {
  generate_code_note_stats,
  generate_leaderboard_stats,
  generate_logic_stats,
  generate_rich_presence_stats,
  generate_set_stats,
} from "./stats";

export const Feedback = Object.freeze({
  ...WritingFeedback,
  ...SetFeedback,
  ...CodeNoteFeedback,
  ...RichPresenceFeedback,
  ...LogicFeedback,
  ...LogicNoteFeedback,
});

/** @extends {Array<Issue>} */
export class IssueGroup extends Array {
  /** @type {string | null} */
  label = null;

  /** @param {string | null} [label] */
  constructor(label = null) {
    super();
    this.label = label;
  }

  /** @param {Issue} x */
  add(x) {
    return this.push(x);
  }

  /** @param {(issue: Issue) => boolean} keep */
  filterIssues(keep) {
    const res = new IssueGroup(this.label);
    for (const issue of this) {
      if (keep(issue)) {
        res.add(issue);
      }
    }
    return res;
  }

  /**
   * @template T
   * @param {string} label
   * @param {((param: T, game: Game) => Iterable<Issue>)[]} tests
   * @param {T} param
   * @param {Game} game
   */
  static fromTests(label, tests, param, game) {
    const res = new IssueGroup(label);
    for (const test of tests) {
      for (const issue of test(param, game)) {
        res.add(issue);
      }
    }
    return res;
  }
}

/** @template [S=unknown] */
export class Assessment {
  /** @type {IssueGroup[]} */
  issues = [];
  /** @type {S} */
  stats;
  /** @param {S} stats */
  constructor(stats) {
    this.stats = stats;
  }

  #allissues() {
    return this.issues.flat();
  }
  status() {
    return Math.max(FeedbackSeverity.PASS, ...this.#allissues().map((x) => x.severity));
  }
  pass() {
    return this.status() < FeedbackSeverity.FAIL;
  }
}

/**
 * @param {Leaderboard} lb
 * @param {Game} game
 */
function get_leaderboard_issues(lb, game) {
  const res = new IssueGroup("Logic & Design");
  for (const [tag, tests] of Object.entries(LEADERBOARD_TESTS)) {
    for (const test of tests) {
      for (const issue of test(lb.components[tag], game)) {
        res.add(issue);
      }
    }
  }
  return res;
}

/**
 * @param {Achievement} ach
 * @param {Game} game
 */
export function assess_achievement(ach, game) {
  const res = new Assessment(generate_logic_stats(ach.logic));

  res.issues.push(
    IssueGroup.fromTests("Logic & Design", LOGIC_TESTS, ach.logic, game),
    IssueGroup.fromTests("Presentation & Writing", WRITING_TESTS, ach, game),
  );

  // attach feedback to the asset
  return (ach.feedback = res);
}

/**
 * @param {Leaderboard} lb
 * @param {Game} game
 */
export function assess_leaderboard(lb, game) {
  const res = new Assessment(generate_leaderboard_stats(lb));

  res.issues.push(
    get_leaderboard_issues(lb, game),
    IssueGroup.fromTests("Presentation & Writing", WRITING_TESTS, lb, game),
  );

  // attach feedback to the asset
  return (lb.feedback = res);
}

/** @param {Game} game */
function assess_code_notes(game) {
  const res = new Assessment(generate_code_note_stats(game));

  res.issues.push(IssueGroup.fromTests("Code Notes", CODE_NOTE_TESTS, game.notes, game));

  game.notes.feedback = res;
}

/** @param {Game} game */
function assess_rich_presence(game) {
  const rp = game.rp ?? new RichPresence(); // use a placeholder when the game has no RP

  const res = new Assessment(generate_rich_presence_stats(rp));

  res.issues.push(IssueGroup.fromTests("Logic & Design", RICH_PRESENCE_TESTS, rp, game));

  // if this was a placeholder, it will fall off here
  rp.feedback = res;
}

/** @param {Game} game */
function assess_set(game) {
  const res = new Assessment(generate_set_stats(game));

  res.issues.push(IssueGroup.fromTests("Set Design", SET_TESTS, game.set, game));

  game.set.feedback = res;
}

/** @param {Game} game */
export function assess_game(game) {
  assess_code_notes(game);
  for (const ach of game.set.getAchievements()) {
    assess_achievement(ach, game);
  }
  for (const lb of game.set.getLeaderboards()) {
    assess_leaderboard(lb, game);
  }
  assess_rich_presence(game);
  // Assess the set last, because its stats read the other assessments.
  assess_set(game);
}
