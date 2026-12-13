import { Fragment } from "react";
import { ReqType } from "../logic";
import { FeedbackSeverity, Issue } from "./issue";
import { get_rp_notes_issues } from "./logic-notes";
/** @import { ReactNode } from "react" */
/** @import { Logic, Requirement } from "../logic" */
/** @import { RichPresence, RichPresenceDisplayPart, RichPresenceDisplayString } from "../achievements" */
/** @import { Game } from "../game" */
/** @import { FeedbackRule } from "./issue" */

/** @satisfies {Readonly<Record<string, FeedbackRule>>} */
export const RichPresenceFeedback = Object.freeze({
  NO_DYNAMIC_RP: {
    type: "rp",
    severity: FeedbackSeverity.FAIL,
    desc: "Dynamic rich presence is required for all sets.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#introduction"],
  },
  NO_CONDITIONAL_DISPLAY: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "The use of conditional displays can improve the quality of rich presence by showing specific information based on the game mode.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/rich-presence.html#conditional-display-strings",
    ],
  },
  NO_DEFAULT_RP: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "Rich presence requires a default display (without a condition).",
    ref: [
      "https://docs.retroachievements.org/developer-docs/rich-presence.html#conditional-display-strings",
    ],
  },
  MULTIPLE_DEFAULT_RP: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "There should only be one default rich presence display (without a condition).",
    ref: [
      "https://docs.retroachievements.org/developer-docs/rich-presence.html#conditional-display-strings",
    ],
  },
  DYNAMIC_DEFAULT_RP: {
    type: "rp",
    severity: FeedbackSeverity.INFO,
    desc: "The default display for rich presence should be static.",
    ref: [],
  },
  // Ported from the RARP Editor
  RP_MACRO_NAME_INVALID: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "Macro name should not be empty or contain spaces.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#lookups"],
  },
  RP_MACRO_BUILTIN_SHADOW: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "Macro name shadows a built-in macro.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#built-in-macros"],
  },
  RP_MACRO_CASE_COLLISION: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "Macro names should be unique. Macros with the same name but different cases hurts readability.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#lookups"],
  },
  RP_LOOKUP_OVERLAP: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "Lookup keys overlap.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#lookups"],
  },
  RP_FORMATTER_DUPLICATE: {
    type: "rp",
    severity: FeedbackSeverity.INFO,
    desc: "Format type is already used by another formatter.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#tips-and-tricks"],
  },
  RP_LOOKUP_EMPTY: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "A Lookup must have at least one entry or a non-empty default value.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#lookups"],
  },
  RP_MACRO_UNUSED: {
    type: "rp",
    severity: FeedbackSeverity.INFO,
    desc: "Unused lookups or formatters should be removed.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#lookups"],
  },
  RP_CONDITION_MISSING_OPERATOR: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "Condition line must have a comparison operator.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/rich-presence.html#conditional-display-strings",
    ],
  },
  RP_CONDITION_UNNECESSARY_FLAG: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "Certain flags have no effect on display conditions and are unnecessary.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/rich-presence.html#conditional-display-strings",
    ],
  },
  RP_MACRO_INVALID_REFERENCE: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "Macros must match with a built-in or user-defined lookup or formatter.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#parse-errors"],
  },
  RP_MACRO_EMPTY: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "Macro has no logic defined.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#macros"],
  },
  RP_MACRO_SYNTAX_ERROR: {
    type: "rp",
    severity: FeedbackSeverity.ERROR,
    desc: "Invalid macro logic syntax.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#macros"],
  },
  RP_MACRO_SYNTAX_WARN: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "Macro logic warning.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#macros"],
  },
  RP_LIMIT_EXCEEDED: {
    type: "rp",
    severity: FeedbackSeverity.WARN,
    desc: "Comparison value exceeds the maximum value for the memory size.",
    ref: ["https://docs.retroachievements.org/developer-docs/rich-presence.html#condition-syntax"],
  },
});

/**
 * @param {Logic} logic
 * @param {ReactNode} context
 */
