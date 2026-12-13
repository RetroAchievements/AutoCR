import { Logic, FormatType, FormatTypeMap, MemSize } from "./logic";
import { NoteKind } from "./note-kind";

/** @import { Assessment } from "./feedback" */
/** @import { CodeNoteStats, LeaderboardStats, LogicStats, RichPresenceStats, SetStats } from "./stats" */

/**
 * @typedef {object} AchievementJSON
 * @property {number} ID
 * @property {string} Title
 * @property {string} Description
 * @property {number} Points
 * @property {string} Author
 * @property {string | null} Type
 * @property {string} BadgeURL
 * @property {number} Flags
 * @property {string} MemAddr
 */

/**
 * @typedef {object} LeaderboardJSON
 * @property {number} ID
 * @property {string} Title
 * @property {string} Description
 * @property {string} Format
 * @property {boolean} LowerIsBetter
 * @property {string} Mem
 * @property {boolean} [Hidden]
 */

/**
 * A game's achievement set, as a local JSON file or the server's achievementsets response.
 * @typedef {object} AchievementSetJSON
 * @property {number} [ID]
 * @property {number} [GameId]
 * @property {string} Title
 * @property {string} [ImageIconUrl]
 * @property {string} [ImageIconURL]
 * @property {number} [ConsoleId]
 * @property {number} [ConsoleID]
 * @property {AchievementJSON[]} [Achievements]
 * @property {LeaderboardJSON[]} [Leaderboards]
 * @property {SubsetJSON[]} [Sets]
 * @property {string | null} [RichPresencePatch]
 */

/** @typedef {{ Achievements: AchievementJSON[], Leaderboards: LeaderboardJSON[] }} SubsetJSON */

/** @typedef {{ Address: string, Note: string, User: string }} CodeNoteJSON */

/** @typedef {(typeof Leaderboard.COMPONENT_TAGS)[number]} LeaderboardTag */

class MemRegion {
  start;
  end;
  name;
  isError = false;
  /** @type {((address: number) => number) | null} */
  transform = null;

  /**
   * @param {number} start
   * @param {number} end
   * @param {string} name
   * @param {boolean} isError
   * @param {((address: number) => number) | null} [transform]
   */
  constructor(start, end, name, isError, transform = null) {
    this.start = start;
    this.end = end;
    this.name = name;
    this.isError = isError;
    this.transform = transform;
  }
}

// region data should be cross-referenced with
// https://github.com/RetroAchievements/rcheevos/blob/develop/src/rcheevos/consoleinfo.c
// https://github.com/RetroAchievements/rcheevos/blob/develop/include/rc_consoles.h
/** @satisfies {Readonly<Record<string, Console>>} */
const Console = Object.freeze({
  // Nintendo
  GB: {
    id: 4,
    name: "Game Boy",
    icon: "gb",
    regions: [
      new MemRegion(0x0000, 0x7fff, "ROM Data", true),
      new MemRegion(0x8000, 0x9fff, "Graphics Data", false),
      new MemRegion(0xe000, 0xfdff, "Echo RAM", true, (x) => x - 0x2000),
      new MemRegion(0xfe00, 0xfe9f, "Graphics Data", false),
      new MemRegion(0xfea0, 0xff7f, "Unusable Memory", true),
    ],
  },
  GBC: {
    id: 6,
    name: "Game Boy Color",
    icon: "gbc",
    regions: [
      new MemRegion(0x0000, 0x3fff, "ROM Bank", true),
      new MemRegion(0x4000, 0x7fff, "Switchable ROM Bank", true),
      new MemRegion(0x8000, 0x9fff, "Graphics Data", false),
      new MemRegion(0xe000, 0xfdff, "Echo RAM", true, (x) => x - 0x2000),
      new MemRegion(0xfe00, 0xfe9f, "Graphics Data", false),
      new MemRegion(0xfea0, 0xff7f, "Unusable Memory", true),
    ],
  },
  GBA: { id: 5, name: "Game Boy Advance", icon: "gba" },
  NES: {
    id: 7,
    name: "NES/Famicom",
    icon: "nes",
    regions: [
      new MemRegion(0x0100, 0x01ff, "(possible) Stack", false),
      new MemRegion(0x0800, 0x0fff, "Mirror RAM", true, (x) => x - 0x0800),
      new MemRegion(0x1000, 0x17ff, "Mirror RAM", true, (x) => x - 0x1000),
      new MemRegion(0x1800, 0x1fff, "Mirror RAM", true, (x) => x - 0x1800),
      new MemRegion(0x2008, 0x3fff, "Mirrored PPU Registers", true, (x) => 0x2000 + (x % 8)),
    ],
  },
  FDS: {
    id: 81,
    name: "Famicom Disk System",
    icon: "fds",
    regions: [
      new MemRegion(0x0100, 0x01ff, "(possible) Stack", false),
      new MemRegion(0x0800, 0x0fff, "Mirror RAM", true, (x) => x - 0x0800),
      new MemRegion(0x1000, 0x17ff, "Mirror RAM", true, (x) => x - 0x1000),
      new MemRegion(0x1800, 0x1fff, "Mirror RAM", true, (x) => x - 0x1800),
      new MemRegion(0x2008, 0x3fff, "Mirrored PPU Registers", true, (x) => 0x2000 + (x % 8)),
    ],
  },
  SNES: { id: 3, name: "SNES/Super Famicom", icon: "snes" },
  N64: { id: 2, name: "Nintendo 64", icon: "n64" },
  GCN: { id: 16, name: "GameCube", icon: "gc" },
  WII: { id: 19, name: "Wii", icon: "wii" },
  DS: {
    id: 18,
    name: "Nintendo DS",
    icon: "ds",
    regions: [new MemRegion(0x0400000, 0x0ffffff, "Unused", true)],
  },
  DSI: { id: 78, name: "Nintendo DSi", icon: "dsi" },
  PKMN: {
    id: 24,
    name: "Pokemon Mini",
    icon: "mini",
    regions: [new MemRegion(0x0000, 0x0fff, "BIOS RAM", false)],
  },
  VB: { id: 28, name: "Virtual Boy", icon: "vb" },

  // Sony
  PSX: {
    id: 12,
    name: "PlayStation",
    icon: "ps1",
    regions: [new MemRegion(0x0000000, 0x000ffff, "Kernel RAM", true)],
  },
  PS2: {
    id: 21,
    name: "PlayStation 2",
    icon: "ps2",
    regions: [
      new MemRegion(0x0000000, 0x00fffff, "Kernel RAM", true),
      new MemRegion(0x1fe0000, 0x1ffffff, "Probable Stack", false),
    ],
  },
  PSP: {
    id: 41,
    name: "PlayStation Portable",
    icon: "psp",
    regions: [new MemRegion(0x0000000, 0x07fffff, "Kernel RAM", true)],
  },

  // Atari
  A2600: { id: 25, name: "Atari 2600", icon: "2600" },
  A7800: {
    id: 51,
    name: "Atari 7800",
    icon: "7800",
    regions: [
      new MemRegion(0x002800, 0x002fff, "Mirror RAM", true, (x) => x - 0x0800),
      new MemRegion(0x003000, 0x0037ff, "Mirror RAM", true, (x) => x - 0x1000),
      new MemRegion(0x003800, 0x003fff, "Mirror RAM", true, (x) => x - 0x1800),
    ],
  },
  JAG: { id: 17, name: "Atari Jaguar", icon: "jag" },
  JCD: { id: 77, name: "Atari Jaguar CD", icon: "jcd" },
  LYNX: { id: 13, name: "Atari Lynx", icon: "lynx" },

  // Sega
  SG1K: {
    id: 33,
    name: "SG-1000",
    icon: "sg1k",
    regions: [
      new MemRegion(0x00c400, 0x00ffff, "System RAM Mirror", true, (x) => 0xc000 + (x % 0x400)),
    ],
  },
  SMS: {
    id: 11,
    name: "Master System",
    icon: "sms",
    regions: [new MemRegion(0x00e000, 0x00ffff, "System RAM Mirror", true, (x) => x - 0x2000)],
  },
  GG: {
    id: 15,
    name: "Game Gear",
    icon: "gg",
    regions: [new MemRegion(0x00e000, 0x00ffff, "System RAM Mirror", true, (x) => x - 0x2000)],
  },
  GEN: { id: 1, name: "Genesis/Mega Drive", icon: "md" },
  SEGACD: { id: 9, name: "Sega CD", icon: "scd" },
  _32X: { id: 10, name: "32X", icon: "32x" },
  SAT: { id: 39, name: "Saturn", icon: "sat" },
  DC: { id: 40, name: "Dreamcast", icon: "dc" },

  // NEC
  TG16: { id: 8, name: "PC Engine/TurboGrafx-16", icon: "pce" },
  TGCD: { id: 76, name: "PC Engine CD/TurboGrafx-CD", icon: "pccd" },
  PC8088: { id: 47, name: "PC-8000/8800", icon: "8088" },
  PCFX: { id: 49, name: "PC-FX", icon: "pc-fx" },

  // SNK
  NGCD: { id: 56, name: "Neo Geo CD", icon: "ngcd" },
  NGP: { id: 14, name: "Neo Geo Pocket", icon: "ngp" },

  // Other
  _3DO: { id: 43, name: "3DO Interactive Multiplayer", icon: "3do" },
  CPC: { id: 37, name: "Amstrad CPC", icon: "cpc" },
  APPLEII: { id: 38, name: "Apple II", icon: "a2" },
  ARC: { id: 27, name: "Arcade", icon: "arc" },
  A2001: { id: 73, name: "Arcadia 2001", icon: "a2001" },
  ARD: { id: 71, name: "Arduboy", icon: "ard" },
  CV: { id: 44, name: "ColecoVision", icon: "cv" },
  ELEK: {
    id: 75,
    name: "Elektor TV Games Computer",
    icon: "elek",
    regions: [new MemRegion(0x001400, 0x0014ff, "Unused / Mirror", true)],
  },
  CHF: { id: 57, name: "Fairchild Channel F", icon: "chf" },
  INTV: { id: 45, name: "Intellivision", icon: "intv" },
  VC4000: { id: 74, name: "Interton VC 4000", icon: "vc4000" },
  ODY2: { id: 23, name: "Magnavox Odyssey 2", icon: "mo2" },
  DUCK: { id: 69, name: "Mega Duck", icon: "duck" },
  MSX: { id: 29, name: "MSX", icon: "msx" },
  EXE: { id: 102, name: "Standalone", icon: "exe" },
  UZE: { id: 80, name: "Uzebox", icon: "uze" },
  VECT: { id: 46, name: "Vectrex", icon: "vect" },
  WASM4: { id: 72, name: "WASM-4", icon: "wasm4" },
  WSV: { id: 63, name: "Watara Supervision", icon: "wsv" },
  WS: { id: 53, name: "WonderSwan", icon: "ws" },
  ZXS: { id: 59, name: "ZX Spectrum", icon: "zxs" },
});
/** @typedef {{ id: number, name: string, icon: string, regions?: MemRegion[] }} Console */

