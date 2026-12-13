import { Fragment } from "react";
import { toDisplayHex } from "../logic";
import { FeedbackSeverity, Issue } from "./issue";
/** @import { CodeNoteSet } from "../achievements" */
/** @import { Game } from "../game" */
/** @import { FeedbackRule } from "./issue" */

/** @satisfies {Readonly<Record<string, FeedbackRule>>} */
export const CodeNoteFeedback = Object.freeze({
  NOTE_EMPTY: {
    type: "codenotes",
    severity: FeedbackSeverity.INFO,
    desc: "Empty code note.",
    ref: [],
  },
  NOTE_NO_SIZE: {
    type: "codenotes",
    severity: FeedbackSeverity.FAIL,
    desc: "Code notes must have size information.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/code-notes.html#specifying-memory-addresses-size",
    ],
  },
  NOTE_ENUM_HEX: {
    type: "codenotes",
    severity: FeedbackSeverity.FAIL,
    desc: 'Enumerated hex values in code notes should be prefixed with "0x" to avoid being misinterpreted as decimal values.',
    ref: [
      "https://docs.retroachievements.org/guidelines/content/code-notes.html#adding-values-and-labels",
    ],
  },
  NOTE_ENUM_TOO_LARGE: {
    type: "codenotes",
    severity: FeedbackSeverity.FAIL,
    desc: "Enumerated values too large for code note size information.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/code-notes.html#adding-values-and-labels",
    ],
  },
  BAD_REGION_NOTE: {
    type: "codenotes",
    severity: FeedbackSeverity.INFO,
    desc: "Some memory regions are unsafe, redundant, or should otherwise be avoided.",
    ref: ["https://docs.retroachievements.org/developer-docs/console-specific-tips.html"],
  },
  UNALIGNED_NOTE: {
    type: "codenotes",
    severity: FeedbackSeverity.INFO,
    desc: "16- and 32-bit data is often word-aligned.",
    ref: [],
  },
});

/**
 * @param {CodeNoteSet} notes
 * @param {Game} game
 */
function* check_notes_bad_regions(notes, game) {
  const regions = game.set.console?.regions || [];
  let ri = 0;
  for (const note of notes) {
    if (note.isGeneralGameNotesOnly()) {
      continue;
    }

    while (ri < regions.length && note.addr > regions[ri].end) {
      ri++;
    }
    if (ri >= regions.length) {
      return;
    }

    const r = regions[ri];
    if (note.addr >= r.start) {
      const issue = new Issue(
        CodeNoteFeedback.BAD_REGION_NOTE,
        note,
        <ul>
          <li>
            Code note at{" "}
            <code className="ref-link" data-ref={note.addr}>
              {toDisplayHex(note.addr)}
            </code>
            : <code>{note.getHeader()}</code>
          </li>
          <li>
            Appears in the {r.name} region (
            <code>
              {toDisplayHex(r.start)}-{toDisplayHex(r.end)}
            </code>
            )
          </li>
          {r.isError ? (
            <></>
          ) : (
            <ul>
              <li>
                <em>
                  This is only a warning based on the way memory on {game.set.console?.name} is
                  commonly used. This is not necessarily an error, if memory is being used in a
                  non-standard way.
                </em>
              </li>
            </ul>
          )}
          {!r.transform ? (
            <></>
          ) : (
            <ul>
              <li>
                <strong>Suggested fix:</strong> Move this note to the address{" "}
                <code>{toDisplayHex(r.transform(note.addr))}</code>
              </li>
            </ul>
          )}
        </ul>,
      );
      // dynamically adjust severity of the issue depending on the region
      issue.severity = r.isError ? FeedbackSeverity.FAIL : FeedbackSeverity.INFO;
      yield issue;
    }
  }
}

/** @param {CodeNoteSet} notes */
function* check_notes_missing_size(notes) {
  for (const note of notes) {
    if (note.type == null && note.size === 1 && !note.isGeneralGameNotesOnly()) {
      yield new Issue(
        CodeNoteFeedback.NOTE_NO_SIZE,
        note,
        <ul>
          <li>
            Code note at{" "}
            <code className="ref-link" data-ref={note.addr}>
              {toDisplayHex(note.addr)}
            </code>
            : <code>{note.getHeader()}</code>
          </li>
        </ul>,
      );
    }
  }
}

const NUMERIC_RE = /\b(0x)?([0-9a-f]{2,})\b/gi;

/** @param {CodeNoteSet} notes */
function* check_notes_enum_hex(notes) {
  for (const note of notes) {
    if (note.enum) {
      const found = [];
      for (const { literal } of note.enum) {
        for (const m of literal.matchAll(NUMERIC_RE)) {
          if (m[2].match(/[a-f]/i) && !m[1]) {
            found.push(literal);
          }
        }
      }

      if (found.length > 0) {
        yield new Issue(
          CodeNoteFeedback.NOTE_ENUM_HEX,
          note,
          <ul>
            <li>
              Code note at{" "}
              <code className="ref-link" data-ref={note.addr}>
                {toDisplayHex(note.addr)}
              </code>
              : <code>{note.getHeader()}</code>
            </li>
            <li>
              Found potential hex values:{" "}
              {found.map((x, i) => (
                <Fragment key={i}>
                  {i === 0 ? "" : ", "} <code>{x}</code>
                </Fragment>
              ))}
            </li>
          </ul>,
        );
      }
    }
  }
}

/** @param {CodeNoteSet} notes */
function* check_notes_enum_size_mismatch(notes) {
  for (const note of notes) {
    if (note.enum && note.type) {
      const found = [];
      for (const { literal, value } of note.enum) {
        if (value > note.type.maxvalue) {
          found.push(literal);
        }
      }

      if (found.length > 0) {
        yield new Issue(
          CodeNoteFeedback.NOTE_ENUM_TOO_LARGE,
          note,
          <ul>
            <li>
              Code note at{" "}
              <code className="ref-link" data-ref={note.addr}>
                {toDisplayHex(note.addr)}
              </code>
              : <code>{note.getHeader()}</code>
            </li>
            <li>
              The code note is listed as <code>{note.type.name}</code>, which has a max value of{" "}
              <code>0x{note.type.maxvalue.toString(16).toUpperCase()}</code>
            </li>
            <li>
              The following enumerated values are too large for this code note:{" "}
              {found.map((x, i) => (
                <Fragment key={i}>
                  {i === 0 ? "" : ", "} <code>{x}</code>
                </Fragment>
              ))}
            </li>
          </ul>,
        );
      }
    }
  }
}

export const CODE_NOTE_TESTS = [
  check_notes_bad_regions,
  check_notes_missing_size,
  check_notes_enum_hex,
  check_notes_enum_size_mismatch,
];