function* validate_condition_values(logic, context) {
  /** @type {Set<ReqType>} */
  const memTypes = new Set([
    ReqType.MEM,
    ReqType.DELTA,
    ReqType.PRIOR,
    ReqType.BCD,
    ReqType.INVERT,
  ]);

  for (const group of logic.groups) {
    let hasAccumulator = false;

    for (const req of group) {
      // If this requirement is an accumulator, mark the chain as active
      if (req.flag && ["AddSource", "SubSource"].includes(req.flag.name)) {
        hasAccumulator = true;
      }

      if (req.isComparisonOperator() && req.lhs && req.rhs) {
        // Only perform the limit check if we are NOT at the end of an accumulator chain
        if (!hasAccumulator) {
          if (memTypes.has(req.lhs.type) && req.rhs.type === ReqType.VALUE) {
            const limit = req.lhs.maxValue();
            if (
              limit !== null &&
              limit !== Number.POSITIVE_INFINITY &&
              Number(req.rhs.value) > limit
            ) {
              yield new Issue(
                RichPresenceFeedback.RP_LIMIT_EXCEEDED,
                req,
                <ul>
                  <li>
                    In {context}: Comparison value <code>{req.rhs.value}</code> exceeds max value
                    for <code>{req.lhs.size?.name}</code> ({limit}). This comparison will unlikely
                    behave as expected.
                  </li>
                </ul>,
              );
            }
          } else if (memTypes.has(req.rhs.type) && req.lhs.type === ReqType.VALUE) {
            const limit = req.rhs.maxValue();
            if (
              limit !== null &&
              limit !== Number.POSITIVE_INFINITY &&
              Number(req.lhs.value) > limit
            ) {
              yield new Issue(
                RichPresenceFeedback.RP_LIMIT_EXCEEDED,
                req,
                <ul>
                  <li>
                    In {context}: Comparison value <code>{req.lhs.value}</code> exceeds max value
                    for <code>{req.rhs.size?.name}</code> ({limit}). This comparison will unlikely
                    behave as expected.
                  </li>
                </ul>,
              );
            }
          }
        }
      }

      // Reset the accumulator chain tracker if the current requirement does not logically carry the math forward
      if (!req.flag || !["AddSource", "SubSource", "AddAddress"].includes(req.flag.name)) {
        hasAccumulator = false;
      }
    }
  }
}

/**
 * @param {RichPresenceDisplayPart} part
 * @param {RichPresenceDisplayString} ds
 */