const ConsoleMap = Object.fromEntries(Object.entries(Console).map(([k, v]) => [v.id, v]));

export const AssetState = Object.freeze({
  CORE: { rank: 0, name: "core", marker: "" },
  UNOFFICIAL: { rank: 1, name: "unofficial", marker: "🚧 " },
  LOCAL: { rank: 2, name: "local", marker: "✏️ " },
});
/** @typedef {(typeof AssetState)[keyof typeof AssetState]} AssetState */

class Asset {
  id = -1;
  index = -1;
  /** @type {string | null} */
  author = null;
  /** @type {string} */
  title;
  /** @type {string} */
  desc;
  #ref = "";
  constructor() {
    this.#ref = crypto.randomUUID();
  }

  needsFeedback() {
    if (this.title.toUpperCase().includes("[VOID]")) {
      return false;
    }
    if (this.id >= 101_000_000 && this.id < 111_000_000) {
      return false;
    } // emulator warnings
    return true;
  }

  toRefString() {
    return `asset-${this.#ref}`;
  }
}

export class Achievement extends Asset {
  points = 5;
  /** @type {string | null} */
  achtype = "";
  /** @type {string} */
  badge;
  /** @type {AssetState} */
  state;
  /** @type {Logic} */
  logic;
  // Set by assess_achievement in feedback.js.
  /** @type {Assessment<LogicStats>} */
  feedback;

  constructor() {
    super();
  }
  /** @param {AchievementJSON} json */
  static fromJSON(json) {
    const ach = new Achievement();
    ach.id = json.ID;
    ach.title = json.Title;
    ach.desc = json.Description;
    ach.points = json.Points;
    ach.author = json.Author;
    ach.achtype = json.Type;
    ach.badge = json.BadgeURL;

    ach.state = AssetState.CORE;
    if (json.Flags === 5) {
      ach.state = AssetState.UNOFFICIAL;
    }

    try {
      ach.logic = Logic.fromString(json.MemAddr, false);
    } catch (error) {
      console.error(error);
      return null;
    }
    return ach;
  }

  /** @param {string[]} row */
  static fromLocal(row) {
    const ach = new Achievement();
    ach.id = +row[0];
    ach.title = row[2];
    ach.desc = row[3];
    ach.points = +row[8];
    ach.author = row[7];
    ach.achtype = row[6];

    if (!row[13] || row[13].startsWith("local\\")) {
      row[13] = "00000";
    }
    ach.badge = `https://media.retroachievements.org/Badge/${row[13]}.png`;

    ach.state = AssetState.LOCAL;
    try {
      ach.logic = Logic.fromString(row[1], false);
    } catch (error) {
      console.error(error);
      return null;
    }
    return ach;
  }
}

export class Leaderboard extends Asset {
  static COMPONENT_TAGS = /** @type {const} */ (["STA", "CAN", "SUB", "VAL"]);

  /** @type {FormatType} */
  format;
  lower_is_better = true;
  /** @type {AssetState} */
  state;
  /** @type {Record<string, Logic>} */
  components = {};
  // Set by assess_leaderboard in feedback.js.
  /** @type {Assessment<LeaderboardStats>} */
  feedback;

  constructor() {
    super();
  }
  /** @param {LeaderboardJSON} json */
  static fromJSON(json) {
    const lb = new Leaderboard();
    lb.id = json.ID;
    lb.title = json.Title;
    lb.desc = json.Description;
    lb.format = FormatTypeMap[json.Format];
    lb.lower_is_better = json.LowerIsBetter;

    lb.components = {};
    try {
      for (const part of json.Mem.split("::")) {
        const tag = part.slice(0, 3);
        const mem = part.slice(4);
        lb.components[tag] = Logic.fromString(mem, tag === "VAL");
      }
    } catch (error) {
      console.error(error);
      return null;
    }

    lb.state = AssetState.CORE;
    return lb;
  }

