/* oxlint-disable react/static-components */
/** @import { CSSProperties, ReactNode } from "react" */
/** @import { Achievement, Leaderboard, LeaderboardTag } from "../achievements" */
/** @import { Requirement } from "../logic" */
import { useState, Fragment } from "react";
import { LogicExplainer } from "../explainer";
import { LogicTable, LogicStats } from "./logic-table";
import { copy_to_clipboard, AssetFeedback, SetBadge, LinkedAchievementBadge } from "./shared";
import { game } from "./state";

/** @param {{ title?: string, children: ReactNode }} props */
function CollapsibleExplainer({ title = "Logic Analysis", children }) {
  // Load state from localStorage, default to true if not set
  const [isOpen, setIsOpen] = useState(() => {
    const saved = localStorage.getItem("pref-showExplainer");
    return saved === null ? true : saved === "true";
  });

  const toggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);
    localStorage.setItem("pref-showExplainer", String(newState));
  };

  /** @type {CSSProperties} */
  const headerStyle = {
    padding: "10px",
    backgroundColor: "black",
    color: "white",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    userSelect: "none",
    borderRadius: isOpen ? "5px 5px 0 0" : "5px",
    fontWeight: "bold",
    transition: "border-radius 0.3s ease",
  };

  return (
    <div style={{ marginBottom: "20px" }}>
      <div onClick={toggle} style={headerStyle}>
        <span
          style={{
            marginRight: "10px",
            display: "inline-block",
            transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
            transition: "transform 0.3s ease",
          }}
        >
          ▶
        </span>
        {title}
      </div>
      <div className={`explainer-anim-wrapper ${isOpen ? "open" : ""}`}>
        <div className="explainer-anim-inner">
          <div
            className="explanation-container"
            style={{
              border: "1px solid #ccc",
              borderTop: "none",
              borderRadius: "0 0 5px 5px",
              margin: 0, // Override existing margin in CSS for explanation-container
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** @param {{ ach: Achievement }} props */
export function AchievementInfo({ ach }) {
  const feedback = ach.feedback;
  const feedback_targets = new Set(feedback.issues.flat().map((x) => x.target));

  const [isHex, setIsHex] = useState(() => localStorage.getItem("pref-isHex") === "true");
  const toggleHex = () => {
    const newVal = !isHex;
    setIsHex(newVal);
    localStorage.setItem("pref-isHex", String(newVal));
  };

  return (
    <>
      <div className="main-header">
        <LinkedAchievementBadge ach={ach} className="float-left" />
        <div>
          <button
            className="float-right"
            onClick={() => copy_to_clipboard(`[${ach.title}](${window.location})`)}
            type="button"
          >
            Copy Markdown Link
          </button>
        </div>
        <h2 id="asset-title">
          🏆 <span className={`${feedback_targets.has("title") ? "warn" : ""}`}>{ach.title}</span> (
          {ach.points})
        </h2>
        <div className="float-right">
          <em>{`[${[ach.state.name, ach.achtype].filter(Boolean).join(", ")}]`}</em>
        </div>
        <p id="asset-desc">
          <span className={`${feedback_targets.has("desc") ? "warn" : ""}`}>{ach.desc}</span>
        </p>
      </div>

      <CollapsibleExplainer title={`Logic Analysis for: ${ach.title}`}>
        <LogicExplanation groups={ach.logic.groups} showDecimal={!isHex} />
      </CollapsibleExplainer>

      <div className="data-table">
        <LogicTable
          isHex={isHex}
          issues={feedback.issues}
          logic={ach.logic}
          toggleHex={toggleHex}
        />
      </div>
      <div className="stats">
        <h1>Statistics</h1>
        <LogicStats logic={ach.logic} stats={feedback.stats} />
      </div>

      <AssetFeedback issues={feedback.issues} />
    </>
  );
}

/** @param {{ lb: Leaderboard }} props */
export function LeaderboardInfo({ lb }) {
  const feedback = lb.feedback;
  const feedback_targets = new Set(feedback.issues.flat().map((x) => x.target));

  const [isHex, setIsHex] = useState(() => localStorage.getItem("pref-isHex") === "true");
  const toggleHex = () => {
    const newVal = !isHex;
    setIsHex(newVal);
    localStorage.setItem("pref-isHex", String(newVal));
  };

  const COMPONENTS = ["START", "CANCEL", "SUBMIT", "VALUE"];

  // oxlint-disable-next-line unicorn/consistent-function-scoping
  function LeaderboardComponentStats() {
    /** @param {{ block: string }} props */
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    function SectionStats({ block }) {
      // Every COMPONENTS entry starts with a LeaderboardTag.
      const tag = /** @type {LeaderboardTag} */ (block.slice(0, 3));
      return (
        <Fragment>
          <h2>{block}</h2>
          <LogicStats logic={lb.components[tag]} stats={feedback.stats[tag]} />
        </Fragment>
      );
    }

    const [blockContents, setContents] = useState(<SectionStats block="START" />);
    return (
      <div>
        <div>
          {COMPONENTS.map((b) => (
            <button
              key={b}
              onClick={() => {
                setContents(<SectionStats block={b} />);
              }}
              type="button"
            >
              {b}
            </button>
          ))}
        </div>
        <div>{blockContents}</div>
      </div>
    );
  }

  return (
    <>
      <div className="main-header">
        <SetBadge href={`https://retroachievements.org/leaderboardinfo.php?i=${lb.id}`} />
        <div className="float-right"></div>
        <h2 id="asset-title">
          📊 <span className={`${feedback_targets.has("title") ? "warn" : ""}`}>{lb.title}</span>
        </h2>
        <div className="float-right">
          <em>{`[${[lb.state.name].filter(Boolean).join(", ")}]`}</em>
        </div>
        <p id="asset-desc">
          <span className={`${feedback_targets.has("desc") ? "warn" : ""}`}>{lb.desc}</span>
        </p>
      </div>

      <CollapsibleExplainer title={`Logic Analysis for: ${lb.title}`}>
        <h3>Start Conditions</h3>
        <LogicExplanation groups={lb.components["STA"].groups} showDecimal={!isHex} />

        <h3>Cancel Conditions</h3>
        <LogicExplanation groups={lb.components["CAN"].groups} showDecimal={!isHex} />

        <h3>Submit Conditions</h3>
        <LogicExplanation groups={lb.components["SUB"].groups} showDecimal={!isHex} />

        <h3>Value Logic</h3>
        <LogicExplanation groups={lb.components["VAL"].groups} showDecimal={!isHex} />
      </CollapsibleExplainer>

      <div className="data-table">
        {COMPONENTS.map((block) => (
          <Fragment key={block}>
            <h3>{block}</h3>
            <LogicTable
              isHex={isHex}
              issues={feedback.issues}
              logic={lb.components[block.slice(0, 3)]}
              toggleHex={toggleHex}
            />
          </Fragment>
        ))}
      </div>
      <div className="stats">
        <h1>Statistics</h1>
        <ul>
          <li>
            Format: <code>{lb.format.type}</code> ({lb.format.name})
          </li>
          <li>Lower is better? {lb.lower_is_better ? "Yes" : "No"}</li>
          <li>
            Inferred Type: <code>{lb.getType()}</code>
          </li>
        </ul>
        <LeaderboardComponentStats />
      </div>

      <AssetFeedback issues={feedback.issues} />
    </>
  );
}

// Helper to wrap specific phrases in colored spans
/** @param {string} text */
const highlightKeywords = (text) => {
  if (!text) {
    return null;
  }

  // Regex explanations:
  // 1. (reset|pause|lock) the achievement : Long phrases are safe
  // 2. (MeasuredIf) : Distinct flag name
  // 3. \b(Measured|Measured%)\b : Strict word boundary
  // 4. \bTrigger\b : Strict word boundary
  // 5. \bActivate\b : Strict word boundary for Transition logic
  // 6. \[.*?\] : Variables/Code Notes inside brackets
  // 7. \".*?\" : Quoted Strings (Enums)
  const regex =
    /(reset the achievement|pause the achievement|lock the achievement|MeasuredIf|\bMeasured%?\b|\bTrigger\b|\bActivate\b|\[.*?\]|".*?")/g;

  const parts = text.split(regex);

  return parts.map((part, i) => {
    const lower = part.toLowerCase();

    // 1. Variable Highlighting (Remove Brackets + Truncate)
    // We detect [Variables] and strip the brackets for display
    if (part.startsWith("[") && part.endsWith("]")) {
      const content = part.slice(1, -1);
      // Use title for tooltip (full content) in case CSS truncates it
      return (
        <span className="logic-variable" key={i} title={content}>
          {content}
        </span>
      );
    }

    // 2. Enum Highlighting (Remove Quotes & Italicize)
    if (part.startsWith('"') && part.endsWith('"')) {
      // oxlint-disable-next-line unicorn/prefer-string-slice
      const content = part.substring(1, part.length - 1);
      // Check if it's just empty quotes
      if (!content) {
        return part;
      }
      return (
        <em className="logic-enum" key={i}>
          {content}
        </em>
      );
    }

    if (lower === "reset the achievement") {
      return (
        <span className="logic-keyword-reset" key={i}>
          {part}
        </span>
      );
    }
    if (lower === "pause the achievement" || lower === "lock the achievement") {
      return (
        <span className="logic-keyword-pause" key={i}>
          {part}
        </span>
      );
    }
    if (part === "MeasuredIf") {
      return (
        <span className="logic-keyword-measuredif" key={i}>
          {part}
        </span>
      );
    }
    if (part === "Measured" || part === "Measured%") {
      return (
        <span className="logic-keyword-measured" key={i}>
          {part}
        </span>
      );
    }

    if (part === "Trigger") {
      const nextPart = parts[i + 1];
      if (nextPart && (nextPart.startsWith(" when") || nextPart.startsWith(" Indicator"))) {
        return (
          <span className="logic-keyword-trigger" key={i}>
            {part}
          </span>
        );
      }
      return part;
    }

    if (part === "Activate") {
      return (
        <span className="logic-keyword-activate" key={i}>
          {part}
        </span>
      );
    }

    return part;
  });
};

/** @param {{ groups: Requirement[][], showDecimal?: boolean }} props */
function LogicExplanation({ groups, showDecimal = true }) {
  try {
    const { mainText, detailedInfo } = LogicExplainer.explainAsset(
      groups,
      game.notes,
      null,
      showDecimal, // Pass the prop to the explainer logic.
    );

    // Recursive parser to handle nested [[EXPAND]] tokens
    /**
     * @param {string} text
     * @param {string} uniqueKeyPrefix
     * @returns {ReactNode}
     */
    const parseContentRecursively = (text, uniqueKeyPrefix) => {
      if (!text) {
        return null;
      }

      // 1. Split by EXPAND tokens first
      const parts = text.split(/(\[\[EXPAND:.*?:.*?\]\])/g);

      return parts.map((part, index) => {
        const match = part.match(/^\[\[EXPAND:(.*?):(.*?)\]\]$/);
        if (match) {
          const id = match[1];
          const label = match[2];
          const rawDetailText = detailedInfo[id] || "No details found.";

          return (
            <details
              className="explainer-details"
              key={`${uniqueKeyPrefix}-${index}`}
              style={{ display: "inline-block", verticalAlign: "top", margin: "2px" }}
            >
              <summary>{label}</summary>
              <div style={{ marginTop: "5px", whiteSpace: "pre-wrap" }}>
                {/* Recursively parse the inner detail text for nested structures */}
                {parseContentRecursively(rawDetailText, `${uniqueKeyPrefix}-${index}-inner`)}
              </div>
            </details>
          );
        }

        // 2. Process text for keywords and variables
        return <Fragment key={`${uniqueKeyPrefix}-${index}`}>{highlightKeywords(part)}</Fragment>;
      });
    };

    const renderLines = () => {
      const lines = mainText.split("\n");
      const elements = [];

      /** @type {ReactNode[]} */
      let listBuffer = [];

      const flushList = () => {
        if (listBuffer.length > 0) {
          const isFirst = elements.length === 0;
          const style = isFirst ? { marginTop: 0 } : undefined;
          elements.push(
            <ul key={`ul-${elements.length}`} style={style}>
              {listBuffer}
            </ul>,
          );
          listBuffer = [];
        }
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trimEnd();

        if (line.trim() === "") {
          flushList();
          continue;
        }

        // Determine if this is the very first element to remove top margin
        const isFirst = elements.length === 0 && listBuffer.length === 0;
        const style = isFirst ? { marginTop: 0 } : undefined;

        // Markdown Headers
        if (line.startsWith("# ")) {
          flushList();
          // Parse content recursively in headers to support [[EXPAND]]
          elements.push(
            <h1 key={i} style={style}>
              {parseContentRecursively(line.slice(2), `h1-${i}`)}
            </h1>,
          );
        } else if (line.startsWith("## ")) {
          flushList();
          // Parse content recursively in headers to support [[EXPAND]]
          elements.push(
            <h2 key={i} style={style}>
              {parseContentRecursively(line.slice(3), `h2-${i}`)}
            </h2>,
          );
        } else if (line.startsWith("### ")) {
          flushList();
          // Parse content recursively in headers to support [[EXPAND]]
          elements.push(
            <h3 key={i} style={style}>
              {parseContentRecursively(line.slice(4), `h3-${i}`)}
            </h3>,
          );
        }
        // List Items
        else if (line.startsWith("- ")) {
          // Use recursive parser for list items
          listBuffer.push(<li key={i}>{parseContentRecursively(line.slice(2), `li-${i}`)}</li>);
        }
        // Top-level block expanders (like Array Logic Details)
        else if (line.startsWith("[[EXPAND:")) {
          flushList();
          elements.push(
            <div key={i} style={style}>
              {parseContentRecursively(line, `block-${i}`)}
            </div>,
          );
        }
        // Standard Paragraphs
        else {
          flushList();
          elements.push(
            <p key={i} style={style}>
              {parseContentRecursively(line, `p-${i}`)}
            </p>,
          );
        }
      }
      flushList();
      return elements;
    };

    // oxlint-disable-next-line react/error-boundaries
    return <div className="logic-explanation">{renderLines()}</div>;
  } catch (error) {
    console.error(error);
    const { message, stack } = /** @type {Error} */ (error);
    return (
      <div
        className="logic-explanation"
        style={{ color: "red", border: "1px solid red", padding: "10px" }}
      >
        <h3>⚠️ Explainer Error</h3>
        <p>An error occurred while generating the explanation:</p>
        <pre>{message}</pre>
        <pre>{stack}</pre>
      </div>
    );
  }
}