function* validate_macro_logic(part, ds) {
  const logic = part.logic;
  if (!logic) {
    return;
  }

  yield* validate_condition_values(logic, `macro '{${part.text}}'`);

  const allSingletons = [];
  const conditionalLines = [];
  let totalValueProviders = 0;

  for (const group of logic.groups) {
    let groupValueProviders = 0;
    let isGroupChain = false;

    for (const req of group) {
      if (
        req.flag &&
        ["AddAddress", "AddSource", "SubSource", "Remember"].includes(req.flag.name)
      ) {
        isGroupChain = true;
      }

      if (req.isComparisonOperator()) {
        conditionalLines.push(req);
        if (req.flag && (req.flag.name === "Measured" || req.flag.name === "Measured%")) {
          yield new Issue(
            RichPresenceFeedback.RP_MACRO_SYNTAX_ERROR,
            req,
            <ul>
              <li>
                In macro <code>{part.text}</code>, <code>Measured</code> cannot be combined with a
                comparison operator.
              </li>
            </ul>,
          );
        }
      } else {
        allSingletons.push(req);
        if (req.flag && (req.flag.name === "Measured" || req.flag.name === "Measured%")) {
          groupValueProviders++;
          totalValueProviders++;
        }
      }

      if (req.flag && req.flag.name === "Trigger") {
        yield new Issue(
          RichPresenceFeedback.RP_MACRO_SYNTAX_WARN,
          req,
          <ul>
            <li>
              In macro <code>{part.text}</code>, the <code>Trigger</code> flag has no effect here.
            </li>
          </ul>,
        );
      }
    }

    // Validation 1: Per-group Measured limit
    if (groupValueProviders > 1) {
      const issue = new Issue(
        RichPresenceFeedback.RP_MACRO_SYNTAX_ERROR,
        ds,
        <ul>
          <li>
            In macro <code>{part.text}</code>, a Value Group cannot have more than one{" "}
            <code>Measured</code> value.
          </li>
        </ul>,
      );
      issue.macro = part.text;
      yield issue;
    }

    // Validation 2: Per-group chain endpoint check
    if (isGroupChain) {
      const lastReq = group.length > 0 ? group.at(-1) : null;
      if (
        lastReq &&
        (!lastReq.flag || (lastReq.flag.name !== "Measured" && lastReq.flag.name !== "Measured%"))
      ) {
        yield new Issue(
          RichPresenceFeedback.RP_MACRO_SYNTAX_ERROR,
          lastReq,
          <ul>
            <li>
              In macro <code>{part.text}</code>, the arithmetic chain does not end with a{" "}
              <code>Measured</code> flag.
            </li>
          </ul>,
        );
      }
    }
  }

  // Validation 3: Conditional macros must provide a value
  if (conditionalLines.length > 0 && totalValueProviders === 0) {
    const issue = new Issue(
      RichPresenceFeedback.RP_MACRO_SYNTAX_ERROR,
      ds,
      <ul>
        <li>
          In macro <code>{part.text}</code>, conditional logic exists but is missing a{" "}
          <code>Measured</code> flag to specify the return value.
        </li>
      </ul>,
    );
    issue.macro = part.text;
    yield issue;
  }

  // Validation 4: If returning a Measured value, all non-chain lines MUST be conditions
  if (totalValueProviders > 0) {
    for (const group of logic.groups) {
      for (const req of group) {
        if (req.flag && (req.flag.name === "Measured" || req.flag.name === "Measured%")) {
          continue;
        }
        if (
          req.flag &&
          ["AddAddress", "AddSource", "SubSource", "Remember"].includes(req.flag.name)
        ) {
          continue;
        }

        if (!req.isComparisonOperator()) {
          yield new Issue(
            RichPresenceFeedback.RP_MACRO_SYNTAX_ERROR,
            req,
            <ul>
              <li>
                In macro <code>{part.text}</code>, this line is treated as a condition (since a{" "}
                <code>Measured</code> value exists) and must have a comparison operator.
              </li>
            </ul>,
          );
        }
      }
    }
  }

  // Validation 5: Multiple raw addresses without comparisons/Measured flags
  if (allSingletons.length > 1) {
    const trueEndpoints = allSingletons.filter(
      (c) => !c.flag || !["AddAddress", "AddSource", "SubSource", "Remember"].includes(c.flag.name),
    );
    if (trueEndpoints.length === 0 && allSingletons.length > 0) {
      trueEndpoints.push(/** @type {Requirement} */ (allSingletons.at(-1)));
    }
    if (trueEndpoints.length > 1) {
      const hasMeasured = trueEndpoints.some(
        (c) => c.flag && (c.flag.name === "Measured" || c.flag.name === "Measured%"),
      );
      if (!hasMeasured) {
        const issue = new Issue(
          RichPresenceFeedback.RP_MACRO_SYNTAX_ERROR,
          ds,
          <ul>
            <li>
              In macro <code>{part.text}</code>, multiple memory addresses are provided without a
              comparison. One must be marked with a <code>Measured</code> flag.
            </li>
          </ul>,
        );
        issue.macro = part.text;
        // yield issue;
      }
    }
  }
}