  /** @param {string[]} row */
  static fromLocal(row) {
    const lb = new Leaderboard();
    lb.id = +row[0].slice(1);
    lb.title = row[6];
    lb.desc = row[7];
    lb.format = FormatTypeMap[row[5]];
    lb.lower_is_better = row[8] === "1";

    try {
      lb.components = {
        STA: Logic.fromString(row[1], false),
        CAN: Logic.fromString(row[2], false),
        SUB: Logic.fromString(row[3], false),
        VAL: Logic.fromString(row[4], true),
      };
    } catch (error) {
      console.error(error);
      return null;
    }

    lb.state = AssetState.LOCAL;
    return lb;
  }

  #usesFastWords() {
    const FAST_WORDS = ["fast", "quick", "speed", "rush", "hurry", "rapid"];
    return FAST_WORDS.some(
      (x) => this.desc.toLowerCase().includes(x) || this.title.toLowerCase().includes(x),
    );
  }

  getType() {
    if (this.#usesFastWords()) {
      return "speedrun";
    }
    if (this.format.category === "time") {
      return this.lower_is_better ? "speedrun" : "survival";
    }
    return this.lower_is_better ? "min score" : "high score";
  }
}

/** @param {string} line */
function parseColons(line) {
  /** @type {string[]} */
  const res = [];
  let start = 0,
    inquotes = false;

  const chars = Array.from(line + ":");
  for (const entry of chars.entries()) {
    let ci = entry[0];
    const ch = entry[1];
    if (start > ci) {
      continue;
    } else if (start === ci && !inquotes && ch === '"') {
      inquotes = true;
      continue;
    } else if ((inquotes && ch === '"' && line[ci - 1] !== "\\") || (!inquotes && ch === ":")) {
      if (inquotes) {
        ci += 1;
      }
      let x = chars.slice(start, ci).join("");
      if (inquotes) {
        x = JSON.parse(x);
      }

      res.push(x);
      start = ci + 1;
      inquotes = false;
    }
  }
  return res;
}

export class AchievementSet {
  /** @type {number | undefined} */
  id;
  /** @type {string | null} */
  title = null;
  /** @type {string | null} */
  icon = null;
  /** @type {Console | null} */
  console = null;
  /** @type {Map<number, Achievement>} */
  achievements = new Map();
  /** @type {Map<number, Leaderboard>} */
  leaderboards = new Map();
  // Set by assess_game in feedback.js.
  /** @type {Assessment<SetStats>} */
  feedback;

  constructor() {}
  /** @param {AchievementSetJSON} json */
  addJSON(json) {
    this.id = json.ID;
    this.title = json.Title;
    this.icon = json.ImageIconUrl || json.ImageIconURL || null;

    const cid = json.ConsoleId || json.ConsoleID || 0;
    this.console = cid in ConsoleMap ? ConsoleMap[cid] : null;

    /** @type {AchievementJSON[]} */
    const achJson = [];
    /** @type {LeaderboardJSON[]} */
    const ldbJson = [];
    // The `in` checks below guard each optional key.
    if ("Achievements" in json) {
      achJson.push(.../** @type {AchievementJSON[]} */ (json.Achievements));
    }
    if ("Leaderboards" in json) {
      ldbJson.push(.../** @type {LeaderboardJSON[]} */ (json.Leaderboards));
    }
    if ("Sets" in json) {
      for (const set of /** @type {SubsetJSON[]} */ (json.Sets)) {
        achJson.push(...set.Achievements);
        ldbJson.push(...set.Leaderboards);
      }
    }

    for (const [i, x] of achJson.entries()) {
      const asset = Achievement.fromJSON(x);
      if (!asset || !asset.needsFeedback()) {
        continue;
      }
      asset.index = i; // to preserve order from json file
      this.achievements.set(asset.id || asset.index, asset);
    }

    for (const [i, x] of ldbJson.entries()) {
      const asset = Leaderboard.fromJSON(x);
      if (x.Hidden || !asset || !asset.needsFeedback()) {
        continue;
      }
      asset.index = i; // to preserve order from json file
      this.leaderboards.set(asset.id || asset.index, asset);
    }

    return this;
  }

  /**
   * @param {string} txt
   * @param {CodeNoteSet} notes
   */
  addLocal(txt, notes) {
    // An empty file has no lines and throws on lines[1].
    const lines = /** @type {RegExpMatchArray} */ (txt.match(/[^\r\n]+/g));
    this.title = lines[1];
    for (let i = 2; i < lines.length; i++) {
      const row = parseColons(lines[i]);
      let asset;
      switch (row[0][0]) {
        case "M": // local memory region
          break;
        case "N": // local code note
          notes.add(new CodeNote(row[1], row[2], null));
          break;
        case "L": // leaderboard
          asset = Leaderboard.fromLocal(row);
          if (!asset || !asset.needsFeedback()) {
            continue;
          }
          asset.index = i + 1_000_000; // preserve order from file
          this.leaderboards.set(asset.id || asset.index, asset);
          break;
        default: // achievement
          asset = Achievement.fromLocal(row);
          if (!asset || !asset.needsFeedback()) {
            continue;
          }
          asset.index = i + 1_000_000; // preserve order from file
          this.achievements.set(asset.id || asset.index, asset);
          break;
      }
    }
    return this;
  }

  getAchievements() {
    return [...this.achievements.values()];
  }
  getLeaderboards() {
    return [...this.leaderboards.values()];
  }
}

/** @typedef {{ node: NoteNode, offset: number }} NoteMatch */
/** @typedef {{ type: "base" | "offset", value: number }} ChainPart */

// Represents a node in the pointer tree structure (e.g., +0x4).
export class NoteNode {
  offset = "";
  description = "";
  size = 1; // Size in bytes covered by this note (default 1)
  rawLineIndex = 0;
  indentLevel = 0;
  content = "";
  /** @type {NoteNode | null} */
  parent = null;
  /** @type {NoteNode[]} */
  children = [];
  /** @type {NoteKind} */
  kind = NoteKind.VALUE;
  stride = 0;
  /** @type {string | null} */
  fieldPrefix = null;
  hasExplicitLayout = false;
  isExplicitPointer = false;

  // Determines a node's size, kind, and stride from its note text.
  constructor(text = "") {
    const header = text.split(/\r\n|\r|\n/, 1)[0];
    const { type, size, stride } = CodeNote.parseSize(header);
    this.size = size;
    this.hasExplicitLayout = stride > 0;
    const scalar = type !== null || /\bascii\b/i.test(header);
    this.stride = stride || (!scalar && size > 4 ? size : 0);
    this.isExplicitPointer = /ptr|pointer/i.test(header);
    this.kind = this.isExplicitPointer
      ? NoteKind.POINTER
      : this.stride
        ? NoteKind.ARRAY
        : NoteKind.VALUE;
    // Legacy implicit pointer: a line starts with decoration followed by '+' and a digit.
    // Start after a line ending so the header cannot establish child indentation.
    if (
      this.kind === NoteKind.VALUE &&
      this.size <= 4 &&
      /(?:\r\n|\r|\n)[^\w\r\n]*\+\d/.test(text)
    ) {
      this.kind = NoteKind.POINTER;
    }
  }

