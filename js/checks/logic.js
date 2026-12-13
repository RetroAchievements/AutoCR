import { PAUSERESET, ReqFlag, ReqType, ReqAddrType, ReqOperand, Requirement } from "../logic";
import { FeedbackSeverity, Issue } from "./issue";
import { LOGIC_NOTE_TESTS } from "./logic-notes";

export const LogicFeedback = Object.freeze({
  BAD_CHAIN: {
    type: "logic",
    severity: FeedbackSeverity.ERROR,
    desc: "The last requirement of a group cannot have a chaining flag.",
    ref: [],
  },
  ONE_CONDITION: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "One-condition achievements are dangerous and should be avoided.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/tips-and-tricks.html#achievement-creation-tips",
    ],
  },
  MISSING_DELTA: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "Logic must contain a Delta to isolate the specific moment that an asset should trigger.",
    ref: ["https://docs.retroachievements.org/developer-docs/delta-values.html"],
  },
  IMPROPER_DELTA: {
    type: "logic",
    severity: FeedbackSeverity.WARN,
    desc: "Proper use of Delta can help identify the precise moment that an asset should trigger.",
    ref: ["https://docs.retroachievements.org/developer-docs/delta-values.html"],
  },
  BAD_PRIOR: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "Questionable use of Prior. See below for more information.",
    ref: ["https://docs.retroachievements.org/developer-docs/prior-values.html"],
  },
  COMMON_ALT: {
    type: "logic",
    severity: FeedbackSeverity.WARN,
    desc: "If every alt group contains the same bit of logic in common, it can be refactored back into the Core group.",
    ref: [],
  },
  STALE_ADDADDRESS: {
    type: "logic",
    severity: FeedbackSeverity.INFO,
    desc: "Stale references with AddAddress can be dangerous. Use caution when reading a pointer from the previous frame (AddAddress + Delta).",
    ref: [
      "https://docs.retroachievements.org/developer-docs/flags/addaddress.html#using-delta-with-chained-pointers",
    ],
  },
  NEGATIVE_OFFSET: {
    type: "logic",
    severity: FeedbackSeverity.WARN,
    desc: "Negative pointer offsets are wrong in the vast majority of cases.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/flags/addaddress.html#calculating-your-offset",
    ],
  },
  BAD_REGION_LOGIC: {
    type: "logic",
    severity: FeedbackSeverity.ERROR,
    desc: "Some memory regions are unsafe, redundant, or should not otherwise be used for achievement logic.",
    ref: ["https://docs.retroachievements.org/developer-docs/console-specific-tips.html"],
  },
  SOURCE_MOD_MEASURED: {
    type: "logic",
    severity: FeedbackSeverity.ERROR,
    desc: "Placing a source modification on a Measured requirement can cause faulty values in older versions of RetroArch (pre-1.10.1).",
    ref: ["https://discord.com/channels/310192285306454017/386068797921951755/1247501391908307027"],
  },
  PAUSELOCK_NO_RESET: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "PauseLocks require a reset, either via ResetNextIf, or a ResetIf in another group.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/flags/pauseif.html#pauseif-with-hit-counts",
    ],
  },
  HIT_NO_RESET: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "Hit counts require a reset, either via ResetIf or ResetNextIf.",
    ref: ["https://docs.retroachievements.org/developer-docs/hit-counts.html"],
  },
  USELESS_ANDNEXT: {
    type: "logic",
    severity: FeedbackSeverity.WARN,
    desc: "Combining requirements with AND is the default behavior. Useless AndNext flags should be removed.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/andnext-ornext.html"],
  },
  USELESS_ALT: {
    type: "logic",
    severity: FeedbackSeverity.ERROR,
    desc: "A Reset-only Alt group is considered satisfied, making all other Alt groups useless.",
    ref: [],
  },
  UUO_RESET: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "ResetIf should only be used with requirements containing hit targets.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/resetif.html"],
  },
  UUO_RNI: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "ResetNextIf should only be used with requirements containing hit targets, and must be placed immediately before the requirement with the hit target.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/resetnextif.html"],
  },
  UUO_PAUSE: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "PauseIf should only be used with requirements containing hit targets.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/pauseif.html"],
  },
  UUO_TRIGGER: {
    type: "logic",
    severity: FeedbackSeverity.WARN,
    desc: "Trigger is used to show a challenge indicator whenever all non-Trigger conditions are satisfied.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/trigger.html"],
  },
  ADDHITS_WITHOUT_TARGET: {
    type: "logic",
    severity: FeedbackSeverity.ERROR,
    desc: "AddHits in a chain should end in a hit target. Without a hit target, AddHits does nothing.",
    ref: [],
  },
  PAUSING_MEASURED: {
    type: "logic",
    severity: FeedbackSeverity.PASS,
    desc: "PauseIf should only be used with requirements containing hit targets, unless being used to freeze updates to a Measured requirement.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/measured.html#measured"],
  },
  RESET_HITCOUNT_1: {
    type: "logic",
    severity: FeedbackSeverity.WARN,
    desc: "A ResetIf or ResetNextIf with a hitcount of 1 does not require a hitcount. The hitcount can be safely removed.",
    ref: ["https://docs.retroachievements.org/developer-docs/flags/resetif.html"],
  },
  USELESS_ADDSUB: {
    type: "logic",
    severity: FeedbackSeverity.FAIL,
    desc: "Using AddSource and SubSource is better supported in old emulators, and should be preferred where possible.",
    ref: [
      "https://docs.retroachievements.org/developer-docs/flags/addsource.html",
      "https://docs.retroachievements.org/developer-docs/flags/subsource.html",
    ],
  },
  UNSATISFIABLE: {
    type: "logic",
    severity: FeedbackSeverity.ERROR,
    desc: "Requirement can never be satisfied (always-false).",
    ref: [],
  },
  UNNECESSARY: {
    type: "logic",
    severity: FeedbackSeverity.INFO,
    desc: "Requirement will always be satisfied (always-true).",
    ref: [],
  },
});

