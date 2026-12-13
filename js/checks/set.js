import { FeedbackSeverity, Issue } from "./issue";
/** @import { FeedbackRule } from "./issue" */

/** @satisfies {Readonly<Record<string, FeedbackRule>>} */
export const SetFeedback = Object.freeze({
  NO_PROGRESSION: {
    type: "typing",
    severity: FeedbackSeverity.INFO,
    desc: "Set lacks progression achievements (win conditions found). This might be unavoidable, depending on the game, but progression achievements should be added when possible.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/progression-and-win-condition-guidelines.html#progression-conditions",
    ],
  },
  NO_TYPING: {
    type: "typing",
    severity: FeedbackSeverity.WARN,
    desc: "Set lacks progression and win condition typing.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/progression-and-win-condition-guidelines.html#progression-conditions",
      "https://docs.retroachievements.org/guidelines/content/progression-and-win-condition-guidelines.html#win-conditions",
    ],
  },
  ACHIEVEMENT_DIFFICULTY: {
    type: "setdesign",
    severity: FeedbackSeverity.INFO,
    desc: "A good spread of achievement difficulties is important.",
    ref: ["https://docs.retroachievements.org/developer-docs/difficulty-scale-and-balance.html"],
  },
  PROGRESSION_ONLY: {
    type: "typing",
    severity: FeedbackSeverity.FAIL,
    desc: "Progression-only sets should be avoided. Consider adding custom challenge achievements to improve it.",
    ref: ["https://retroachievements.org/game/5442"],
  },
  DUPLICATE_TITLES: {
    type: "writing",
    severity: FeedbackSeverity.FAIL,
    desc: "Assets should all have unique titles to distinguish them from one another.",
    ref: [],
  },
  DUPLICATE_DESCRIPTIONS: {
    type: "writing",
    severity: FeedbackSeverity.FAIL,
    desc: "Assets should have unique descriptions. Duplicate descriptions likely indicate redundant assets.",
    ref: [],
  },
});

function* check_progression_typing(set) {
  // reflect an issue if achievement typing hasn't been added
  if (
    !set.getAchievements().some((ach) => ach.achtype === "win_condition") &&
    !set.getAchievements().some((ach) => ach.achtype === "progression")
  ) {
    yield new Issue(SetFeedback.NO_TYPING, null);
  } else if (!set.getAchievements().some((ach) => ach.achtype === "progression")) {
    yield new Issue(SetFeedback.NO_PROGRESSION, null);
  }
}

function* check_duplicate_text(set) {
  let groups;

  // compare achievement titles
  groups = new Map();
  for (const asset of set.getAchievements()) {
    if (!groups.has(asset.title)) {
      groups.set(asset.title, []);
    }
    groups.get(asset.title).push(asset);
  }

  for (const [title, group] of groups.entries()) {
    if (group.length > 1) {
      yield new Issue(
        SetFeedback.DUPLICATE_TITLES,
        null,
        <ul>
          <li>
            {group.length} achievements share the title <code>{title}</code>
          </li>
        </ul>,
      );
    }
  }

  // compare achievement descriptions
  groups = new Map();
  for (const asset of set.getAchievements()) {
    if (!groups.has(asset.desc)) {
      groups.set(asset.desc, []);
    }
    groups.get(asset.desc).push(asset);
  }

  for (const group of groups.values()) {
    if (group.length > 1) {
      yield new Issue(
        SetFeedback.DUPLICATE_DESCRIPTIONS,
        null,
        <ul>
          <li>{group.length} achievements share the same description:</li>
          <ul>
            {group.map((asset, i) => (
              <li key={i}>{asset.title}</li>
            ))}
          </ul>
        </ul>,
      );
    }
  }

  // compare achievement titles
  groups = new Map();
  for (const asset of set.getLeaderboards()) {
    if (!groups.has(asset.title)) {
      groups.set(asset.title, []);
    }
    groups.get(asset.title).push(asset);
  }

  for (const [title, group] of groups.entries()) {
    if (group.length > 1) {
      yield new Issue(
        SetFeedback.DUPLICATE_TITLES,
        null,
        <ul>
          <li>
            {group.length} leaderboards share the title <code>{title}</code>
          </li>
        </ul>,
      );
    }
  }
}

export const SET_TESTS = [check_progression_typing, check_duplicate_text];