  // Finds a field at a byte offset, resolving inline arrays without following pointers.
  /**
   * @param {number} offset
   * @returns {NoteMatch | null}
   */
  atOffset(offset) {
    if (this.kind === NoteKind.VALUE) {
      return null;
    }
    if (this.kind === NoteKind.ARRAY) {
      if (offset < 0 || offset >= this.size) {
        return null;
      }
      offset %= this.stride;
      if (!this.children.length) {
        return { node: this, offset };
      }
    }
    const child =
      this.children.find((n) => parseOff(n.offset) === offset) ??
      this.children.find(
        (n) => offset >= parseOff(n.offset) && offset < parseOff(n.offset) + n.size,
      );
    if (!child) {
      return null;
    }
    const relative = offset - parseOff(child.offset);
    return child.kind === NoteKind.ARRAY
      ? child.atOffset(relative)
      : { node: child, offset: relative };
  }

  toString() {
    if (!this.description || this.description.trim() === "") {
      return this.offset;
    }
    return `${this.offset} | ${this.description}`;
  }
}

// Parses raw Code Note text into a hierarchical tree of NoteNodes.
// Handles standard RetroAchievements pointer notation (indentation with dots/pluses).
class PointerTreeParser {
  // Main entry point: Converts a multiline string into a flat list of nodes
  // preserving hierarchy via Parent/Children references.
  /** @param {string} noteText */
  static parseNoteText(noteText) {
    if (!noteText) {
      return [];
    }

    const lines = noteText.split(/\r\n|\r|\n/);
    // Create a root node that represents the "Base" of the note.
    const root = new NoteNode(noteText);
    root.offset = "(Default)";
    root.description = "Full Note";
    root.indentLevel = -2;
    root.content = noteText;

    const stack = [root];

    /** @type {NoteNode | null} */
    let lastAddedNode = null;

    // Structural prefixes end in ASCII '+', '-', or '|', immediately followed by an offset.
    // Group 1: Nesting prefix (e.g. '+', '+|', or '+|+'), including a negative offset's sign.
    // Group 2: Decimal or hexadecimal offset magnitude.
    // Group 3: Optional separator ('|', '=', or ':').
    // Group 4: Field description. The boundary check prevents partial numeric matches.
    const offsetRegex =
      /^([.+|\s\u2500-\u257F-]*)(-?(?:0x[0-9A-Fa-f]+|\d+))(?![A-Za-z0-9])\s*([|=:])?\s*(.*)$/;

    // Group 1: Leading indentation/decorative characters to remove from prose and enums.
    // ASCII '|' is excluded because it marks array fields, not decorative indentation.
    const prefixStripRegex = /^([.+\s\u2500-\u257F]+)/;

    for (let i = 1; i < lines.length; i++) {
      // trimEnd instead of trim ensures leading spaces/visual depth are preserved for the regex
      const line = lines[i].trimEnd();
      if (!line) {
        continue;
      }

      const match = line.match(offsetRegex);
      let isNode = false;
      let parentIndex = stack.length - 1;

      if (match) {
        const rawPrefix = match[1];
        const prefix = rawPrefix.replace(/-$/, "+");
        const marker = prefix.at(-1);
        if (marker === "+" || marker === "|") {
          while (parentIndex > 0 && stack[parentIndex].indentLevel >= prefix.length) {
            parentIndex--;
          }
          const parent = stack[parentIndex];
          const inferredPointer =
            parent.kind === NoteKind.VALUE && marker === "+" && parent.size <= 4;
          isNode =
            (parent.kind !== NoteKind.VALUE || inferredPointer) &&
            (parent.fieldPrefix === null || parent.fieldPrefix === prefix);
          if (isNode) {
            if (inferredPointer) {
              parent.kind = NoteKind.POINTER;
            }
            parent.fieldPrefix = prefix;
          }
        }
      }

      if (match && isNode) {
        const indentStr = match[1];
        const offsetLiteral = match[2];
        let desc = match[4];
        // Natural depth tracking: visual prefix length dictates the hierarchy level
        const indent = indentStr.length;

        const offsetValue = indentStr.endsWith("-")
          ? -Number(offsetLiteral)
          : Number(offsetLiteral);

        // Strip leading separators (- : =) just in case
        while (
          desc.length > 0 &&
          (desc[0] === "-" || desc[0] === ":" || desc[0] === "=" || /\s/.test(desc[0]))
        ) {
          desc = desc.slice(1);
        }
        desc = desc.trim();

        // Normalization
        const offset =
          offsetValue < 0 ? `-0x${(-offsetValue).toString(16)}` : `+0x${offsetValue.toString(16)}`;
        const node = new NoteNode(desc);
        node.offset = offset;
        node.description = desc;
        node.rawLineIndex = i;
        node.indentLevel = indent;

        // Tree Construction
        stack.length = parentIndex + 1;
        // The stack always keeps the root node.
        const parent = /** @type {NoteNode} */ (stack.at(-1));
        node.parent = parent;
        parent.children.push(node);

        stack.push(node);
        lastAddedNode = node;
      } else {
        // Append to content of most recent node
        if (lastAddedNode) {
          if (lastAddedNode.content.length > 0) {
            lastAddedNode.content += "\n";
          }
          // Remove structural prefixes (like │ ) from description content to keep tooltips clean
          const cleanContentLine = line.replace(prefixStripRegex, "").trimStart();
          lastAddedNode.content += cleanContentLine;
        }
      }
    }

    /** @type {NoteNode[]} */
    const nodes = [];
    PointerTreeParser.collectAllNodes(root, nodes);
    return nodes;
  }

  /**
   * @param {NoteNode} node
   * @param {NoteNode[]} flatList
   */
  static collectAllNodes(node, flatList) {
    flatList.push(node);
    for (const child of node.children) {
      PointerTreeParser.collectAllNodes(child, flatList);
    }
  }
}

/**
 * A note stored at 0x00000000 can be tagged as containing set-wide notes.
 * Such a section starts on any line whose initial content is "[General game notes]".
 * @see https://docs.retroachievements.org/guidelines/content/refactor-requirements.html#general-game-note
 */
const GENERAL_GAME_NOTES_HEADER_PATTERN = /^[ \t]*\[general game notes\]/im;

export class CodeNote {
  /** @type {number} */
  addr;
  size = 1;
  /** @type {MemSize | null} null means unknown */
  type = null;
  note = "";
  addressNote = ""; // the portion of the note that describes this address
  hasGeneralGameNotes = false;
  /** @type {string | null | undefined} */
  author = "";
  /** @type {{ literal: string, value: number, meaning: string }[] | null} */
  enum = null;
  /** @type {(Achievement | Leaderboard | string)[]} */
  assetList = [];

  // Holds the parsed tree structure of the note
  /** @type {NoteNode[]} */
  noteNodes = [];

  /**
   * @param {number | string} addr
   * @param {string} note
   * @param {string | null} [author]
   */
  constructor(addr, note, author) {
    this.addr = +addr;
    this.note = note;
    this.author = author;

    [this.addressNote, this.hasGeneralGameNotes] = CodeNote.splitGeneralGameNotes(this.addr, note);
    [this.type, this.size] = CodeNote.getSize(this.addressNote);
    this.noteNodes = PointerTreeParser.parseNoteText(this.addressNote);
    if (this.noteNodes[0]?.kind === NoteKind.VALUE) {
      this.enum = CodeNote.parseEnumerations(this.addressNote);
    }
  }

  /**
   * @param {number} addr
   * @param {string} note
   * @returns {[string, boolean]}
   */
  static splitGeneralGameNotes(addr, note) {
    const headerMatch = addr === 0 ? note.match(GENERAL_GAME_NOTES_HEADER_PATTERN) : null;
    if (!headerMatch) {
      return [note, false];
    }
    return [note.slice(0, headerMatch.index), true];
  }