function invert_req(req) {
  const copy = req.clone();
  if (copy.flag === ReqFlag.ANDNEXT) {
    copy.flag = ReqFlag.ORNEXT;
  } else if (copy.flag === ReqFlag.ORNEXT) {
    copy.flag = ReqFlag.ANDNEXT;
  }
  copy.reverseComparison();
  return copy;
}

function invert_chain(group, ri) {
  const target = invert_req(group[ri]);
  target.flag = null;
  target.hits = 0;

  let res = target.toMarkdown();
  for (let i = ri - 1; i >= 0; i--) {
    if (group[i].isTerminating()) {
      break;
    }
    res = invert_req(group[i]).toMarkdown() + "\n" + res;
  }
  return res;
}

function* check_deltas(logic) {
  const DELTA_FEEDBACK = (
    <ul>
      <li>
        <a href="https://docs.retroachievements.org/developer-docs/why-delta.html">
          Why should all achievements use Deltas?
        </a>
      </li>
      <li>Appropriate use of Delta includes all of the following conditions:</li>
      <ul>
        <li>
          There should be a <code>Delta</code> that is not part of <code>ResetIf</code>,{" "}
          <code>ResetNextIf</code>, or <code>PauseIf</code>.
        </li>
        <li>
          ...on a memory address for which there is a corresponding <code>Mem</code> constraint on
          the same address.
        </li>
        <li>
          ...in the core group or in <strong>all</strong> alt groups. There should be no way for the
          achievement to be triggered without a <code>Delta</code> being involved in some way.
        </li>
      </ul>
    </ul>
  );

  if (!logic.getOperands().some((x) => x.type === ReqType.DELTA)) {
    yield new Issue(LogicFeedback.MISSING_DELTA, null, DELTA_FEEDBACK);
    return;
  }

  const corememset = new Set();
  let _prefix = "";
  for (const req of logic.groups[0]) {
    if (req.flag === ReqFlag.ADDADDRESS) {
      _prefix += req.lhs.toString() + (!req.rhs ? "" : req.op + req.rhs.toString()) + ":";
    } else {
      if (req.lhs && req.lhs.type.addr === ReqAddrType.CURRENT) {
        corememset.add(_prefix + req.lhs.toString());
      }
      if (req.rhs && req.rhs.type.addr === ReqAddrType.CURRENT) {
        corememset.add(_prefix + req.rhs.toString());
      }
      _prefix = "";
    }
  }

  const core_unmatched_delta_set = new Set();
  const delta_groups = logic.groups.map((g, gi) => {
    // If the group contains an always-false condition, it can never trigger.
    // Therefore, it doesn't need a delta. Consider it "valid" for this check.
    if (g.some((req) => req.isAlwaysFalse())) {
      return true;
    }

    let has_delta = false;
    let _prefix = "";

    const memset = new Set(corememset);
    for (const req of g) {
      if (req.flag === ReqFlag.ADDADDRESS) {
        _prefix += req.lhs.toString() + (!req.rhs ? "" : req.op + req.rhs.toString()) + ":";
      } else {
        if (req.lhs && req.lhs.type.addr === ReqAddrType.CURRENT) {
          memset.add(_prefix + req.lhs.toString());
        }
        if (req.rhs && req.rhs.type.addr === ReqAddrType.CURRENT) {
          memset.add(_prefix + req.rhs.toString());
        }
        _prefix = "";
      }
    }

    _prefix = "";
    for (const req of g) {
      if (req.flag === ReqFlag.ADDADDRESS) {
        _prefix += req.lhs.toString() + (!req.rhs ? "" : req.op + req.rhs.toString()) + ":";
      } else {
        // a delta only counts if it has a matching mem value
        for (const op of [req.lhs, req.rhs]) {
          if (op && op.type === ReqType.DELTA) {
            const delta_has_mem = memset.has(_prefix + op.toString());
            has_delta ||= delta_has_mem;

            if (!delta_has_mem && gi === 0) {
              core_unmatched_delta_set.add(_prefix + op.toString());
            }
          }
        }
        _prefix = "";
      }

      if (req.isTerminating()) {
        // this is the end of a chain that contained a delta and wasnt a reset or pause
        if (has_delta && !PAUSERESET.has(req.flag)) {
          return true;
        }
        has_delta = false;
      }
    }
    return false;
  });

  // either the core group must have the valid mem/delta check, or *all* alt groups
  if (delta_groups[0] || (delta_groups.length > 1 && delta_groups.slice(1).every(Boolean))) {
    return;
  }

  // At this point, delta_groups[0] could be "wrongfully" tagged as false in the case the core holds a delta that is
  //  matched by a Mem in each alt (but not in core)
  for (const core_unmatched_delta of core_unmatched_delta_set) {
    const mem_groups = logic.groups.slice(1).map((g, gi) => {
      // If the group contains an always-false condition, it can never trigger.
      // Therefore, it doesn't need a mem matching this delta from the core
      if (g.some((req) => req.isAlwaysFalse())) {
        return true;
      }

      let _prefix = "";
      for (const req of g) {
        if (req.flag === ReqFlag.ADDADDRESS) {
          _prefix += req.lhs.toString() + (!req.rhs ? "" : req.op + req.rhs.toString()) + ":";
        } else {
          for (const op of [req.lhs, req.rhs]) {
            if (op && op.type === ReqType.MEM && core_unmatched_delta === _prefix + op.toString()) {
              return true;
            }
          }
          _prefix = "";
        }
      }
      return false;
    });

    // We only need one delta in core that is matched by a mem in all alts
    if (mem_groups.length > 0 && mem_groups.every(Boolean)) {
      return;
    }
  }

  // we know there's an issue
  yield new Issue(LogicFeedback.IMPROPER_DELTA, null, DELTA_FEEDBACK);
}

