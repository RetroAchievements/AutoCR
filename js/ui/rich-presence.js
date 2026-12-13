/** @import { ChangeEvent as ReactChangeEvent, CSSProperties, ReactNode } from "react" */
/** @import { RichPresence, RichPresenceDisplayString, RichPresenceLookup } from "../achievements" */
/** @import { Issue } from "../checks/issue" */
/** @import { IssueGroup } from "../feedback" */
/** @import { Requirement } from "../logic" */

import { useEffect, useState, useRef, useMemo, Fragment } from "react";
import { Logic } from "../logic";
import { LogicTable } from "./logic-table";
import {
  HighlightedRichPresence,
  getFormattedPreview,
  RARPLivePreview,
} from "./rich-presence-preview";
import { ConsoleIcon, SetBadge } from "./shared";
import { game } from "./state";

/** @typedef {{ type: "display" | "lookup" | "formatter", index: number, macro: string }} RPSelection */

/** @param {number} severity */
const getIcon = (severity) => {
  if (severity >= 3) {
    return "❌";
  }
  if (severity === 2) {
    return "⚠️";
  }
  if (severity === 1) {
    return "ℹ️";
  }
  return "✔️";
};

/**
 * @param {boolean} isOpen
 * @returns {CSSProperties}
 */
const arrowStyle = (isOpen) => ({
  width: "20px",
  display: "inline-block",
  textAlign: "center",
  fontSize: "10px",
  transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
  transition: "transform 0.3s ease",
});

/**
 * @param {{
 *   script: RichPresence,
 *   selectedItem: RPSelection,
 *   setSelectedItem: (item: RPSelection) => void,
 *   dsSeverities: number[],
 *   lookupSeverities: number[],
 *   formatterSeverities: number[],
 *   sidebarWidth: number,
 * }} props
 */