  isGeneralGameNotesOnly() {
    return this.hasGeneralGameNotes && this.addressNote.trim() === "";
  }

  // Resolves pointer-chain offsets to a documented field.
  // baseOffset locates the initial read within the root note.
  /**
   * @param {number[]} [offsets]
   * @param {number | null} [baseOffset]
   */
  resolve(offsets = [], baseOffset = null) {
    if (!this.noteNodes.length) {
      return null;
    }
    /** @type {NoteMatch | null} */
    let match = { node: this.noteNodes[0], offset: 0 };
    if (!offsets.length && baseOffset !== null) {
      if (baseOffset < 0 || baseOffset >= this.size) {
        return null;
      }
      if (match.node.kind === NoteKind.ARRAY) {
        const direct = match.node.atOffset(baseOffset) ?? { node: match.node, offset: baseOffset };
        if (direct?.node === match.node) {
          direct.offset = baseOffset;
        }
        return direct;
      }
      return { node: match.node, offset: baseOffset };
    }
    if (match.node.kind === NoteKind.POINTER && baseOffset !== null && baseOffset !== 0) {
      return null;
    }
    // A chain may start by reading a pointer stored inside a root array.
    if (baseOffset !== null && match.node.kind === NoteKind.ARRAY) {
      match = match.node.atOffset(baseOffset);
      if (!match || match.node.kind !== NoteKind.POINTER || match.offset !== 0) {
        return null;
      }
    }
    for (const offset of offsets) {
      if (match.node.kind === NoteKind.POINTER && match.offset !== 0) {
        return null;
      }
      match = match.node.atOffset(offset);
      if (!match) {
        return null;
      }
    }
    return match;
  }

  getHeader() {
    return this.note.split("\n")[0];
  }
  toRefString() {
    return `note-${this.addr}`;
  }

  isArray() {
    return (
      this.noteNodes[0]?.kind === NoteKind.ARRAY ||
      this.size >= (this.type ? this.type.bytes : 1) * 2
    );
  }

  /** @param {number} addr */
  contains(addr) {
    return addr >= this.addr && addr < this.addr + this.size;
  }

  isProbablePointer() {
    return this.noteNodes[0]?.kind === NoteKind.POINTER;
  }

  isInferredPointer() {
    return this.isProbablePointer() && !this.noteNodes[0].isExplicitPointer;
  }

  /**
   * @param {string} note
   * @returns {[MemSize | null, number]}
   */
  static getSize(note) {
    const { type, size } = CodeNote.parseSize(note);
    return [type, size];
  }

  // Reads scalar size and explicit record stride in the order they appear in the header.
  /** @param {string} note */
  static parseSize(note) {
    let bytes = 1;
    let stride = 0;
    let elementCount = 0;
    /** @type {MemSize | null} */
    let memSize = null;

    const sNote = note.split(/\r\n|\r|\n/, 1)[0].toLowerCase();
    if (sNote.length < 4) {
      return { type: null, size: 1, stride: 0 };
    }

    let bytesFromBits = false;
    let foundSize = false;
    let prevWordIsSize = false;
    let prevWordIsNumber = false;

    let prevWord = "";
    for (const m of sNote.matchAll(/((\d+)|([a-z]+)|.)/gi)) {
      const word = m[1];
      const wordIsNumber = m[1] === m[2];
      let wordIsSize = false;

      if (wordIsNumber) {
        const num = +word;
        if (prevWord === "mbf") {
          if (num === 32 || num === 40) {
            bytes = num / 8;
            memSize = MemSize.MBF32;
            wordIsSize = true;
            foundSize = true;
          }
        } else if (prevWord === "double" && num === 32) {
          bytes = num / 8;
          memSize = MemSize.DBL32;
          wordIsSize = true;
          foundSize = true;
        } else if (num === 4 && ["lower", "upper"].includes(prevWord)) {
          bytes = 1;
          memSize = MemSize.BYTE;
          wordIsSize = true;
          foundSize = true;
        }
      } else if (prevWordIsSize) {
        if (word === "float") {
          if (memSize === MemSize.DWORD) {
            memSize = MemSize.FLOAT;
            wordIsSize = true;
          }
        } else if (word === "double") {
          if (memSize === MemSize.DWORD || bytes === 8) {
            memSize = MemSize.DBL32;
            wordIsSize = true;
          }
        } else if (word === "be" || word === "bigendian") {
          switch (memSize) {
            case MemSize.WORD:
              memSize = MemSize.WORD_BE;
              break;
            case MemSize.TBYTE:
              memSize = MemSize.TBYTE_BE;
              break;
            case MemSize.DWORD:
              memSize = MemSize.DWORD_BE;
              break;
            case MemSize.FLOAT:
              memSize = MemSize.FLOAT_BE;
              break;
            case MemSize.DBL32:
              memSize = MemSize.DBL32_BE;
              break;
            default:
              break;
          }
        } else if (word === "le") {
          if (memSize === MemSize.MBF32) {
            memSize = MemSize.MBF32_LE;
          }
        } else if (word === "mbf") {
          if (bytes === 4 || bytes === 5) {
            memSize = MemSize.MBF32;
          }
        } else if (word === "struct" || word === "structure") {
          stride ||= bytes;
          memSize = null;
        }
      } else if (prevWordIsNumber) {
        const num = +prevWord;
        if (word === "bit" || word === "bits") {
          if (!foundSize) {
            bytes = Math.floor((num + 7) / 8);
            memSize = null;
            bytesFromBits = true;
            wordIsSize = true;
            foundSize = true;
          }
        } else if (word === "byte" || word === "bytes") {
          if (!foundSize || bytesFromBits) {
            bytes = num;
            memSize = null;
            bytesFromBits = false;
            wordIsSize = true;
            foundSize = true;
          }
        } else if (word === "x" && !foundSize) {
          elementCount = num;
        }

        if (
          wordIsSize &&
          elementCount > 0 &&
          bytes > 0 &&
          Number.isSafeInteger(elementCount * bytes)
        ) {
          stride = bytes;
          bytes *= elementCount;
          memSize = null;
        } else if (wordIsSize) {
          switch (bytes) {
            case 0:
              bytes = 1;
              break;
            case 1:
              memSize = MemSize.BYTE;
              break;
            case 2:
              memSize = MemSize.WORD;
              break;
            case 3:
              memSize = MemSize.TBYTE;
              break;
            case 4:
              memSize = MemSize.DWORD;
              break;
            default:
              memSize = null;
              break;
          }
        }
      } else if (word === "float") {
        if (!foundSize) {
          bytes = 4;
          memSize = MemSize.FLOAT;
          wordIsSize = true;

          if (prevWord === "be" || prevWord === "bigendian") {
            memSize = MemSize.FLOAT_BE;
          }
        }
      } else if (word === "double") {
        if (!foundSize) {
          bytes = 8;
          memSize = MemSize.DBL32;
          wordIsSize = true;

          if (prevWord === "be" || prevWord === "bigendian") {
            memSize = MemSize.DBL32_BE;
          }
        }
      } else if (word.startsWith("bitflag") || word.startsWith("bitfield")) {
        if (!foundSize) {
          memSize = MemSize.BYTE;
          wordIsSize = true;
        }
      }

      if (wordIsSize || (!wordIsNumber && !["x", " ", "-"].includes(word))) {
        elementCount = 0;
      }
      if (word !== " " && word !== "-") {
        prevWordIsSize = wordIsSize;
        prevWordIsNumber = wordIsNumber;
        prevWord = word;
      }
    }

    return { type: memSize, size: bytes, stride };
  }

