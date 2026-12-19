/* oxlint-disable react/static-components */
/** @import { ReactNode } from "react" */
/** @import { ChangeEvent } from "react" */
/** @import { ChainPart } from "../achievements" */
/** @import { Issue } from "../checks/issue" */
/** @import { IssueGroup } from "../feedback" */
/** @import { LogicStats as LogicStatsType } from "../stats" */
/** @import { Logic, Requirement, ReqOperand } from "../logic" */
import { useState, Fragment } from "react";
import { FeedbackSeverity } from "../checks/issue";
import { ReqFlag, ConditionFormatter, ReqType } from "../logic";
import { copy_to_clipboard, KeywordList } from "./shared";
import { game } from "./state";
import { TooltipManager } from "./tooltip";
import { uniqueId } from "../unique-id";

/**
 * @param {{
 *   operand: ReqOperand | null,
 *   skipNote?: boolean,
 *   chainInfo?: ChainPart[],
 *   showAliases?: boolean,
 *   contextOperand?: ReqOperand | null,
 *   group?: Requirement[] | null,
 *   rowIndex?: number,
 * }} props
 */
function OperandCells({
  operand,
  skipNote = false,
  chainInfo = /** @type {ChainPart[]} */ ([]),
  showAliases = false,
  contextOperand = /** @type {ReqOperand | null} */ (null),
  group = null,
  rowIndex = -1,
}) {
  function OperandValue() {
    if (operand == null) {
      return null;
    }

    // 0. RECALL TYPE
    if (operand.type.name === "Recall") {
      return <span className="recall-val">{operand.toString()}</span>;
    }

    // 1. MEMORY TYPE
    if (operand.isMemory()) {
      const addr = operand.value;
      /** @type {ReactNode} */
      let displayValue = null;
      if (showAliases) {
        const alias = ConditionFormatter.resolveAlias(addr, group, rowIndex, game.notes, null);
        if (alias) {
          // Set title to full alias so hover shows full text if truncated
          displayValue = (
            <span className="alias" title={`${alias} (0x${addr.toString(16)})`}>
              {alias}
            </span>
          );
        }
      }

      if (!displayValue) {
        /** @type {ReactNode} */
        let memaddr = operand.toValueString();
        if (chainInfo.length) {
          memaddr = (
            <Fragment>
              <span className="AddAddressIndicator">[+</span>
              {memaddr}
              <span className="AddAddressIndicator">]</span>
            </Fragment>
          );
        }
        displayValue = memaddr;
      }

      const note_text = game.notes.get_text(addr, chainInfo);

      if (!skipNote && note_text) {
        return (
          <span
            className="tooltip"
            onMouseEnter={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              TooltipManager.show(<pre>{note_text}</pre>, rect);
            }}
            onMouseLeave={() => TooltipManager.startHide()}
          >
            {displayValue}
          </span>
        );
      } else {
        return displayValue;
      }
    }

    // 2. VALUE / FLOAT TYPE
    else {
      // Only try enum lookup if value exists
      if (
        showAliases &&
        contextOperand &&
        contextOperand.type.addr &&
        operand.value !== undefined &&
        operand.value !== null
      ) {
        const enumLabel = ConditionFormatter.resolveEnum(
          operand.value,
          contextOperand.value,
          contextOperand.size,
          game.notes,
          chainInfo,
        );

        if (enumLabel) {
          let rawVal = "";
          if (operand.type === ReqType.FLOAT) {
            rawVal = Number(operand.value).toFixed(1);
          } else if (typeof operand.value === "number") {
            rawVal = `0x${operand.value.toString(16)}`;
          } else {
            rawVal = operand.value;
          }

          // Apply alias class here too just in case enums get super long
          return (
            <span className="enum-label alias" title={`${operand.value} (${rawVal})`}>
              {enumLabel}
            </span>
          );
        }
      }

      // Standard Display
      if (operand.type === ReqType.FLOAT) {
        return <span className="float-val">{operand.value}</span>;
      }

      // Final fallback for integers/strings
      const valStr =
        operand.value !== undefined && operand.value !== null ? operand.value.toString() : "";
      const valHex =
        typeof operand.value === "number" ? operand.value.toString(16).padStart(8, "0") : "";

      return (
        <>
          <span className="in-dec">{valStr}</span>
          {valHex && <span className="in-hex">0x{valHex}</span>}
        </>
      );
    }
  }

  return (
    <>
      <td>{operand ? operand.type.name : ""}</td>
      <td>{operand && operand.size ? operand.size.name : ""}</td>
      <td>
        <OperandValue />
      </td>
    </>
  );
}

/**
 * @param {{
 *   group: Requirement[],
 *   gi: number,
 *   logic: Logic,
 *   issues: Issue[],
 *   showAliases: boolean,
 *   collapseAddAddress: boolean,
 * }} props
 */