function RARPTreeView({
  script,
  selectedItem,
  setSelectedItem,
  dsSeverities,
  lookupSeverities,
  formatterSeverities,
  sidebarWidth,
}) {
  const [expanded, setExpanded] = useState({ lookups: true, formatters: true, display: true });
  /** @param {"lookups" | "formatters" | "display"} cat */
  const toggle = (cat) => setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }));

  const formatters = script.scriptLookups.filter(
    (l) => l.entries.length === 0 && l.defaultVal === null,
  );
  const lookups = script.scriptLookups.filter((l) => l.entries.length > 0 || l.defaultVal !== null);

  return (
    <div className="rarp-sidebar" style={{ flexBasis: sidebarWidth }}>
      <div className="rarp-tree-group" onClick={() => toggle("lookups")}>
        <span style={arrowStyle(expanded.lookups)}>▶</span> Lookups
      </div>
      <div className={`explainer-anim-wrapper ${expanded.lookups ? "open" : ""}`}>
        <div className="explainer-anim-inner">
          {lookups.map((l, i) => {
            const sev = lookupSeverities[i] || 0;
            const icon = getIcon(sev);
            return (
              <div
                className={`rarp-tree-node ${i % 2 === 0 ? "striped" : ""} ${selectedItem.type === "lookup" && selectedItem.index === i ? "selected" : ""}`}
                key={`l-${i}`}
                onClick={() => setSelectedItem({ type: "lookup", index: i, macro: "Condition" })}
                title={l.name}
              >
                <span style={{ flexShrink: 0 }}>{icon}</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{l.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rarp-tree-group" onClick={() => toggle("formatters")}>
        <span style={arrowStyle(expanded.formatters)}>▶</span> Formatters
      </div>
      <div className={`explainer-anim-wrapper ${expanded.formatters ? "open" : ""}`}>
        <div className="explainer-anim-inner">
          {formatters.map((f, i) => {
            const sev = formatterSeverities[i] || 0;
            const icon = getIcon(sev);
            return (
              <div
                className={`rarp-tree-node ${i % 2 === 0 ? "striped" : ""} ${selectedItem.type === "formatter" && selectedItem.index === i ? "selected" : ""}`}
                key={`f-${i}`}
                onClick={() => setSelectedItem({ type: "formatter", index: i, macro: "Condition" })}
                title={f.name}
              >
                <span style={{ flexShrink: 0 }}>{icon}</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{f.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rarp-tree-group" onClick={() => toggle("display")}>
        <span style={arrowStyle(expanded.display)}>▶</span> Display Logic
      </div>
      <div className={`explainer-anim-wrapper ${expanded.display ? "open" : ""}`}>
        <div className="explainer-anim-inner">
          {script.displayStrings.map((ds, i) => {
            const displayTitle = getFormattedPreview(ds, script);
            const sev = dsSeverities[i] || 0;
            let icon = getIcon(sev);
            if (ds.isDefault && sev === 0) {
              icon = "⭐";
            }

            return (
              <div
                className={`rarp-tree-node ${i % 2 === 0 ? "striped" : ""} ${selectedItem.type === "display" && selectedItem.index === i ? "selected" : ""}`}
                key={`d-${i}`}
                onClick={() => setSelectedItem({ type: "display", index: i, macro: "Condition" })}
                title={displayTitle}
              >
                <span style={{ flexShrink: 0 }}>{icon}</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{displayTitle}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * @param {{
 *   ds: RichPresenceDisplayString,
 *   isHex: boolean,
 *   toggleHex: () => void,
 *   selectedItem: RPSelection,
 *   setSelectedItem: (item: RPSelection) => void,
 * }} props
 */
function RARPDisplayEditor({ ds, isHex, toggleHex, selectedItem, setSelectedItem }) {
  const selectedLogic = selectedItem.macro || "Condition";
  const macros = ds.parts.filter((p) => p.isMacro);
  const macroNames = [...new Set(macros.map((m) => m.text))];

  // Resizer state for the top row panels
  const [templateWidth, setTemplateWidth] = useState(55); // percentage
  const [isDragging, setIsDragging] = useState(false);
  const topRowRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  useEffect(() => {
    /** @param {MouseEvent} e */
    const handleMouseMove = (e) => {
      if (!isDragging) {
        return;
      }
      // Estimate percentage based on window width minus sidebar
      // topRowRef is mounted while dragging because the top row contains the splitter.
      const topRow = /** @type {HTMLDivElement} */ (topRowRef.current);
      const containerWidth = topRow.offsetWidth;
      const containerLeft = topRow.getBoundingClientRect().left;
      let newPct = ((e.clientX - containerLeft) / containerWidth) * 100;
      if (newPct < 20) {
        newPct = 20;
      }
      if (newPct > 80) {
        newPct = 80;
      }
      setTemplateWidth(newPct);
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
      }
    };

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
    } else {
      document.body.style.cursor = "default";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging]);

  /** @param {ReactChangeEvent<HTMLSelectElement>} e */
  const handleLogicChange = (e) => {
    setSelectedItem({ ...selectedItem, macro: e.target.value });
  };

  /** @type {ReactNode} */
  let tableContent = null;

  if (selectedLogic === "Condition") {
    tableContent = ds.condition ? (
      <div className="data-table">
        <LogicTable isHex={isHex} logic={ds.condition} toggleHex={toggleHex} />
      </div>
    ) : (
      <div style={{ padding: "15px", color: "#888", fontStyle: "italic" }}>
        No condition defined (Default String).
      </div>
    );
  } else {
    const targetMacro = macros.find((m) => m.text === selectedLogic);
    if (targetMacro) {
      let macroLogic;
      try {
        macroLogic = Logic.fromString(targetMacro.parameter, true);
      } catch {
        //
      }

      tableContent = (
        <div>
          {macroLogic ? (
            <div className="data-table">
              <LogicTable isHex={isHex} logic={macroLogic} toggleHex={toggleHex} />
            </div>
          ) : (
            <div style={{ padding: "15px", color: "red" }}>Invalid logic</div>
          )}
        </div>
      );
    }
  }

  const rawTemplate = ds.parts.map((p) => (p.isMacro ? `{${p.text}}` : p.text)).join("");

  return (
    <div className="rarp-main" id={ds.toRefString()}>
      <div className="rarp-top-row flex-panel-container" ref={topRowRef}>
        <div
          className="rarp-panel"
          style={{ flexBasis: `${templateWidth}%`, flexGrow: 0, flexShrink: 0 }}
        >
          <div className="rarp-panel-header">Display String Template</div>
          <div className="rarp-panel-content">
            <p className="rarp-template-text">{rawTemplate}</p>
          </div>
        </div>

        {/* Horizontal Splitter */}
        <div
          className={`resizer-x ${isDragging ? "active" : ""}`}
          onMouseDown={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
        ></div>

        <div
          className="rarp-panel"
          style={{ flexBasis: `calc(${100 - templateWidth}% - 5px)`, flexGrow: 0, flexShrink: 0 }}
        >
          <div className="rarp-panel-header">Live Preview Panel</div>
          <div className="rarp-panel-content">
            {/* This editor renders only inside RichPresenceOverview, which requires game.rp. */}
            <RARPLivePreview displayString={ds} script={/** @type {RichPresence} */ (game.rp)} />
          </div>
        </div>
      </div>

      <div className="rarp-panel" style={{ flex: "2" }}>
        <div className="rarp-panel-header">Logic Explorer</div>
        <div className="rarp-logic-toolbar">
          <select className="rarp-logic-select" onChange={handleLogicChange} value={selectedLogic}>
            <option value="Condition">Condition</option>
            {macroNames.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="rarp-panel-content" style={{ padding: 0 }}>
          {tableContent}
        </div>
      </div>
    </div>
  );
}

/**
 * @param {{
 *   script: RichPresence,
 *   selectedItem: RPSelection,
 *   setSelectedItem: (item: RPSelection) => void,
 *   isHex: boolean,
 *   toggleHex: () => void,
 * }} props
 */
function RARPDetailView({ script, selectedItem, setSelectedItem, isHex, toggleHex }) {
  if (selectedItem.type === "display") {
    const ds = script.displayStrings[selectedItem.index];
    if (!ds) {
      return null;
    }
    return (
      <RARPDisplayEditor
        ds={ds}
        isHex={isHex}
        selectedItem={selectedItem}
        setSelectedItem={setSelectedItem}
        toggleHex={toggleHex}
      />
    );
  }

  const formatters = script.scriptLookups.filter(
    (l) => l.entries.length === 0 && l.defaultVal === null,
  );
  const lookups = script.scriptLookups.filter((l) => l.entries.length > 0 || l.defaultVal !== null);

  const item =
    selectedItem.type === "lookup" ? lookups[selectedItem.index] : formatters[selectedItem.index];
  if (!item) {
    return null;
  }

  return (
    <div className="rarp-main" id={item.toRefString()}>
      <div className="rarp-panel">
        <div className="rarp-panel-header">
          {selectedItem.type === "lookup" ? "Lookup Dictionary" : "Formatter Definition"}
        </div>
        <div className="rarp-panel-content">
          <h2 style={{ marginTop: 0 }}>{item.name}</h2>
          <p style={{ color: "#888" }}>
            Format Type: <strong>{item.format}</strong>
          </p>

          {selectedItem.type === "lookup" && (
            <div className="data-table" style={{ marginTop: "20px" }}>
              <table>
                <thead>
                  <tr className="col-hdr header">
                    <td>Key (Hex)</td>
                    <td>Key (Dec)</td>
                    <td>Value</td>
                  </tr>
                </thead>
                <tbody>
                  {item.entries
                    .sort((a, b) => a.keyValue - b.keyValue)
                    .map((e, i) => (
                      <tr key={i}>
                        <td>
                          0x{e.keyValue.toString(16).toUpperCase()}{" "}
                          {e.keyValueEnd && e.keyValueEnd !== e.keyValue
                            ? `- 0x${e.keyValueEnd.toString(16).toUpperCase()}`
                            : ""}
                        </td>
                        <td>
                          {e.keyValue}{" "}
                          {e.keyValueEnd && e.keyValueEnd !== e.keyValue
                            ? `- ${e.keyValueEnd}`
                            : ""}
                        </td>
                        <td style={{ whiteSpace: "pre-wrap" }}>{e.value}</td>
                      </tr>
                    ))}
                  {item.defaultVal !== null && (
                    <tr>
                      <td colSpan={2} style={{ color: "#999" }}>
                        * (Default/Fallback)
                      </td>
                      <td style={{ color: "#999" }}>{item.defaultVal}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** @param {{ issues: IssueGroup[], onIssueClick: (issue: Issue) => void }} props */
function RPAssetFeedback({ issues, onIssueClick }) {
  if (!issues || issues.length === 0 || !issues.some((g) => g.length > 0)) {
    return null;
  }
  return (
    <div className="feedback">
      <h1>Feedback</h1>
      {issues.map((group, i) => {
        if (!group || group.length === 0) {
          return null;
        }
        return (
          <Fragment key={i}>
            <h2>{group.label}</h2>
            <ul>
              {group.map((issue, j) => (
                <li key={j}>
                  {issue.target ? (
                    <sup>
                      (
                      <a
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          onIssueClick(issue);
                        }}
                      >
                        #{j + 1}
                      </a>
                      )
                    </sup>
                  ) : null}{" "}
                  {issue.type.desc}
                  {issue.type.ref.map((r, k) => (
                    <Fragment key={k}>
                      <sup key={r}>
                        [
                        <a href={r} rel="noreferrer" target="_blank">
                          ref
                        </a>
                        ]
                      </sup>
                    </Fragment>
                  ))}
                  {issue.detail}
                </li>
              ))}
            </ul>
          </Fragment>
        );
      })}
    </div>
  );
}

export function RichPresenceOverview() {
  // This view opens from the sidebar tab, which renders only when game.rp is set.
  const script = /** @type {RichPresence} */ (game.rp);
  const feedback = script.feedback;

  const [viewMode, setViewMode] = useState(() => localStorage.getItem("pref-rpViewMode") || "rarp");
  const [selectedItem, setSelectedItem] = useState(
    /** @type {RPSelection} */ ({
      type: "display",
      index: 0,
      macro: "Condition",
    }),
  );
  const [logicData, setLogicData] = useState(/** @type {Logic | null} */ (null));

  // Splitter State for RP UI Sidebar
  const [sidebarWidth, setSidebarWidth] = useState(350);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);

  const [isHex, setIsHex] = useState(() => localStorage.getItem("pref-isHex") === "true");
  const toggleHex = () => {
    const newVal = !isHex;
    setIsHex(newVal);
    localStorage.setItem("pref-isHex", String(newVal));
  };

  const toggleViewMode = () => {
    const newMode = viewMode === "rarp" ? "raw" : "rarp";
    setViewMode(newMode);
    localStorage.setItem("pref-rpViewMode", newMode);
  };

  // Global mouse events for RP sidebar splitter
  useEffect(() => {
    /** @param {MouseEvent} e */
    const handleMouseMove = (e) => {
      if (!isDraggingSidebar) {
        return;
      }
      const rarpLayout = document.querySelector(".rarp-layout");
      if (!rarpLayout) {
        return;
      }
      const containerLeft = rarpLayout.getBoundingClientRect().left;
      let newWidth = e.clientX - containerLeft;
      if (newWidth < 150) {
        newWidth = 150;
      }
      if (newWidth > window.innerWidth * 0.5) {
        newWidth = window.innerWidth * 0.5;
      }
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      if (isDraggingSidebar) {
        setIsDraggingSidebar(false);
      }
    };

    if (isDraggingSidebar) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
    } else {
      document.body.style.cursor = "default";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDraggingSidebar]);

  const reqToNav = useMemo(() => {
    /** @type {Record<string, RPSelection>} */
    const map = {};
    script.displayStrings.forEach((ds, dsIndex) => {
      map[ds.toRefString()] = { type: "display", index: dsIndex, macro: "Condition" };
      if (ds.condition) {
        ds.condition.groups.forEach((g) =>
          g.forEach((req) => {
            map[req.toRefString()] = { type: "display", index: dsIndex, macro: "Condition" };
          }),
        );
      }
      ds.parts.forEach((p) => {
        if (p.isMacro && p.logic) {
          p.logic.groups.forEach((g) =>
            g.forEach((req) => {
              map[req.toRefString()] = { type: "display", index: dsIndex, macro: p.text };
            }),
          );
        }
      });
    });
    script.scriptLookups.forEach((l) => {
      const isFormatter = l.entries.length === 0 && l.defaultVal === null;
      const type = isFormatter ? "formatter" : "lookup";

      const formatters = script.scriptLookups.filter(
        (x) => x.entries.length === 0 && x.defaultVal === null,
      );
      const lookups = script.scriptLookups.filter(
        (x) => x.entries.length > 0 || x.defaultVal !== null,
      );

      const typeIndex = isFormatter ? formatters.indexOf(l) : lookups.indexOf(l);
      map[l.toRefString()] = { type, index: typeIndex, macro: "Condition" };
    });
    return map;
  }, [script]);

  const { dsSeverities, lookupSeverities, formatterSeverities } = useMemo(() => {
    const dsSev = script.displayStrings.map(() => 0);
    const formatters = script.scriptLookups.filter(
      (x) => x.entries.length === 0 && x.defaultVal === null,
    );
    const lookups = script.scriptLookups.filter(
      (x) => x.entries.length > 0 || x.defaultVal !== null,
    );
    const lSev = lookups.map(() => 0);
    const fSev = formatters.map(() => 0);

    if (feedback && feedback.issues) {
      feedback.issues.forEach((group) =>
        group.forEach((issue) => {
          if (issue.target) {
            // Rich presence checks target only these classes, never strings.
            const target =
              /** @type {Requirement | RichPresenceLookup | RichPresenceDisplayString} */ (
                issue.target
              );
            const nav = reqToNav[target.toRefString()];
            if (nav) {
              if (nav.type === "display") {
                dsSev[nav.index] = Math.max(dsSev[nav.index], issue.severity);
              } else if (nav.type === "lookup") {
                lSev[nav.index] = Math.max(lSev[nav.index], issue.severity);
              } else if (nav.type === "formatter") {
                fSev[nav.index] = Math.max(fSev[nav.index], issue.severity);
              }
            }
          }
        }),
      );
    }
    return { dsSeverities: dsSev, lookupSeverities: lSev, formatterSeverities: fSev };
  }, [script, feedback, reqToNav]);

  /** @param {Issue} issue */
  const handleIssueClick = (issue) => {
    if (!issue.target) {
      return;
    }
    // Rich presence checks target only these classes, never strings.
    const target = /** @type {Requirement | RichPresenceLookup | RichPresenceDisplayString} */ (
      issue.target
    );
    const reqRef = target.toRefString();
    const nav = reqToNav[reqRef];

    if (nav) {
      const targetMacro = issue.macro || nav.macro || "Condition";
      if (viewMode === "rarp") {
        setSelectedItem({ type: nav.type, index: nav.index, macro: targetMacro });
        setTimeout(() => {
          document
            .querySelectorAll(".logic-table .selected, .rarp-main.selected")
            .forEach((e) => e.classList.remove("selected"));
          const el = document.getElementById(reqRef);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.classList.add("selected");
          } else if ("parts" in target) {
            // If it's a general Display String issue targeting the string itself
            const mainContainer = document.getElementById(reqRef);
            if (mainContainer) {
              mainContainer.classList.add("selected");
            }
          }
        }, 100);
      } else {
        document
          .querySelectorAll(".logic-table .selected, .rarp-main.selected")
          .forEach((e) => e.classList.remove("selected"));
        const el = document.getElementById(reqRef);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("selected");
        }
      }
    }
  };

  // Generate summary metrics
  const lookupCount = script.scriptLookups.filter(
    (l) => l.entries.length > 0 || l.defaultVal !== null,
  ).length;
  const formatterCount = script.scriptLookups.filter(
    (l) => l.entries.length === 0 && l.defaultVal === null,
  ).length;
  const dsCount = script.displayStrings.length;

  // Strict Check: It is only a valid default display if it's conditionless AND static (contains no macros)
  const defaultDs = script.displayStrings.some(
    (ds) => ds.isDefault && !ds.parts.some((p) => p.isMacro),
  )
    ? "Yes"
    : "No";

  return (
    <>
      <div className="main-header" style={{ marginBottom: "0", paddingBottom: "10px" }}>
        <div className="float-right" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button onClick={toggleViewMode} type="button">
            {viewMode === "rarp" ? "Switch to Raw RP View" : "Switch to RP UI"}
          </button>
          <ConsoleIcon />
        </div>
        <SetBadge />
        <h1 id="asset-title" style={{ margin: "0 0 8px 0" }}>
          {game.set.title}
        </h1>
        <div style={{ fontStyle: "italic", color: "#888", fontSize: "13px", lineHeight: "1.4" }}>
          <div>{lookupCount} Lookups</div>
          <div>{formatterCount} Formatters</div>
          <div>
            {dsCount} Display Strings (Default Display: {defaultDs})
          </div>
        </div>
        <div className="clear"></div>
      </div>

      <div className="fade-in-view" key={viewMode}>
        {viewMode === "rarp" ? (
          <div className="rarp-layout">
            <RARPTreeView
              dsSeverities={dsSeverities}
              formatterSeverities={formatterSeverities}
              lookupSeverities={lookupSeverities}
              script={script}
              selectedItem={selectedItem}
              setSelectedItem={setSelectedItem}
              sidebarWidth={sidebarWidth}
            />

            {/* Vertical Splitter */}
            <div
              className={`resizer-x ${isDraggingSidebar ? "active" : ""}`}
              onMouseDown={(e) => {
                e.preventDefault();
                setIsDraggingSidebar(true);
              }}
            ></div>

            <RARPDetailView
              isHex={isHex}
              script={script}
              selectedItem={selectedItem}
              setSelectedItem={setSelectedItem}
              toggleHex={toggleHex}
            />
          </div>
        ) : (
          <div style={{ marginTop: "20px" }}>
            <HighlightedRichPresence onLogicSelected={setLogicData} script={script.text} />
            <div className="data-table" style={{ marginTop: "20px" }}>
              {logicData && <LogicTable isHex={isHex} logic={logicData} toggleHex={toggleHex} />}
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: "20px" }}>
        <RPAssetFeedback issues={feedback.issues} onIssueClick={handleIssueClick} />
      </div>
    </>
  );
}