  /** @param {string} note */
  static parseEnumerations(note) {
    // Regex explanation:
    // Prefix: Allows whitespace, traditional tree chars, and Unicode box drawing (\u2500-\u257F)
    // Group 1: The value (Hex like 0x10, Float like 0.5, or Dec like 16)
    // Group 2: The delimiter (accepts =, :, |, or -)
    // Group 3: The label (everything after the delimiter)
    const ENUM_LINE_RE =
      /^[.+\s\u2500-\u257F]*((?:(?:0x)?[0-9a-f]+|[-+]?[0-9]*\.?[0-9]+)+)\s*([:=|-])\s*(.+)$/i;

    const lines = note.split("\n");
    const enumerations = [];
    let isHex = false;

    for (let i = 1; i < lines.length; i++) {
      const match = lines[i].match(ENUM_LINE_RE);
      if (!match) {
        continue;
      }

      const literal = match[1];
      const meaning = match[3].trim();

      let value;
      if (literal.toLowerCase().startsWith("0x")) {
        value = Number.parseInt(literal, 16);
        isHex = true;
      } else if (literal.includes(".")) {
        value = Number.parseFloat(literal);
      } else {
        value = Number.parseInt(literal, isHex ? 16 : 10);
      }

      if (!Number.isNaN(value)) {
        enumerations.push({ literal, value, meaning });
      }
    }

    return enumerations.length >= 2 ? enumerations : null;
  }
}

// Helper to parse offset string like "+0x10" or "-0x4" -> integer
/** @param {string} s */
const parseOff = (s) => {
  let clean = s.replaceAll(/[+\-\s]/g, "");
  if (clean.toLowerCase().startsWith("0x")) {
    clean = clean.slice(2);
  }
  let v = Number.parseInt(clean, 16);
  if (s.includes("-")) {
    v = -v;
  }
  return Number.isNaN(v) ? 0 : v;
};

/** @extends {Array<CodeNote>} */
export class CodeNoteSet extends Array {
  // Set by assess_game in feedback.js.
  /** @type {Assessment<CodeNoteStats>} */
  feedback;

  clear() {
    this.length = 0;
  }

  /** @param {CodeNote} note */
  add(note) {
    for (let i = 0; i < this.length; i++) {
      if (this[i].addr === note.addr) {
        return (this[i] = note);
      }
    }

    this.push(note);
    for (let i = this.length - 1; i > 0 && this[i].addr < this[i - 1].addr; i--) {
      const t = this[i];
      this[i] = this[i - 1];
      this[i - 1] = t;
    }
  }

  /** @param {number} addr */
  get(addr) {
    for (let i = this.length - 1; i >= 0; i--) {
      if (this[i].contains(addr)) {
        return this[i];
      }
    }
    return null;
  }

  /**
   * @param {number} addr
   * @param {ChainPart[]} [chainInfo]
   */
  get_text(addr, chainInfo = []) {
    // 1. Determine Chain Context
    let baseAddr;
    let offsets = [];

    if (chainInfo.length > 0) {
      // Chain Logic: Base -> Intermediate Offsets -> Final Offset (addr)
      const baseObj = chainInfo[0];
      baseAddr = baseObj.value;
      offsets = chainInfo.slice(1).map((c) => c.value);
      offsets.push(addr);
    } else {
      // Direct Lookup
      const note = this.get(addr);
      if (!note) {
        return null;
      }
      if (note.noteNodes[0]?.kind !== NoteKind.ARRAY) {
        return note.note;
      }
      const match = note.resolve([], addr - note.addr);
      if (match?.node === note.noteNodes[0]) {
        return note.note;
      }
      return match ? [match.node.description, match.node.content].filter(Boolean).join("\n") : null;
    }

    const base_hex = "0x" + baseAddr.toString(16);
    const offsets_str = offsets.map((o) => `+0x${o.toString(16)}`).join(" ");
    const header = `[Indirect from ${base_hex} ${offsets_str}]\n`;

    // 2. Resolve Base Note & Redirects
    let note = this.get(baseAddr);
    const sourceAddress = note?.addr ?? baseAddr;
    let redirects = 0;
    while (note && redirects < 5) {
      const match = note.note.match(/refer to \$0x([0-9a-fA-F]+)/i);
      if (match) {
        const target = Number.parseInt(match[1], 16);
        const targetNote = this.get(target);
        if (targetNote) {
          note = targetNote;
          redirects++;
          continue;
        }
      }
      break;
    }

    // 3. Resolve inline array fields without adding a pointer dereference.
    const foundNode = note?.resolve(offsets, baseAddr - sourceAddress)?.node;

    // Successfully traversed chain and found a documented inner node
    if (foundNode) {
      let desc = foundNode.description || "";
      if (foundNode.content) {
        if (desc.length > 0) {
          desc += "\n";
        }
        desc += foundNode.content;
      }
      return header + desc;
    }

    // 4. FALLBACK: Direct Note Lookup
    // If chain traversal failed (e.g. Array Indexing where the array base isn't a documented
    // child of the index note), check if the target address has its own distinct code note!
    const directNote = this.get(addr);
    if (directNote) {
      return header + directNote.note;
    }

    return null;
  }
}

