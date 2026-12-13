import { ReqFlag, ReqType, ConditionFormatter, PartialAccess, toDisplayHex } from "../logic";
import { FeedbackSeverity, Issue } from "./issue";

export const LogicNoteFeedback = Object.freeze({
  MISSING_NOTE: {
    type: "codenotes",
    severity: FeedbackSeverity.FAIL,
    desc: "All addresses used in asset logic require a code note.",
    ref: ["https://docs.retroachievements.org/guidelines/content/code-notes.html"],
  },
  TYPE_MISMATCH: {
    type: "logic",
    severity: FeedbackSeverity.INFO,
    desc: "Memory accessor doesn't match size listed in code note.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/memory-inspector.html",
      "https://docs.retroachievements.org/guidelines/content/code-notes.html",
    ],
  },
  POINTER_COMPARISON: {
    type: "logic",
    severity: FeedbackSeverity.INFO,
    desc: "Comparison between pointer and non-zero value is usually incorrect, unless pointing to data in ROM.",
    ref: [],
  },
  MISSING_ENUMERATION: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "A value was used that doesn't match any of the enumerated values in the code note.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/code-notes.html#adding-values-and-labels",
    ],
  },
  MISSING_NOTE_RP: {
    type: "rp",
    severity: FeedbackSeverity.FAIL,
    desc: "All addresses used in rich presence require a code note.",
    ref: [],
  },
});

export function* check_missing_notes(logic, game) {
  // skip this if notes aren't loaded
  if (!game.notes.length) {
    return;
  }

  for (const g of logic.groups) {
    let chain = [];
    let chainIsDynamic = false;

    for (const req of g) {
      // Pointer Chain Logic:
      // If this requirement is an Add Address, we build up the chain context
      // and skip validation, as these are intermediate steps.
      if (req.flag === ReqFlag.ADDADDRESS) {
        // If the AddAddress uses a Recall operand, the pointer becomes dynamic/unknown at static analysis time.
        // We mark the chain as dynamic so we can skip validating the subsequent leaf.
        if (req.lhs && req.lhs.type === ReqType.RECALL) {
          chainIsDynamic = true;
        }

        // If the chain starts with a memory read that has NO matching code note,
        // it is likely an Array Indexing operation (Index + Base) rather than a Pointer (Base + Offset).
        // In this case, we do not add it to the pointer chain context, so the next line is validated
        // as a standalone Base address. We must still validate the Index address itself here.
        if (
          chain.length === 0 &&
          (!req.lhs ||
            !req.lhs.type.addr ||
            !ConditionFormatter.getEffectiveNote(game.notes, req.lhs.value))
        ) {
          if (req.lhs && req.lhs.type.addr) {
            yield new Issue(
              LogicNoteFeedback.MISSING_NOTE,
              req,
              <ul>
                <li>Address {toDisplayHex(req.lhs.value)} missing note</li>
              </ul>,
            );
          }
          // Do not add to chain; treat as index adjustment
          continue;
        }

        if (chain.length === 0 && req.lhs && req.lhs.type.addr) {
          chain.push({ type: "base", value: req.lhs.value });
        } else if (req.lhs && req.lhs.type.addr) {
          chain.push({ type: "offset", value: req.lhs.value });
        }
        if (req.rhs && req.rhs.type.addr) {
          chain.push({ type: "offset", value: req.rhs.value });
        }
        continue;
      }

      // Processing Leaf (or non-pointer instruction).
      // If the chain involves dynamic components (Recall), we cannot statically verify notes.
      if (chainIsDynamic) {
        chain = [];
        chainIsDynamic = false;
        continue;
      }

      let lastreport = null;
      for (const operand of [req.lhs, req.rhs]) {
        if (!operand || !operand.type || !operand.type.addr) {
          continue;
        }

        // Use the existing note parsing logic to see if this address (with chain context)
        // resolves to any note text.
        const noteText = game.notes.get_text(operand.value, chain);
        if (noteText) {
          continue;
        }

        if (lastreport === operand.value) {
          continue;
        }
        lastreport = operand.value;

        let msg = `Address ${toDisplayHex(operand.value)} missing note`;
        if (chain.length > 0) {
          msg += " (or pointer base missing)";
        }

        yield new Issue(
          LogicNoteFeedback.MISSING_NOTE,
          req,
          <ul>
            <li>{msg}</li>
          </ul>,
        );
      }

      // Reset chain after processing the leaf
      chain = [];
      chainIsDynamic = false;
    }
  }
}