function LogicGroup({ group, gi, logic, issues, showAliases, collapseAddAddress }) {
  let header = gi === 0 ? "Core Group" : `Alt Group ${gi}`;
  if (logic.value) {
    header = `Value Group ${gi + 1}`;
  }

  /** @type {ChainPart[]} */
  let chain_context = [];

  return (
    <>
      <tr className="group-hdr header">
        <td colSpan={10}>{header}</td>
      </tr>
      <tr className="col-hdr header">
        <td>id</td>
        <td>Flag</td>
        <td>Type</td>
        <td>Size</td>
        <td>Mem/Val</td>
        <td>Cmp/Op</td>
        <td>Type</td>
        <td>Size</td>
        <td>Mem/Val</td>
        <td>Hits</td>
      </tr>
      {[...group.entries()].map(([ri, req]) => {
        const match = [...issues.entries()].filter(([_, issue]) => issue.target === req);
        const isAddAddress = req.flag === ReqFlag.ADDADDRESS;

        const operand_chain_context_for_this_row = [...chain_context];

        // Calculate context for the NEXT row, even if this one is hidden
        if (isAddAddress) {
          // If starting a chain with an address that lacks a code note, assume Array Indexing (Index + Base).
          // Do not add the Index to the chain context, so the Base (next line) resolves as a direct address.
          const isArrayIndexing =
            chain_context.length === 0 &&
            (!req.lhs.isMemory() ||
              !ConditionFormatter.getEffectiveNote(game.notes, req.lhs.value));

          if (!isArrayIndexing) {
            if (req.lhs.isMemory()) {
              chain_context.push({
                type: chain_context.length === 0 ? "base" : "offset",
                value: req.lhs.value,
              });
            }
            if (req.rhs?.isMemory()) {
              chain_context.push({ type: "offset", value: req.rhs.value });
            }
          }
        } else {
          chain_context = [];
        }

        // If collapsed, do not render the row at all.
        // This ensures CSS nth-child striping works correctly on visible rows.
        if (collapseAddAddress && isAddAddress) {
          return null;
        }

        const flagClass = req.flag ? "flag-" + req.flag.name.replaceAll(/\s+/g, "") : "";

        return (
          <tr
            className={`${match.some(([_, issue]) => issue.severity >= FeedbackSeverity.FAIL) ? "warn" : ""} ${flagClass}`}
            id={req.toRefString()}
            key={`g${gi}-r${ri}`}
          >
            <td>
              {ri + 1}{" "}
              {match.map(([ndx, _]) => (
                <Fragment key={ndx}>
                  {" "}
                  <sup key={ndx}>(#{ndx + 1})</sup>
                </Fragment>
              ))}
            </td>
            <td>{req.flag ? req.flag.name : ""}</td>

            {/* LHS: Pass group/rowIndex for pointer resolving */}
            <OperandCells
              chainInfo={operand_chain_context_for_this_row}
              group={group}
              operand={req.lhs}
              rowIndex={ri}
              showAliases={showAliases}
              skipNote={false}
            />

            <td>{req.op ? req.op : ""}</td>

            {/* RHS: Pass contextOperand (LHS) for Enum resolution */}
            <OperandCells
              chainInfo={operand_chain_context_for_this_row}
              contextOperand={req.lhs}
              group={group}
              operand={req.rhs}
              rowIndex={ri}
              showAliases={showAliases}
              skipNote={false}
            />

            <td data-hits={req.hits}>{req.hasHits() ? `(${req.hits})` : ""}</td>
          </tr>
        );
      })}
    </>
  );
}

/**
 * @param {{
 *   logic: Logic,
 *   issues?: IssueGroup[],
 *   isHex?: boolean | null,
 *   toggleHex?: (() => void) | null,
 * }} props
 */
export function LogicTable({
  logic,
  issues = [],
  isHex = /** @type {boolean | null} */ (null),
  toggleHex = /** @type {(() => void) | null} */ (null),
}) {
  // Preferences
  // Uncontrolled mode fallback
  const [internalIsHex, setInternalIsHex] = useState(
    () => localStorage.getItem("pref-isHex") === "true",
  );
  const [collapseAddAddress, setCollapseAddAddress] = useState(
    () => localStorage.getItem("pref-collapseAddAddress") === "true",
  );
  const [showAliases, setShowAliases] = useState(
    () => localStorage.getItem("pref-showAliases") === "true",
  );

  // Determine effective hex state
  const effectiveIsHex = isHex !== null && isHex !== undefined ? isHex : internalIsHex;

  const flatIssues = issues.flat();
  const collapseID = "collapse-addaddress-" + uniqueId();
  const aliasID = "show-aliases-" + uniqueId();

  const handleToggleHex = () => {
    if (toggleHex) {
      toggleHex();
    } else {
      const newVal = !internalIsHex;
      setInternalIsHex(newVal);
      localStorage.setItem("pref-isHex", String(newVal));
    }
  };

  /** @param {ChangeEvent<HTMLInputElement>} e */
  const toggleCollapse = (e) => {
    const newVal = e.currentTarget.checked;
    setCollapseAddAddress(newVal);
    localStorage.setItem("pref-collapseAddAddress", String(newVal));
  };

  /** @param {ChangeEvent<HTMLInputElement>} e */
  const toggleAliases = (e) => {
    const newVal = e.currentTarget.checked;
    setShowAliases(newVal);
    localStorage.setItem("pref-showAliases", String(newVal));
  };

  return (
    <div className="logic-table">
      <table
        className={`${effectiveIsHex ? "show-hex" : ""} ${collapseAddAddress ? "collapse-addaddress" : ""}`}
      >
        <tbody>
          {[...logic.groups.entries()].map(([gi, g]) => {
            // Pass collapseAddAddress down to the group
            return (
              <LogicGroup
                collapseAddAddress={collapseAddAddress}
                gi={gi}
                group={g}
                issues={flatIssues}
                key={gi}
                logic={logic}
                showAliases={showAliases}
              />
            );
          })}
        </tbody>
      </table>
      <div className="logic-panel">
        <div style={{ display: "inline-block", marginRight: "10px" }}>
          <input
            checked={collapseAddAddress}
            id={collapseID}
            onChange={toggleCollapse}
            type="checkbox"
          ></input>
          <label htmlFor={collapseID}>Collapse AddAddress</label>
        </div>
        <div style={{ display: "inline-block", marginRight: "10px" }}>
          <input
            checked={showAliases}
            id={aliasID}
            onChange={toggleAliases}
            type="checkbox"
          ></input>
          <label htmlFor={aliasID}>Show Aliases</label>
        </div>
        <button onClick={handleToggleHex} type="button">
          Toggle Hex Values
        </button>
        <button onClick={() => copy_to_clipboard(logic.toMarkdown())} type="button">
          Copy Markdown
        </button>
      </div>
    </div>
  );
}

/** @param {{ logic: Logic, stats: LogicStatsType }} props */
export function LogicStats({ logic, stats }) {
  function LogicOnlyStats() {
    if (logic && logic.value) {
      return null;
    }
    return (
      <>
        <li>Requirements with hitcounts: {stats.hit_targets}</li>
        <ul>
          <li>
            <span title="a checkpoint hit is a hitcount of 1, which locks when satisfied">
              Checkpoint hits
            </span>
            : {stats.checkpoint_hits}
          </li>
        </ul>
        <li>Pauses and Resets</li>
        <ul>
          <li>
            <code>PauseIf</code>s: {stats.pause_ifs} ({stats.pause_locks}{" "}
            <span title="a PauseLock is a PauseIf with a hitcount">PauseLock</span>s)
          </li>
          <li>
            <code>ResetIf</code>s: {stats.reset_ifs} ({stats.reset_with_hits} with hits)
          </li>
        </ul>
      </>
    );
  }

  return (
    <ul>
      {/* Logic.fromString sets mem unless parsing threw. */}
      <li>Memory Length: {/** @type {string} */ (logic.mem).length} / 65535</li>
      <li>
        Group Count: {stats.group_count}{" "}
        {logic && logic.value ? `value groups` : `(1 Core + ${stats.alt_groups} Alts)`}
      </li>
      <li>Requirement Count: {stats.cond_count}</li>
      <ul>
        <li>Max Requirements Per Group: {stats.group_maxsize}</li>
        <li>
          <span title="A sequence of requirements linked by flags">Longest Chain</span>:{" "}
          {stats.max_chain}
        </li>
      </ul>
      <li>
        <span title="Number of unique lookups, including lookups with AddAddress">
          Memory Lookup Count
        </span>
        : {stats.memlookups.size}{" "}
        {logic && logic.value ? "" : stats.memlookups.size <= 1 ? "(possible OCA)" : ""}
      </li>
      <li>Logic Features</li>
      <ul>
        <li>
          {stats.deltas} <code>Delta</code>s, {stats.priors} <code>Prior</code>s
        </li>
        <li>
          Unique Flags: ({stats.unique_flags.size}){" "}
          <KeywordList list={[...stats.unique_flags].map((x) => x.name)} />
        </li>
        <li>
          Unique Mem Sizes: ({stats.unique_sizes.size}){" "}
          <KeywordList list={[...stats.unique_sizes].map((x) => x.name)} />
        </li>
        <li>
          Unique Comparisons: ({stats.unique_cmps.size}){" "}
          <KeywordList list={[...stats.unique_cmps]} />
        </li>
        <li>
          Source Modifications:{" "}
          {[...stats.source_modification.entries()]
            .filter(([_, c]) => c > 0)
            .map(([op, c], i) => (
              <Fragment key={op}>
                {i === 0 ? "" : ", "} <code>{op}</code> ({c})
              </Fragment>
            ))}
        </li>
      </ul>
      <LogicOnlyStats />
    </ul>
  );
}