function* check_valid_offsets(logic) {
  for (const g of logic.groups) {
    let isOffset = false;
    for (const req of g) {
      if (isOffset) {
        for (const op of [req.lhs, req.rhs]) {
          if (op && op.type.addr && op.value >= 0x80000000) {
            yield new Issue(LogicFeedback.NEGATIVE_OFFSET, req);
          }
        }
      }
      isOffset = req.flag === ReqFlag.ADDADDRESS;
    }
  }
}

function* check_priors(logic) {
  for (const g of logic.groups) {
    for (const a of g) {
      if (ReqOperand.sameValue(a.lhs, a.rhs) && a.op === "!=") {
        const _a = a.canonicalize();
        if (_a.lhs.type.addr === ReqAddrType.CURRENT && _a.rhs.type === ReqType.PRIOR) {
          yield new Issue(
            LogicFeedback.BAD_PRIOR,
            a,
            <ul>
              <li>
                A memory value will always be not-equal to its prior, unless the value has never
                changed.
              </li>
              <li>
                This requirement most likely does not accomplish anything and is probably safe to
                remove.
              </li>
            </ul>,
          );
        }
      }
    }

    for (const [ai, a] of g.entries()) {
      const _a = a.canonicalize();
      if (_a.op === "!=" && _a.lhs.type === ReqType.PRIOR && !_a.rhs.type.addr) {
        for (const [bi, b] of g.entries()) {
          if (ai !== bi) {
            const _b = b.canonicalize();
            if (_b.op === "=" && _b.lhs.type.addr === ReqAddrType.CURRENT && !_b.rhs.type.addr) {
              if (ReqOperand.equals(_a.rhs, _b.rhs) && ReqOperand.sameValue(_a.lhs, _b.lhs)) {
                yield new Issue(
                  LogicFeedback.BAD_PRIOR,
                  a,
                  <ul>
                    <li>
                      The prior comparison will always be true when{" "}
                      <code>{b.toAnnotatedString()}</code>, unless the value has never changed.
                    </li>
                    <li>
                      This requirement most likely does not accomplish anything and is probably safe
                      to remove.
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
}

function* check_bad_chains(logic) {
  for (const g of logic.groups) {
    const last = g.at(-1);
    if (last && last.flag && last.flag.chain) {
      yield new Issue(LogicFeedback.BAD_CHAIN, last);
    }
  }
}

function* check_stale_addaddress(logic) {
  for (const g of logic.groups) {
    for (const req of g) {
      // using AddAddress with Delta/Prior is dangerous
      if (
        req.flag === ReqFlag.ADDADDRESS &&
        [ReqType.DELTA, ReqType.PRIOR].includes(req.lhs.type)
      ) {
        yield new Issue(LogicFeedback.STALE_ADDADDRESS, req);
      }
    }
  }
}

function* check_oca(logic) {
  if (!logic.value && logic.getMemoryLookups().size <= 1) {
    yield new Issue(
      LogicFeedback.ONE_CONDITION,
      null,
      <ul>
        <li>
          Trigger logic should make use of, at minimum, two different memory requirements to avoid
          misfires.
        </li>
        <li>
          <code>Mem 0xADDR</code> and <code>Delta 0xADDR</code> are considered to be one memory
          requirement.
        </li>
      </ul>,
    );
  }
}

function* check_pauselocks(logic) {
  const groups_with_reset = new Set();
  for (const [gi, g] of logic.groups.entries()) {
    for (const req of g) {
      if (req.flag === ReqFlag.RESETIF) {
        groups_with_reset.add(gi);
      }
    }
  }

  for (const [gi, g] of logic.groups.entries()) {
    reqloop: for (const [ri, req] of g.entries()) {
      // this is a pauselock
      if (req.hits > 0 && req.flag === ReqFlag.PAUSEIF) {
        for (let i = ri - 1; i >= 0; i--) {
          if (g[i].flag === ReqFlag.RESETNEXTIF) {
            continue reqloop;
          }
          if (g[i].isTerminating()) {
            break;
          }
        }

        // no RNI found, so if there isn't an alt reset, that's a problem
        if (groups_with_reset.difference(new Set([gi])).size === 0) {
          yield new Issue(LogicFeedback.PAUSELOCK_NO_RESET, req);
        }
      }
    }
  }
}

function* check_uncleared_hits(logic) {
  // value groups don't require resets
  if (logic.value) {
    return;
  }

  let has_resetif = false;
  resetifloop: for (const g of logic.groups) {
    for (const req of g) {
      if (req.flag === ReqFlag.RESETIF) {
        has_resetif = true;
        break resetifloop;
      }
    }
  }

  for (const g of logic.groups) {
    reqloop: for (const [ri, req] of g.entries()) {
      // a reset with hits is still a reset, and a pause with hits is a pauselock
      if (req.hits > 0 && req.flag !== ReqFlag.RESETIF && req.flag !== ReqFlag.PAUSEIF) {
        for (let i = ri - 1; i >= 0; i--) {
          if (g[i].flag === ReqFlag.RESETNEXTIF) {
            continue reqloop;
          }
          if (g[i].isTerminating()) {
            break;
          }
        }

        // no RNI found, so if there isn't a reset, that's a problem
        if (!has_resetif) {
          yield new Issue(LogicFeedback.HIT_NO_RESET, req);
        }
      }
    }
  }
}

function* check_uuo_andnext(logic) {
  for (const g of logic.groups) {
    let andnext_chain = [],
      valid = false;
    for (const req of g) {
      // add all AndNexts to a chain
      if (req.flag === ReqFlag.ANDNEXT) {
        andnext_chain.push(req);
      }
      // if there's an OrNext flag, I'm just going to let this go
      if (req.flag === ReqFlag.ORNEXT) {
        valid = true;
      }
      // if there are hitcounts *anywhere* in this chain, valid
      if (req.hits !== 0) {
        valid = true;
      }

      if (req.isTerminating()) {
        // if the chain terminates at any actual flag, valid
        if (req.flag || req.hits > 0) {
          valid = true;
        }

        if (andnext_chain.length && !valid) {
          for (const andreq of andnext_chain) {
            yield new Issue(LogicFeedback.USELESS_ANDNEXT, andreq);
          }
        }
        andnext_chain = [];
        valid = false;
      }
    }
  }
}

function* check_uuo_pause(logic) {
  let has_hits = false;
  hitloop: for (const g of logic.groups) {
    for (const req of g) {
      if (req.hits > 0) {
        has_hits = true;
        break hitloop;
      }
    }
  }

  for (const g of logic.groups) {
    const group_flags = new Set(g.map((x) => x.flag));
    for (const [ri, req] of g.entries()) {
      if (req.flag === ReqFlag.PAUSEIF && !has_hits) {
        // if the group has a Measured flag, give a slightly different warning
        if (group_flags.has(ReqFlag.MEASURED) || group_flags.has(ReqFlag.MEASUREDP)) {
          yield new Issue(LogicFeedback.PAUSING_MEASURED, req);
        }

        // pause in a value group can freeze the reported value, and therefore is fine
        else if (!logic.value) {
          yield new Issue(
            LogicFeedback.UUO_PAUSE,
            req,
            <ul>
              <li>Automated recommended change:</li>
              <pre>
                <code>{invert_chain(g, ri)}</code>
              </pre>
            </ul>,
          );
        }
      }
    }
  }
}

function* check_uuo_reset(logic) {
  let has_hits = false;
  hitloop: for (const g of logic.groups) {
    for (const req of g) {
      if (req.hits > 0) {
        has_hits = true;
        break hitloop;
      }
    }
  }

  for (const g of logic.groups) {
    const group_flags = new Set(g.map((x) => x.flag));
    for (const [ri, req] of g.entries()) {
      if (req.flag === ReqFlag.RESETIF && !has_hits) {
        // ResetIf with a measured should be fine in a value
        if (
          !logic.value ||
          group_flags.has(ReqFlag.MEASURED) ||
          group_flags.has(ReqFlag.MEASUREDP)
        ) {
          yield new Issue(
            LogicFeedback.UUO_RESET,
            req,
            <ul>
              <li>Automated recommended change:</li>
              <pre>
                <code>{invert_chain(g, ri)}</code>
              </pre>
            </ul>,
          );
        }
      }
    }
  }
}

function* check_reset_with_hits(logic) {
  for (const g of logic.groups) {
    let has_addhits = false;
    for (const req of g) {
      if (!has_addhits && req.flag === ReqFlag.RESETIF && req.hits === 1) {
        yield new Issue(LogicFeedback.RESET_HITCOUNT_1, req);
      }

      if (req.flag === ReqFlag.ADDHITS) {
        has_addhits = true;
      } else if (!req.flag || !req.flag.chain) {
        has_addhits = false;
      }
    }
  }
}

function* check_uuo_resetnextif(logic) {
  for (const g of logic.groups) {
    for (const [ri, req] of g.entries()) {
      if (req.flag === ReqFlag.RESETNEXTIF) {
        for (let i = ri + 1; i < g.length; i++) {
          // if the requirement has hits, RNI is valid
          if (g[i].hits > 0) {
            break;
          }

          // if this is a combining flag like AddAddress or AndNext, the chain continues
          if (!g[i].isTerminating()) {
            continue;
          }

          // ResetNextIf with any Add/SubHits should always be valid
          if ([ReqFlag.ADDHITS, ReqFlag.SUBHITS].includes(g[i].flag)) {
            break;
          }

          // ResetNextIf with a measured should be fine in a value
          if (logic.value && [ReqFlag.MEASURED, ReqFlag.MEASUREDP].includes(g[i].flag)) {
            break;
          }

          // RNI(1+)->PauseIf(0) is `Pause Until`
          // ref: https://docs.retroachievements.org/developer-docs/achievement-templates.html#pause-until-using-pauseif-to-prevent-achievement-processing-until-some-condition-is-met
          if (req.hits > 0 && g[i].flag === ReqFlag.PAUSEIF) {
            break;
          }

          // otherwise, RNI was not valid
          yield new Issue(LogicFeedback.UUO_RNI, req);
          break;
        }
      }
    }
  }
}

function* check_uuo_addhits(logic) {
  for (const g of logic.groups) {
    let has_addhits = false;
    for (const req of g) {
      has_addhits ||= req.flag === ReqFlag.ADDHITS || req.flag === ReqFlag.SUBHITS;
      if (!req.flag || !req.flag.chain) {
        if (!logic.value && has_addhits && req.hits === 0) {
          yield new Issue(LogicFeedback.ADDHITS_WITHOUT_TARGET, req);
        }
        has_addhits = false;
      }
    }
  }
}

// oxlint-disable-next-line no-unused-vars
function* check_source_mod_measured(logic) {
  if (!logic.value) {
    return;
  }
  for (const group of logic.groups) {
    for (const [ri, req] of group.entries()) {
      if (req.flag === ReqFlag.MEASURED && req.isModifyingOperator()) {
        const reqclone = req.clone();
        reqclone.flag = ReqFlag.ADDSOURCE;
        let fixed = reqclone.toMarkdown() + "\n" + Requirement.fromString("M:0").toMarkdown();

        for (let i = ri - 1; i >= 0; i--) {
          if (group[i].isTerminating()) {
            break;
          }
          fixed = group[i].toMarkdown() + "\n" + fixed;
        }

        yield new Issue(
          LogicFeedback.SOURCE_MOD_MEASURED,
          req,
          <ul>
            <li>
              This can be fixed by using <code>AddSource</code> to add to a{" "}
              <code>Measured Val 0</code>
            </li>
            <pre>
              <code>{fixed}</code>
            </pre>
          </ul>,
        );
      }
    }
  }
}

const BASIC_LOGIC_TESTS = [
  ...LOGIC_NOTE_TESTS,
  check_valid_offsets,
  check_bad_chains,
  check_priors,
  check_stale_addaddress,
  check_uncleared_hits,
  check_uuo_andnext,
  check_pauselocks,
  check_uuo_pause,
  check_uuo_reset,
  check_reset_with_hits,
  check_uuo_resetnextif,
  check_uuo_addhits,
];

export const LOGIC_TESTS = [].concat([check_deltas, check_oca], BASIC_LOGIC_TESTS);

// Leaderboard component tags in check order.
export const LEADERBOARD_TESTS = {
  STA: LOGIC_TESTS,
  CAN: BASIC_LOGIC_TESTS,
  SUB: BASIC_LOGIC_TESTS,
  VAL: BASIC_LOGIC_TESTS,
};
