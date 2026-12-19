import { useEffect, useState, useRef } from "react";
import { Logic } from "../logic";
/** @import { RichPresence, RichPresenceDisplayString } from "../achievements" */

// --- RICH PRESENCE SIMULATOR & UI ---

/** @param {string} text */
function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** @param {string} t */
function addLookups(t) {
  return t.replaceAll(
    /(@(\S*)\((.+?)\))/gi,
    '<span class="lookup">@<span class="link">$2</span>(<span class="value logic">$3</span>)</span>',
  );
}

/** @param {{ script: string, onLogicSelected?: ((logic: Logic) => void) | null }} props */
export function HighlightedRichPresence({ script, onLogicSelected = null }) {
  if (!script) {
    return null;
  }

  // oxlint-disable-next-line react-hooks/rules-of-hooks
  const ref = useRef(/** @type {HTMLElement | null} */ (null));
  // oxlint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    // React sets ref.current before effects run.
    const root = /** @type {HTMLElement} */ (ref.current);
    for (const elt of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll(".link"))) {
      elt.onclick = (x) => {
        // Built-in macros such as @Number have no definition to scroll to.
        document
          .getElementById(`def-${elt.innerText}`)
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
    }

    for (const elt of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll(".logic"))) {
      elt.onclick = (x) => {
        for (const e2 of root.querySelectorAll(".logic.selected")) {
          e2.classList.remove("selected");
        }
        elt.classList.add("selected");

        const logic = Logic.fromString(elt.innerText, elt.classList.contains("value"));
        if (onLogicSelected) {
          onLogicSelected(logic);
        }
      };
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let display = false;
  let rptext = script
    .split(/\r\n|(?!\r\n)[\n-\r\u0085\u2028\u2029]/g)
    .map((line) => {
      line = escapeHtml(line.trim());
      if (display) {
        line = line.startsWith("?")
          ? line.replaceAll(
              /\?(.+)\?(.*)/g,
              (_, p1, p2) => `?<span class="condition logic">${p1}</span>?${addLookups(p2)}`,
            )
          : addLookups(line);
      }
      if (line.startsWith("Display:")) {
        // oxlint-disable-next-line react/immutability
        display = true;
      }
      return line;
    })
    .join("\n");
  rptext = rptext.replaceAll(
    /((Lookup|Format|Display):(\S+))/g,
    '<span class="header" id="def-$3">$1</span>',
  );

  return (
    <div className="rich-presence clear">
      <pre>
        <code dangerouslySetInnerHTML={{ __html: rptext }} ref={ref}></code>
      </pre>
    </div>
  );
}

/**
 * @param {number} value
 * @param {string} format
 * @param {string} parameter
 * @param {number} scoreVal
 */
function formatRPSimulationValue(value, format, parameter, scoreVal) {
  let displayValue = value;

  if (parameter) {
    let maxVal = 0xffffffff;
    if (parameter.includes("8-bit") || parameter.includes("Bit") || parameter.includes("4")) {
      maxVal = 0xff;
    } else if (parameter.includes("16-bit")) {
      maxVal = 0xffff;
    } else if (parameter.includes("24-bit")) {
      maxVal = 0xffffff;
    }
    displayValue = value % (maxVal + 1);
  }

  switch (format.toUpperCase()) {
    case "SCORE":
      return String(scoreVal).padStart(6, "0");
    case "FRAMES":
      return `${Math.floor(displayValue / 3600)}:${String(Math.floor((displayValue / 60) % 60)).padStart(2, "0")}.${String(Math.floor((displayValue * 100) / 60) % 100).padStart(2, "0")}`;
    case "MILLISECS":
      return `${Math.floor(displayValue / 6000)}:${String(Math.floor((displayValue / 100) % 60)).padStart(2, "0")}.${String(displayValue % 100).padStart(2, "0")}`;
    case "SECS":
      return `${Math.floor(displayValue / 60)}:${String(displayValue % 60).padStart(2, "0")}`;
    case "MINUTES":
      return `${Math.floor(displayValue / 60)}h${String(displayValue % 60).padStart(2, "0")}`;
    case "SECS_AS_MINS":
      return `${Math.floor(displayValue / 3600)}h${String(Math.floor((displayValue / 60) % 60)).padStart(2, "0")}:${String(displayValue % 60).padStart(2, "0")}`;
    case "UNSIGNED":
      return String(displayValue >>> 0);
    case "TENS":
      return String(displayValue * 10);
    case "HUNDREDS":
      return String(displayValue * 100);
    case "THOUSANDS":
      return String(displayValue * 1000);
    case "FIXED1":
      return (displayValue / 10.0).toFixed(1);
    case "FIXED2":
      return (displayValue / 100.0).toFixed(2);
    case "FIXED3":
      return (displayValue / 1000.0).toFixed(3);
    case "FLOAT1":
      return (Math.random() * 1000).toFixed(1);
    case "FLOAT2":
      return (Math.random() * 1000).toFixed(2);
    case "FLOAT3":
      return (Math.random() * 1000).toFixed(3);
    case "ASCIICHAR":
      return displayValue >= 0x20 && displayValue <= 0x7e ? String.fromCharCode(displayValue) : "?";
    case "UNICODECHAR":
      return displayValue >= 0x20 ? String.fromCharCode(displayValue) : "?";
    case "VALUE":
    default:
      return String(displayValue);
  }
}