/** @param {RichPresence} rp */
function* check_rp_lookups(rp) {
  const builtInMacros = new Set([
    "Number",
    "Unsigned",
    "Score",
    "Centiseconds",
    "Seconds",
    "Minutes",
    "Fixed1",
    "Fixed2",
    "Fixed3",
    "Float1",
    "Float2",
    "Float3",
    "Float4",
    "Float5",
    "Float6",
    "ASCIIChar",
    "UnicodeChar",
  ]);

  const usedMacros = new Set();
  rp.displayStrings.forEach((ds) =>
    ds.parts.filter((p) => p.isMacro).forEach((p) => usedMacros.add(p.text)),
  );

  for (let i = 0; i < rp.scriptLookups.length; i++) {
    const lookup = rp.scriptLookups[i];

    if (!lookup.name || lookup.name.includes(" ")) {
      yield new Issue(
        RichPresenceFeedback.RP_MACRO_NAME_INVALID,
        lookup,
        <ul>
          <li>
            Name <code>{lookup.name}</code> should not be empty or contain spaces.
          </li>
        </ul>,
      );
    }
    if (builtInMacros.has(lookup.name)) {
      yield new Issue(
        RichPresenceFeedback.RP_MACRO_BUILTIN_SHADOW,
        lookup,
        <ul>
          <li>
            <code>{lookup.name}</code> is a built-in formatter name.
          </li>
        </ul>,
      );
    }

    const caseCollisions = rp.scriptLookups.filter(
      (x) =>
        x !== lookup &&
        x.name.toLowerCase() === lookup.name.toLowerCase() &&
        x.name !== lookup.name,
    );
    if (caseCollisions.length > 0 && caseCollisions.every((x) => lookup.name < x.name)) {
      const conflictList = (
        <Fragment>
          {caseCollisions.map((x, i) => (
            <Fragment key={i}>
              {i === 0 ? "" : ", "} <code>{x.name}</code>
            </Fragment>
          ))}
        </Fragment>
      );
      yield new Issue(
        RichPresenceFeedback.RP_MACRO_CASE_COLLISION,
        lookup,
        <ul>
          <li>
            Macro <code>{lookup.name}</code> conflicts with {conflictList}
          </li>
        </ul>,
      );
    }

    for (let a = 0; a < lookup.entries.length; a++) {
      const entryA = lookup.entries[a];
      const startA = entryA.keyValue;
      const endA = entryA.keyValueEnd !== null ? entryA.keyValueEnd : startA;
      for (let b = a + 1; b < lookup.entries.length; b++) {
        const entryB = lookup.entries[b];
        const startB = entryB.keyValue;
        const endB = entryB.keyValueEnd !== null ? entryB.keyValueEnd : startB;
        if (startA <= endB && endA >= startB) {
          yield new Issue(
            RichPresenceFeedback.RP_LOOKUP_OVERLAP,
            lookup,
            <ul>
              <li>
                Key <code>{entryA.keyString}</code> overlaps with key{" "}
                <code>{entryB.keyString}</code> in <code>{lookup.name}</code>. The first entry will
                take precedence.
              </li>
            </ul>,
          );
        }
      }
    }

    if (lookup.isFormatter()) {
      /* // noop for now because this is often done for readability purposes
			let duplicateFormatters = rp.scriptLookups.filter(x => x !== lookup && x.isFormatter() && x.format.toLowerCase() === lookup.format.toLowerCase());
			if (duplicateFormatters.length > 0) {
				yield new Issue(RichPresenceFeedback.RP_FORMATTER_DUPLICATE, lookup, <ul>
					<li>The format type <code>{lookup.format}</code> is already used by another formatter.</li>
				</ul>);
			}
			*/
    } else if (lookup.format === "VALUE" && lookup.defaultVal !== null) {
      if (lookup.entries.length === 0 && !lookup.defaultVal) {
        yield new Issue(
          RichPresenceFeedback.RP_LOOKUP_EMPTY,
          lookup,
          <ul>
            <li>
              Lookup <code>{lookup.name}</code> is empty.
            </li>
          </ul>,
        );
      }
    }

    if (!usedMacros.has(lookup.name)) {
      yield new Issue(
        RichPresenceFeedback.RP_MACRO_UNUSED,
        lookup,
        <ul>
          <li>
            Lookup/Formatter <code>{lookup.name}</code> is not currently used in any display string.
          </li>
        </ul>,
      );
    }
  }
}