export function* check_mismatch_notes(logic, game) {
  // skip this if notes aren't loaded
  if (!game.notes.length) {
    return;
  }

  for (const g of logic.groups) {
    let prev_addaddress = false;
    for (const req of g) {
      // oxlint-disable-next-line no-unused-vars
      const lastreport = null;
      if (!prev_addaddress) {
        for (const operand of [req.lhs, req.rhs]) {
          if (!operand?.type?.addr) {
            continue;
          }
          const note = game.notes.get(operand.value);
          if (!note) {
            continue;
          }

          // if the note size info is unknown, give up I guess
          if (
            note.type &&
            operand.size &&
            !PartialAccess.has(operand.size) &&
            operand.size !== note.type
          ) {
            yield new Issue(
              LogicNoteFeedback.TYPE_MISMATCH,
              req,
              <ul>
                <li>
                  Accessing <code>{toDisplayHex(operand.value)}</code> as{" "}
                  <code>{operand.size.name}</code>
                </li>
                <li>
                  Matching code note at <code>{toDisplayHex(note.addr)}</code> is marked as{" "}
                  <code>{note.type.name}</code>
                </li>
              </ul>,
            );
          }
        }
      }
      prev_addaddress = req.flag === ReqFlag.ADDADDRESS;
    }
  }
}

const INFERRED_POINTER_DETAIL =
  "This note is interpreted as a pointer because of its plus-prefixed fields. If it describes adjacent data instead, use inline array/struct notation.";

export function* check_pointers(logic, game) {
  // check for pointer comparisons against a value that is non-zero
  for (const g of logic.groups) {
    for (const req of g) {
      if (!req.lhs?.type?.addr) {
        continue;
      }
      const note = game.notes.get(req.lhs.value);
      if (!note) {
        continue;
      }

      if (
        note.isProbablePointer() &&
        req.isComparisonOperator() &&
        req.rhs.type === ReqType.VALUE &&
        req.rhs.value !== 0
      ) {
        const detail = note.isInferredPointer() ? (
          <ul>
            <li>{INFERRED_POINTER_DETAIL}</li>
          </ul>
        ) : null;
        yield new Issue(LogicNoteFeedback.POINTER_COMPARISON, req, detail);
      }
    }
  }
}

// oxlint-disable-next-line no-unused-vars
function* check_missing_enum(logic, game) {
  for (const g of logic.groups) {
    for (const [ri, req] of g.entries()) {
      if (ri > 0 && g[ri - 1].flag === ReqFlag.ADDADDRESS) {
        continue;
      }
      const creq = req.canonicalize();

      if (creq.lhs.type.addr && creq.rhs && creq.rhs.type === ReqType.VALUE) {
        for (const note of game.notes) {
          if (note.contains(creq.lhs.value) && note.enum) {
            let found = false;
            enumloop: for (const e of note.enum) {
              if (e.value === creq.rhs.value) {
                found = true;
                break enumloop;
              }
            }

            if (!found) {
              yield new Issue(
                LogicNoteFeedback.MISSING_ENUMERATION,
                req,
                <ul>
                  <li>
                    Enumeration <code>0x{creq.rhs.value.toString(16).padStart(2, "0")}</code> not
                    found for note at address <code>{toDisplayHex(creq.lhs.value)}</code>
                  </li>
                </ul>,
              );
            }
          }
        }
      }
    }
  }
}

export const LOGIC_NOTE_TESTS = [
  check_missing_notes,
  check_mismatch_notes,
  check_pointers,
  //	check_missing_enum,
];

export function* get_rp_notes_issues(logic, where, game) {
  for (const g of logic.groups) {
    let prev_addaddress = false;
    for (const req of g) {
      let lastreport = null;
      for (const operand of [req.lhs, req.rhs]) {
        if (!operand || !operand.type || !operand.type.addr) {
          continue;
        }
        const note = game.notes.get(operand.value);

        if (!prev_addaddress && !note) {
          if (lastreport === operand.value) {
            continue;
          }
          yield new Issue(
            LogicNoteFeedback.MISSING_NOTE_RP,
            null,
            <ul>
              <li>
                Missing note for {where}: <code>{toDisplayHex(operand.value)}</code>
              </li>
            </ul>,
          );
          lastreport = operand.value;
        }

        if (!prev_addaddress && note) {
          // if the note size info is unknown, give up I guess
          if (
            note.type &&
            operand.size &&
            !PartialAccess.has(operand.size) &&
            operand.size !== note.type
          ) {
            yield new Issue(
              LogicNoteFeedback.TYPE_MISMATCH,
              req,
              <ul>
                <li>
                  Accessing <code>{toDisplayHex(operand.value)}</code> in {where} as{" "}
                  <code>{operand.size.name}</code>
                </li>
                <li>
                  Matching code note at <code>{toDisplayHex(note.addr)}</code> is marked as{" "}
                  <code>{note.type.name}</code>
                </li>
                <ul>
                  <li>
                    Correct accessor should be:{" "}
                    <code>
                      {note.type.prefix}
                      {note.addr.toString(16).padStart(8, "0")}
                    </code>
                  </li>
                </ul>
              </ul>,
            );
          }
        }
      }
      prev_addaddress = req.flag === ReqFlag.ADDADDRESS;
    }
  }
}