// https://github.com/RetroAchievements/RAIntegration/blob/8a26afb6adb27e22c737a6006344abce8f24c21f/tests/data/models/CodeNoteModel_Tests.cpp#L53
// oxlint-disable-next-line no-unused-vars
function testCodeNotes() {
  let count = 0,
    fails = 0;
  /**
   * @param {string} note
   * @param {number} size
   * @param {MemSize | null} type
   */
  function _testNote(note, size, type) {
    const cn = new CodeNote(0x0, note);
    const res = cn.size === size && cn.type === type ? "PASS" : "FAIL";

    // oxlint-disable-next-line no-console
    console.log(note, "-->", size, type);
    // oxlint-disable-next-line no-console
    console.log(res, cn);

    count += 1;
    if (!(cn.size === size && cn.type === type)) {
      fails += 1;
    }
  }

  _testNote("", 1, null);
  _testNote("Test", 1, null);
  _testNote("16-bit Test", 2, MemSize.WORD);
  _testNote("Test 16-bit", 2, MemSize.WORD);
  _testNote("Test 16-bi", 1, null);
  _testNote("[16-bit] Test", 2, MemSize.WORD);
  _testNote("[16 bit] Test", 2, MemSize.WORD);
  _testNote("[16 Bit] Test", 2, MemSize.WORD);
  _testNote("[24-bit] Test", 3, MemSize.TBYTE);
  _testNote("[32-bit] Test", 4, MemSize.DWORD);
  _testNote("[32 bit] Test", 4, MemSize.DWORD);
  _testNote("[32bit] Test", 4, MemSize.DWORD);
  _testNote("Test [16-bit]", 2, MemSize.WORD);
  _testNote("Test (16-bit)", 2, MemSize.WORD);
  _testNote("Test (16 bits)", 2, MemSize.WORD);
  _testNote("[64-bit] Test", 8, null);
  _testNote("[128-bit] Test", 16, null);
  _testNote("[17-bit] Test", 3, MemSize.TBYTE);
  _testNote("[100-bit] Test", 13, null);
  _testNote("[0-bit] Test", 1, null);
  _testNote("[1-bit] Test", 1, MemSize.BYTE);
  _testNote("[4-bit] Test", 1, MemSize.BYTE);
  _testNote("[8-bit] Test", 1, MemSize.BYTE);
  _testNote("[9-bit] Test", 2, MemSize.WORD);
  _testNote("bit", 1, null);
  _testNote("9bit", 2, MemSize.WORD);
  _testNote("-bit", 1, null);

  _testNote("[16-bit BE] Test", 2, MemSize.WORD_BE);
  _testNote("[24-bit BE] Test", 3, MemSize.TBYTE_BE);
  _testNote("[32-bit BE] Test", 4, MemSize.DWORD_BE);
  _testNote("Test [32-bit BE]", 4, MemSize.DWORD_BE);
  _testNote("Test (32-bit BE)", 4, MemSize.DWORD_BE);
  _testNote("Test 32-bit BE", 4, MemSize.DWORD_BE);
  _testNote("[16-bit BigEndian] Test", 2, MemSize.WORD_BE);
  _testNote("[16-bit-BE] Test", 2, MemSize.WORD_BE);
  _testNote("[4-bit BE] Test", 1, MemSize.BYTE);

  _testNote("8 BYTE Test", 8, null);
  _testNote("Test 8 BYTE", 8, null);
  _testNote("Test 8 BYT", 1, null);
  _testNote("[2 Byte] Test", 2, MemSize.WORD);
  _testNote("[4 Byte] Test", 4, MemSize.DWORD);
  _testNote("[4 Byte - Float] Test", 4, MemSize.FLOAT);
  _testNote("[8 Byte] Test", 8, null);
  _testNote("[100 Bytes] Test", 100, null);
  _testNote("[2 byte] Test", 2, MemSize.WORD);
  _testNote("[2-byte] Test", 2, MemSize.WORD);
  _testNote("Test (6 bytes)", 6, null);
  _testNote("[2byte] Test", 2, MemSize.WORD);

  _testNote("[float] Test", 4, MemSize.FLOAT);
  _testNote("[float32] Test", 4, MemSize.FLOAT);
  _testNote("Test float", 4, MemSize.FLOAT);
  _testNote("Test floa", 1, null);
  _testNote("is floating", 1, null);
  _testNote("has floated", 1, null);
  _testNote("16-afloat", 1, null);
  _testNote("[float be] Test", 4, MemSize.FLOAT_BE);
  _testNote("[float bigendian] Test", 4, MemSize.FLOAT_BE);
  _testNote("[be float] Test", 4, MemSize.FLOAT_BE);
  _testNote("[bigendian float] Test", 4, MemSize.FLOAT_BE);
  _testNote("[32-bit] pointer to float", 4, MemSize.DWORD);

  _testNote("[64-bit double] Test", 8, MemSize.DBL32);
  _testNote("[64-bit double BE] Test", 8, MemSize.DBL32_BE);
  _testNote("[double] Test", 8, MemSize.DBL32);
  _testNote("[double BE] Test", 8, MemSize.DBL32_BE);
  _testNote("[double32] Test", 4, MemSize.DBL32);
  _testNote("[double32 BE] Test", 4, MemSize.DBL32_BE);
  _testNote("[double64] Test", 8, MemSize.DBL32);

  _testNote("[MBF32] Test", 4, MemSize.MBF32);
  _testNote("[MBF40] Test", 5, MemSize.MBF32);
  _testNote("[MBF32 float] Test", 4, MemSize.MBF32);
  _testNote("[MBF80] Test", 1, null);
  _testNote("[MBF320] Test", 1, null);
  _testNote("[MBF-32] Test", 4, MemSize.MBF32);
  _testNote("[32-bit MBF] Test", 4, MemSize.MBF32);
  _testNote("[40-bit MBF] Test", 5, MemSize.MBF32);
  _testNote("[MBF] Test", 1, null);
  _testNote("Test MBF32", 4, MemSize.MBF32);
  _testNote("[MBF32 LE] Test", 4, MemSize.MBF32_LE);
  _testNote("[MBF40-LE] Test", 5, MemSize.MBF32_LE);

  _testNote("42=bitten", 1, null);
  _testNote("42-bitten", 1, null);
  _testNote("bit by bit", 1, null);
  _testNote("bit1=chest", 1, null);

  _testNote("Bite count (16-bit)", 2, MemSize.WORD);
  _testNote("Number of bits collected (32 bits)", 4, MemSize.DWORD);

  _testNote("100 32-bit pointers [400 bytes]", 400, null);
  _testNote("[400 bytes] 100 32-bit pointers", 400, null);

  _testNote("[lower4] score digit 1", 1, MemSize.BYTE);
  _testNote("[upper4] score digit 2", 1, MemSize.BYTE);
  _testNote("lower 4-byte value", 1, MemSize.BYTE);
  _testNote("lower (4-byte) value", 4, MemSize.DWORD);

  // oxlint-disable-next-line no-console
  console.log(fails + "/" + count + " failed");
}

class LookupEntry {
  /**
   * @param {string} keyString
   * @param {string} value
   * @param {string | null} comment
   * @param {number} keyValue
   * @param {number | null} keyValueEnd
   */
  constructor(keyString, value, comment, keyValue, keyValueEnd) {
    this.keyString = keyString;
    this.value = value;
    this.comment = comment;
    this.keyValue = keyValue;
    this.keyValueEnd = keyValueEnd;
  }
}

export class RichPresenceLookup {
  #ref = "";
  /** @param {string} name */
  constructor(name) {
    this.name = name;
    this.format = "VALUE";
    /** @type {string | null} */
    this.defaultVal = null;
    /** @type {LookupEntry[]} */
    this.entries = [];
    this.#ref = crypto.randomUUID();
  }
  isFormatter() {
    return this.entries?.length === 0 && this.defaultVal === null;
  }
  toRefString() {
    return `lookup-${this.#ref}`;
  }
}

export class RichPresenceDisplayPart {
  /**
   * @param {boolean} isMacro
   * @param {string} text
   */
  constructor(isMacro, text, parameter = "") {
    this.isMacro = isMacro;
    this.text = text;
    this.parameter = parameter;
    /** @type {Logic | null} */
    this.logic = null;
    if (isMacro && parameter) {
      try {
        this.logic = Logic.fromString(parameter, true);
      } catch {
        //
      }
    }
  }
}

export class RichPresenceDisplayString {
  #ref = "";
  constructor() {
    this.isDefault = false;
    this.conditionStr = "";
    /** @type {Logic | null} */
    this.condition = null; // AutoCR Logic object
    /** @type {RichPresenceDisplayPart[]} */
    this.parts = [];
    this.#ref = crypto.randomUUID();
  }
  toRefString() {
    return `display-${this.#ref}`;
  }
}

class RichPresenceParser {
  /** @param {string} input */
  static tryParseUInt(input) {
    const clean = input.trim();
    if (clean.toLowerCase().startsWith("0x")) {
      const val = Number.parseInt(clean.slice(2), 16);
      return Number.isNaN(val) ? null : val;
    }
    const val = Number.parseInt(clean, 10);
    return Number.isNaN(val) ? null : val;
  }

  /**
   * @param {string} keyString
   * @returns {{ start: number, end: number | null, valid: true } | { valid: false }}
   */
  static parseKeyString(keyString) {
    const rangeParts = keyString.split("-");
    if (rangeParts.length === 2) {
      const start = this.tryParseUInt(rangeParts[0]);
      const end = this.tryParseUInt(rangeParts[1]);
      if (start !== null && end !== null && start <= end) {
        return { start, end, valid: true };
      }
    } else {
      const key = this.tryParseUInt(keyString);
      if (key !== null) {
        return { start: key, end: null, valid: true };
      }
    }
    return { valid: false };
  }
}