/** @param {RichPresence} rp */
function* check_rp_display_strings(rp) {
  const builtInMacros = new Set([
    "Number",
    "Unsigned",
    "Score",
    "Centiseconds",
    "Seconds",
    "Minutes",
    "Fixed1",
    "Fixed2",
    "Fixed3",
    "Float1",
    "Float2",
    "Float3",
    "Float4",
    "Float5",
    "Float6",
    "ASCIIChar",
    "UnicodeChar",
  ]);

  for (let i = 0; i < rp.displayStrings.length; i++) {
    const ds = rp.displayStrings[i];

    if (!ds.isDefault) {
      if (!ds.conditionStr || ds.conditionStr.trim() === "") {
        yield new Issue(
          RichPresenceFeedback.RP_CONDITION_MISSING_OPERATOR,
          ds,
          <ul>
            <li>Conditional string should have a condition.</li>
          </ul>,
        );
      } else if (ds.condition) {
        yield* validate_condition_values(ds.condition, "the display condition");

        const warningFlags = new Set(["Measured", "Measured%", "MeasuredIf", "Trigger"]);
        const arithmeticFlags = new Set(["AddAddress", "AddSource", "SubSource", "Remember"]);

        for (const group of ds.condition.groups) {
          for (const req of group) {
            if (req.flag && warningFlags.has(req.flag.name)) {
              yield new Issue(
                RichPresenceFeedback.RP_CONDITION_UNNECESSARY_FLAG,
                req,
                <ul>
                  <li>
                    The <code>{req.flag.name}</code> flag is not typically used in a display
                    condition.
                  </li>
                </ul>,
              );
            }
            if ((!req.flag || !arithmeticFlags.has(req.flag.name)) && !req.isComparisonOperator()) {
              yield new Issue(
                RichPresenceFeedback.RP_CONDITION_MISSING_OPERATOR,
                req,
                <ul>
                  <li>
                    Condition line must have a comparison operator (e.g., <code>=</code>,{" "}
                    <code>!=</code>, <code>&lt;</code>).
                  </li>
                </ul>,
              );
            }
          }
        }
      }
    }

    for (const part of ds.parts.filter((p) => p.isMacro)) {
      if (builtInMacros.has(part.text)) {
        if (!part.parameter || part.parameter.trim() === "") {
          const issue = new Issue(
            RichPresenceFeedback.RP_MACRO_EMPTY,
            ds,
            <ul>
              <li>
                Built-in formatter <code>&#123;{part.text}&#125;</code> has no logic defined.
              </li>
            </ul>,
          );
          issue.macro = part.text;
          yield issue;
        } else {
          yield* validate_macro_logic(part, ds);
        }
        continue;
      }

      const exactMatch = rp.scriptLookups.some((x) => x.name === part.text);
      if (!exactMatch) {
        let suggestion = <Fragment></Fragment>;
        const caseMatch = rp.scriptLookups.find(
          (x) => x.name.toLowerCase() === part.text.toLowerCase(),
        );
        if (caseMatch) {
          suggestion = (
            <ul>
              <li>
                <em>
                  Did you mean <code>&#123;{caseMatch.name}&#125;</code>? Macro names are
                  case-sensitive.
                </em>
              </li>
            </ul>
          );
        }
        // oxlint-disable-next-line no-unused-vars
        const issue = new Issue(
          RichPresenceFeedback.RP_MACRO_INVALID_REFERENCE,
          ds,
          <ul>
            <li>
              Macro <code>&#123;{part.text}&#125;</code> does not point to any defined Lookup or
              Formatter.
            </li>
            {suggestion}
          </ul>,
        );
      }

      if (!part.parameter || part.parameter.trim() === "") {
        const issue = new Issue(
          RichPresenceFeedback.RP_MACRO_EMPTY,
          ds,
          <ul>
            <li>
              Macro <code>&#123;{part.text}&#125;</code> has no logic defined.
            </li>
          </ul>,
        );
        issue.macro = part.text;
        yield issue;
      } else {
        yield* validate_macro_logic(part, ds);
      }
    }
  }
}

/** @param {RichPresence} rp */
function* check_rp_dynamic(rp) {
  if (!rp.displayStrings.some((x) => !x.isDefault)) {
    if (!rp.displayStrings.some((ds) => ds.parts.some((p) => p.isMacro))) {
      yield new Issue(RichPresenceFeedback.NO_DYNAMIC_RP, null);
    } else {
      yield new Issue(RichPresenceFeedback.NO_CONDITIONAL_DISPLAY, null);
    }
  }
}

/**
 * @param {RichPresence} rp
 * @param {Game} game
 */
function* check_rp_default(rp, game) {
  const defaults = rp.displayStrings.filter((x) => x.isDefault);
  if (defaults.length === 0) {
    yield new Issue(RichPresenceFeedback.NO_DEFAULT_RP, null);
  } else if (defaults.length > 1) {
    yield new Issue(RichPresenceFeedback.MULTIPLE_DEFAULT_RP, null);
  } else {
    if (defaults[0].parts.some((x) => x.isMacro)) {
      yield new Issue(
        RichPresenceFeedback.DYNAMIC_DEFAULT_RP,
        defaults[0],
        <ul>
          <li>Unknown state may produce unreliable output with memory lookups.</li>
          <li>
            Consider <code>Playing {game.set.title ?? "<Game Name>"}</code>
          </li>
        </ul>,
      );
    }
  }
}

/**
 * @param {RichPresence} rp
 * @param {Game} game
 */
function* check_rp_notes(rp, game) {
  for (const [di, d] of rp.display.entries()) {
    if (d.condition != null) {
      yield* get_rp_notes_issues(d.condition, <>condition of display #{di + 1}</>, game);
    }
    for (const look of d.lookups) {
      yield* get_rp_notes_issues(
        look.calc,
        <>
          <code>{look.name}</code> lookup of display #{di + 1}
        </>,
        game,
      );
    }
  }
}

export const RICH_PRESENCE_TESTS = [
  check_rp_dynamic,
  check_rp_default,
  check_rp_notes,
  check_rp_lookups,
  check_rp_display_strings,
];