/**
 * @param {RichPresenceDisplayString} ds
 * @param {RichPresence} script
 */
export function getFormattedPreview(ds, script) {
  let sb = "";
  /** @type {Record<string, string>} */
  const builtInMacros = {
    Number: "VALUE",
    Unsigned: "UNSIGNED",
    Score: "SCORE",
    Centiseconds: "MILLISECS",
    Seconds: "SECS",
    Minutes: "MINUTES",
    Fixed1: "FIXED1",
    Fixed2: "FIXED2",
    Fixed3: "FIXED3",
    Float1: "FLOAT1",
    Float2: "FLOAT2",
    Float3: "FLOAT3",
    ASCIIChar: "ASCIICHAR",
    UnicodeChar: "UNICODECHAR",
  };

  for (const part of ds.parts) {
    if (part.isMacro) {
      const lookup = script.scriptLookups.find(
        (l) => l.name.toLowerCase() === part.text.toLowerCase(),
      );
      if (lookup) {
        if (lookup.entries.length > 0) {
          sb += lookup.defaultVal || "";
        } else {
          sb += formatRPSimulationValue(0, lookup.format, part.parameter, 0);
        }
      } else if (builtInMacros[part.text]) {
        sb += formatRPSimulationValue(0, builtInMacros[part.text], part.parameter, 0);
      } else {
        sb += `{${part.text}}`;
      }
    } else {
      sb += part.text;
    }
  }
  sb = sb.replaceAll(/\s+/g, " ").trim();
  return (ds.isDefault ? "[Default] " : "") + sb;
}

/** @param {{ script: RichPresence, displayString: RichPresenceDisplayString | null }} props */
export function RARPLivePreview({ script, displayString }) {
  const [tick, setTick] = useState(0);
  const [score, setScore] = useState(() => Math.floor(Math.random() * 10_000));
  const lookupCache = useRef(/** @type {Record<string, string>} */ ({}));

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((t) => t + 1);
      setScore((s) => Math.max(0, s + Math.floor(Math.random() * 101) - 50));
    }, 1000);
    return () => clearInterval(timer);
  }, [displayString]);

  if (!displayString) {
    return (
      <div className="rarp-live-preview" style={{ color: "#666" }}>
        No string selected
      </div>
    );
  }

  let previewText = "";
  /** @type {Record<string, string>} */
  const builtInMacros = {
    Number: "VALUE",
    Unsigned: "UNSIGNED",
    Score: "SCORE",
    Centiseconds: "MILLISECS",
    Seconds: "SECS",
    Minutes: "MINUTES",
    Fixed1: "FIXED1",
    Fixed2: "FIXED2",
    Fixed3: "FIXED3",
    Float1: "FLOAT1",
    Float2: "FLOAT2",
    Float3: "FLOAT3",
    ASCIIChar: "ASCIICHAR",
    UnicodeChar: "UNICODECHAR",
  };

  for (const part of displayString.parts) {
    if (!part.isMacro) {
      previewText += part.text;
      continue;
    }

    const lookup = script.scriptLookups.find(
      (l) => l.name.toLowerCase() === part.text.toLowerCase(),
    );
    if (lookup) {
      if (lookup.entries.length > 0) {
        // oxlint-disable-next-line react/refs
        if (!lookupCache.current[lookup.name] || tick % 3 === 0) {
          // oxlint-disable-next-line react/purity
          const randomEntry = lookup.entries[Math.floor(Math.random() * lookup.entries.length)];
          // oxlint-disable-next-line react/refs
          lookupCache.current[lookup.name] = randomEntry
            ? randomEntry.value
            : lookup.defaultVal || "";
        }
        // oxlint-disable-next-line react/refs
        previewText += lookupCache.current[lookup.name];
      } else {
        previewText += formatRPSimulationValue(tick, lookup.format, part.parameter, score);
      }
    } else if (builtInMacros[part.text]) {
      previewText += formatRPSimulationValue(tick, builtInMacros[part.text], part.parameter, score);
    } else {
      previewText += `{${part.text}}`;
    }
  }

  return <div className="rarp-live-preview"> {previewText}</div>;
}