export class LookupRange {
  /** @type {number | null} */
  start = null;
  /** @type {number | null} */
  end = null;
  /** @type {string} */
  value;
  /**
   * @param {number | null} start
   * @param {number | null} end
   * @param {string} value
   */
  constructor(start, end, value) {
    this.start = start;
    this.end = end;
    this.value = value;
  }
}

/** @typedef {{ name: string, calc: Logic }} RichPresenceDisplayLookup */
/** @typedef {{ condition: Logic | null, string: string, lookups: RichPresenceDisplayLookup[] }} RichPresenceDisplay */

export class RichPresence {
  text = "";
  // Set by assess_rich_presence in feedback.js.
  /** @type {Assessment<RichPresenceStats>} */
  feedback;

  // --- NEW ARCHITECTURE (RARP Editor) ---
  /** @type {RichPresenceLookup[]} */
  scriptLookups = [];
  /** @type {RichPresenceDisplayString[]} */
  displayStrings = [];

  // --- OLD ARCHITECTURE ---
  /** @type {Record<string, FormatType | null>} */
  macros = {
    Number: FormatType.VALUE,
    Unsigned: FormatType.UNSIGNED,
    Score: FormatType.SCORE,
    Centiseconds: FormatType.MILLISECS,
    Seconds: FormatType.SECS,
    Minutes: FormatType.MINUTES,
    Fixed1: FormatType.FIXED1,
    Fixed2: FormatType.FIXED2,
    Fixed3: FormatType.FIXED3,
    Float1: FormatType.FLOAT1,
    Float2: FormatType.FLOAT2,
    Float3: FormatType.FLOAT3,
    Float4: FormatType.FLOAT4,
    Float5: FormatType.FLOAT5,
    Float6: FormatType.FLOAT6,
    ASCIIChar: FormatType.ASCIICHAR,
    UnicodeChar: FormatType.UNICODECHAR,
  };
  /** @type {Set<string>} */
  custom_macros = new Set();
  /** @type {Map<string, LookupRange[]>} */
  lookups = new Map();
  /** @type {RichPresenceDisplay[]} */
  display = [];

  constructor() {}

  /** @param {string} txt */
  static fromText(txt) {
    const rp = new RichPresence();
    rp.text = txt;

    const lines = txt.split(/\r\n|\n|\r/);
    /** @type {"Lookup" | "Format" | "Display" | null} */
    let currentSection = null;
    /** @type {RichPresenceLookup | null} */
    let currentLookup = null;
    /** @type {string | null} */
    let currentComment = null;

    for (const line of lines) {
      let trimmed = line.trimStart();

      if (trimmed.includes("//")) {
        const commentIndex = trimmed.indexOf("//");
        currentComment = trimmed.slice(commentIndex + 2).trim();
        trimmed = trimmed.slice(0, commentIndex).trim();
      }

      if (!trimmed) {
        continue;
      }

      if (trimmed.startsWith("Lookup:")) {
        currentSection = "Lookup";
        const name = trimmed.slice(7).trim();
        currentLookup = new RichPresenceLookup(name);
        rp.scriptLookups.push(currentLookup);
        currentComment = null;
        continue;
      }
      if (trimmed.startsWith("Format:")) {
        currentSection = "Format";
        const name = trimmed.slice(7).trim();
        let lookup = rp.scriptLookups.find((l) => l.name.toLowerCase() === name.toLowerCase());
        if (!lookup) {
          lookup = new RichPresenceLookup(name);
          rp.scriptLookups.push(lookup);
        }
        currentLookup = lookup;
        currentComment = null;
        continue;
      }
      if (trimmed.startsWith("Display:")) {
        currentSection = "Display";
        currentLookup = null;
        currentComment = null;
        continue;
      }

      if (currentSection === "Lookup" && currentLookup) {
        const parts = trimmed.split("=");
        if (parts.length >= 2) {
          // Join back in case value had an '='
          const valStr = parts.slice(1).join("=");
          if (parts[0].trim() === "*") {
            currentLookup.defaultVal = valStr;
          } else {
            // Handle comma-separated keys (e.g. 0x1,0x2=Value)
            const keys = parts[0].split(",");
            for (const rawKey of keys) {
              const keyString = rawKey.trim();
              const parsed = RichPresenceParser.parseKeyString(keyString);
              if (parsed.valid) {
                currentLookup.entries.push(
                  new LookupEntry(keyString, valStr, currentComment, parsed.start, parsed.end),
                );
              }
            }
          }
        }
      } else if (currentSection === "Format" && currentLookup) {
        if (trimmed.startsWith("FormatType=")) {
          currentLookup.format = trimmed.slice(11).trim();
        }
      } else if (currentSection === "Display") {
        const ds = new RichPresenceDisplayString();
        let displayContent = trimmed;

        if (trimmed.startsWith("?")) {
          const qParts = trimmed.split("?");
          if (qParts.length >= 3) {
            ds.conditionStr = qParts[1];
            try {
              ds.condition = Logic.fromString(qParts[1], false);
            } catch {
              //
            }
            displayContent = qParts.slice(2).join("?"); // Everything after 2nd '?'
          } else {
            ds.conditionStr = qParts[1];
            displayContent = "";
          }
        } else {
          ds.isDefault = true;
        }

        // Extract Macros and Static text parts
        const regex = /(@([^()]+)\(([^)]*)\))/g;
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(displayContent)) !== null) {
          if (match.index > lastIndex) {
            ds.parts.push(
              new RichPresenceDisplayPart(false, displayContent.slice(lastIndex, match.index)),
            );
          }
          ds.parts.push(new RichPresenceDisplayPart(true, match[2], match[3]));
          lastIndex = regex.lastIndex;
        }

        if (lastIndex < displayContent.length) {
          ds.parts.push(new RichPresenceDisplayPart(false, displayContent.slice(lastIndex)));
        }

        rp.displayStrings.push(ds);
      }
    }

    // 1. Shim Custom Macros and Formatters
    rp.scriptLookups.forEach((l) => {
      if (l.entries.length === 0 && l.defaultVal === null) {
        rp.custom_macros.add(l.name);
        rp.macros[l.name] = FormatTypeMap[l.format.toUpperCase()] || null;
      }
    });

    // 2. Shim Lookups mapping
    rp.scriptLookups
      .filter((l) => l.entries.length > 0 || l.defaultVal !== null)
      .forEach((l) => {
        /** @type {LookupRange[]} */
        const ranges = [];
        if (l.defaultVal !== null) {
          ranges.push(new LookupRange(null, null, l.defaultVal));
        }
        l.entries.forEach((e) => {
          ranges.push(new LookupRange(e.keyValue, e.keyValueEnd, e.value));
        });
        rp.lookups.set(l.name, ranges);
      });

    // 3. Shim Display array
    rp.display = rp.displayStrings.map((ds) => {
      return {
        condition: ds.condition,
        string: ds.parts.map((p) => (p.isMacro ? `@${p.text}(${p.parameter})` : p.text)).join(""),
        lookups: ds.parts
          .filter((p) => p.isMacro)
          .map((p) => {
            /** @type {Logic | null} */
            let calcLogic = null;
            try {
              calcLogic = Logic.fromString(p.parameter, true);
            } catch {
              //
            }
            return { name: p.text, calc: calcLogic };
          })
          .filter(
            /**
             * @param {{ name: string, calc: Logic | null }} x
             * @returns {x is RichPresenceDisplayLookup}
             */
            (x) => x.calc !== null,
          ),
      };
    });

    return rp;
  }
}
