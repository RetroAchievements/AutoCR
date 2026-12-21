import { NoteKind } from "./note-kind";
import { uniqueId } from "./unique-id";
/** @import { ChainPart, CodeNote, NoteMatch, NoteNode } from "./achievements" */

/** @param {number} addr */
export function toDisplayHex(addr) {
  return "0x" + addr.toString(16).padStart(8, "0");
}

export const ReqAddrType = Object.freeze({ VALUE: 0, CURRENT: 1, PAST: 2 });

export const ReqType = Object.freeze({
  MEM: { name: "Mem", prefix: "", addr: ReqAddrType.CURRENT, cprio: 10 },
  DELTA: { name: "Delta", prefix: "d", addr: ReqAddrType.PAST, cprio: 11 },
  PRIOR: { name: "Prior", prefix: "p", addr: ReqAddrType.PAST, cprio: 11 },
  BCD: { name: "BCD", prefix: "b", addr: ReqAddrType.CURRENT, cprio: 12 },
  INVERT: { name: "Invert", prefix: "~", addr: ReqAddrType.CURRENT, cprio: 12 },

  RECALL: { name: "Recall", prefix: "{recall}", addr: ReqAddrType.VALUE, cprio: 20 },
  VALUE: { name: "Value", prefix: "v", addr: ReqAddrType.VALUE, cprio: 21 },
  FLOAT: { name: "Float", prefix: "f", addr: ReqAddrType.VALUE, cprio: 21 },
});
/** @typedef {(typeof ReqType)[keyof typeof ReqType]} ReqType */

/*
	@property name: flag name
	@property prefix: rcheevos syntax logic prefix
	@property chain: (boolean) does the flag connect this requirement to the next one?
	@property scalable: (boolean) can this requirement have a source modification?
	@property cmod: (boolean) is this a combining modifier flag?
*/
export const ReqFlag = Object.freeze({
  PAUSEIF: { name: "PauseIf", prefix: "P:", chain: false, scalable: false, cmod: false },
  RESETIF: { name: "ResetIf", prefix: "R:", chain: false, scalable: false, cmod: false },
  RESETNEXTIF: { name: "ResetNextIf", prefix: "Z:", chain: true, scalable: false, cmod: false },
  ADDSOURCE: { name: "AddSource", prefix: "A:", chain: true, scalable: true, cmod: true },
  SUBSOURCE: { name: "SubSource", prefix: "B:", chain: true, scalable: true, cmod: true },
  ADDHITS: { name: "AddHits", prefix: "C:", chain: true, scalable: false, cmod: false },
  SUBHITS: { name: "SubHits", prefix: "D:", chain: true, scalable: false, cmod: false },
  ADDADDRESS: { name: "AddAddress", prefix: "I:", chain: true, scalable: true, cmod: true },
  ANDNEXT: { name: "AndNext", prefix: "N:", chain: true, scalable: false, cmod: true },
  ORNEXT: { name: "OrNext", prefix: "O:", chain: true, scalable: false, cmod: true },
  MEASURED: { name: "Measured", prefix: "M:", chain: false, scalable: false, cmod: false },
  MEASUREDP: { name: "Measured%", prefix: "G:", chain: false, scalable: false, cmod: false },
  MEASUREDIF: { name: "MeasuredIf", prefix: "Q:", chain: false, scalable: false, cmod: false },
  TRIGGER: { name: "Trigger", prefix: "T:", chain: false, scalable: false, cmod: false },
  REMEMBER: { name: "Remember", prefix: "K:", chain: true, scalable: true, cmod: false },
});
/** @typedef {(typeof ReqFlag)[keyof typeof ReqFlag]} ReqFlag */

/** @type {Set<ReqFlag | null>} */
export const PAUSERESET = new Set([ReqFlag.RESETIF, ReqFlag.RESETNEXTIF, ReqFlag.PAUSEIF]);

export const MemSize = Object.freeze({
  BYTE: { name: "8-bit", prefix: "0xH", bytes: 1, maxvalue: 0xff },
  WORD: { name: "16-bit", prefix: "0x", bytes: 2, maxvalue: 0xffff },
  TBYTE: { name: "24-bit", prefix: "0xW", bytes: 3, maxvalue: 0xffffff },
  DWORD: { name: "32-bit", prefix: "0xX", bytes: 4, maxvalue: 0xffffffff },
  WORD_BE: { name: "16-bit BE", prefix: "0xI", bytes: 2, maxvalue: 0xffff },
  TBYTE_BE: { name: "24-bit BE", prefix: "0xJ", bytes: 3, maxvalue: 0xffffff },
  DWORD_BE: { name: "32-bit BE", prefix: "0xG", bytes: 4, maxvalue: 0xffffffff },

  LOWER4: { name: "Lower4", prefix: "0xL", bytes: 1, maxvalue: 0xf },
  UPPER4: { name: "Upper4", prefix: "0xU", bytes: 1, maxvalue: 0xf },

  FLOAT: { name: "Float", prefix: "fF", bytes: 4, maxvalue: Number.POSITIVE_INFINITY },
  FLOAT_BE: { name: "Float BE", prefix: "fB", bytes: 4, maxvalue: Number.POSITIVE_INFINITY },
  DBL32: { name: "Double32", prefix: "fH", bytes: 8, maxvalue: Number.POSITIVE_INFINITY },
  DBL32_BE: { name: "Double32 BE", prefix: "fI", bytes: 8, maxvalue: Number.POSITIVE_INFINITY },
  MBF32: { name: "MBF32", prefix: "fM", bytes: 4, maxvalue: Number.POSITIVE_INFINITY },
  MBF32_LE: { name: "MBF32 LE", prefix: "fL", bytes: 4, maxvalue: Number.POSITIVE_INFINITY },

  BIT0: { name: "Bit0", prefix: "0xM", bytes: 1, maxvalue: 1 },
  BIT1: { name: "Bit1", prefix: "0xN", bytes: 1, maxvalue: 1 },
  BIT2: { name: "Bit2", prefix: "0xO", bytes: 1, maxvalue: 1 },
  BIT3: { name: "Bit3", prefix: "0xP", bytes: 1, maxvalue: 1 },
  BIT4: { name: "Bit4", prefix: "0xQ", bytes: 1, maxvalue: 1 },
  BIT5: { name: "Bit5", prefix: "0xR", bytes: 1, maxvalue: 1 },
  BIT6: { name: "Bit6", prefix: "0xS", bytes: 1, maxvalue: 1 },
  BIT7: { name: "Bit7", prefix: "0xT", bytes: 1, maxvalue: 1 },
  BITCOUNT: { name: "BitCount", prefix: "0xK", bytes: 1, maxvalue: 8 },
});
/** @typedef {(typeof MemSize)[keyof typeof MemSize]} MemSize */

export const FormatType = Object.freeze({
  POINTS: { name: "Score", type: "POINTS", category: "value" },
  SCORE: { name: "Score", type: "SCORE", category: "value" },
  FRAMES: { name: "Frames", type: "FRAMES", category: "time" },
  TIME: { name: "Frames", type: "TIME", category: "time" },
  MILLISECS: { name: "Centiseconds", type: "MILLISECS", category: "time" },
  TIMESECS: { name: "Seconds", type: "TIMESECS", category: "time" },
  SECS: { name: "Seconds", type: "SECS", category: "time" },
  MINUTES: { name: "Minutes", type: "MINUTES", category: "time" },
  SECS_AS_MINS: { name: "Seconds", type: "SECS_AS_MINS", category: "time" },
  VALUE: { name: "Value", type: "VALUE", category: "value" },
  UNSIGNED: { name: "Unsigned", type: "UNSIGNED", category: "value" },
  TENS: { name: "Value &times; 10", type: "TENS", category: "value" },
  HUNDREDS: { name: "Value &times; 100", type: "HUNDREDS", category: "value" },
  THOUSANDS: { name: "Value &times; 1000", type: "THOUSANDS", category: "value" },
  FIXED1: { name: "Fixed1", type: "FIXED1", category: "value" },
  FIXED2: { name: "Fixed2", type: "FIXED2", category: "value" },
  FIXED3: { name: "Fixed3", type: "FIXED3", category: "value" },
  FLOAT1: { name: "Float1", type: "FLOAT1", category: "value" },
  FLOAT2: { name: "Float2", type: "FLOAT2", category: "value" },
  FLOAT3: { name: "Float3", type: "FLOAT3", category: "value" },
  FLOAT4: { name: "Float4", type: "FLOAT4", category: "value" },
  FLOAT5: { name: "Float5", type: "FLOAT5", category: "value" },
  FLOAT6: { name: "Float6", type: "FLOAT6", category: "value" },
  ASCIICHAR: { name: "ASCIIChar", type: "ASCIICHAR", category: "value" },
  UNICODECHAR: { name: "UnicodeChar", type: "UNICODECHAR", category: "value" },
});
/** @typedef {(typeof FormatType)[keyof typeof FormatType]} FormatType */

export const ReqTypeMap = Object.fromEntries(
  Object.entries(ReqType).map(([k, v]) => [v.prefix, v]),
);
export const ReqFlagMap = Object.fromEntries(
  Object.entries(ReqFlag).map(([k, v]) => [v.prefix, v]),
);
export const MemSizeMap = Object.fromEntries([
  ...Object.entries(MemSize).map(([k, v]) => [v.prefix, v]),
  ...Object.entries(MemSize).map(([k, v]) => [v.prefix.toLowerCase(), v]),
]);
export const FormatTypeMap = Object.fromEntries(
  Object.entries(FormatType).map(([k, v]) => [v.type, v]),
);

export const BitProficiency = new Set([
  MemSize.BIT0,
  MemSize.BIT1,
  MemSize.BIT2,
  MemSize.BIT3,
  MemSize.BIT4,
  MemSize.BIT5,
  MemSize.BIT6,
  MemSize.BIT7,
  MemSize.BITCOUNT,
]);

export const PartialAccess = new Set([
  MemSize.BIT0,
  MemSize.BIT1,
  MemSize.BIT2,
  MemSize.BIT3,
  MemSize.BIT4,
  MemSize.BIT5,
  MemSize.BIT6,
  MemSize.BIT7,
  MemSize.BITCOUNT,
  MemSize.LOWER4,
  MemSize.UPPER4,
]);

const ValueWidth = 10;
const ReqTypeWidth = Math.max(...Object.values(ReqType).map((x) => x.name.length));
const ReqFlagWidth = Math.max(...Object.values(ReqFlag).map((x) => x.name.length));
const MemSizeWidth = Math.max(...Object.values(MemSize).map((x) => x.name.length));

// oxlint-disable-next-line no-unused-vars
class LogicParseError extends Error {
  /**
   * @param {string} type
   * @param {string} mem
   * @param {unknown} from
   */
  constructor(type, mem, from) {
    super(`Failed to parse ${type}: ${mem}`);
    this.name = "LogicParseError";
    this.from = from;
  }
}

const OPERAND_RE =
  /^(([~dpbv]?)((?:0x)+[G-Z ]?|f[A-Z])(?:0x)*([0-9A-F]{1,8}))|(([fv]?)([-+]?[\d.]+))|([G-Z ]?([0-9A-F]+))|({recall})$/i;
export class ReqOperand {
  type;
  value;
  size;
  /** @param {{ value?: number | null, type: ReqType, size?: MemSize | null }} operand */
  constructor({ value = null, type, size = null }) {
    this.value = value;
    this.type = type;
    this.size = size;
  }

  /** @returns {this is ReqOperand & { value: number, size: MemSize }} */
  isMemory() {
    return Boolean(this.type.addr);
  }

  /** @param {string} def */
  static fromString(def) {
    try {
      // A failed match throws on the next line, and the catch block logs the error.
      const match = /** @type {RegExpMatchArray} */ (def.match(OPERAND_RE));
      // address for memory read
      if (match[1]) {
        return new ReqOperand({
          value: Number.parseInt(match[4].trim(), 16),
          type: ReqTypeMap[match[2].trim()],
          size: MemSizeMap[match[3].trim()],
        });
      }
      // value in decimal/float
      else if (match[5]) {
        // force Value type if no prefix
        let rtype = match[6].trim();
        if (rtype === "") {
          rtype = "v";
        }

        return new ReqOperand({
          value: +match[7].trim(),
          type: ReqTypeMap[rtype.toLowerCase()],
        });
      }
      // value in hex with size info
      else if (match[8]) {
        return new ReqOperand({
          value: Number.parseInt(match[9], 16),
          type: ReqType.VALUE,
        });
      }
      // recall
      else if (match[10]) {
        return new ReqOperand({ type: ReqType.RECALL });
      }
    } catch (error) {
      console.error("operand", def, error);
    }
  }

  /**
   * @param {ReqOperand | null | undefined} a
   * @param {ReqOperand | null | undefined} b
   */
  static sameValue(a, b) {
    if (a == null || b == null) {
      return a == null && b == null;
    }
    if (a === b) {
      return true;
    }
    return a.size === b.size && a.value === b.value;
  }
  /**
   * @param {ReqOperand | null | undefined} a
   * @param {ReqOperand | null | undefined} b
   */
  static equals(a, b) {
    // sameValue returns true for two null operands. Callers must pass at least one operand.
    return (
      ReqOperand.sameValue(a, b) &&
      /** @type {ReqOperand} */ (a).type === /** @type {ReqOperand} */ (b).type
    );
  }

  maxValue() {
    if (this.type === ReqType.RECALL) {
      return Number.POSITIVE_INFINITY;
    }
    if (!this.isMemory()) {
      return Number(this.value);
    }
    return this.size.maxvalue;
  }

  toValueString() {
    return this.isMemory() ? toDisplayHex(this.value) : "" + this.value;
  }
  toString() {
    return this.type === ReqType.RECALL ? this.type.prefix : this.toValueString();
  }
  toAnnotatedString() {
    return (this.type.addr ? `${this.type.name} ` : "") + this.toString();
  }

  toMarkdown(wReqType = ReqTypeWidth, wMemSize = MemSizeWidth, wValue = ValueWidth) {
    // oxlint-disable-next-line no-unused-vars
    const value = "" + (this.value == null ? "" : this.value);
    const size = this.size ? this.size.name : "";
    return (
      this.type.name.padEnd(wReqType + 1, " ") +
      size.padEnd(wMemSize + 1, " ") +
      this.toString().padEnd(wValue + 1)
    );
  }
}

/** @type {Set<string | null>} */
const COMPARISON_OPS = new Set(["=", "!=", ">", ">=", "<", "<="]);

/** @type {Map<string | null, string>} */
const CMP_NEGATE = new Map([
  ["=", "!="],
  ["!=", "="],
  [">", "<="],
  ["<", ">="],
  [">=", "<"],
  ["<=", ">"],
]);

/** @type {Map<string | null, string>} */
const CMP_MIRROR = new Map([
  ["=", "="],
  ["!=", "!="],
  [">", "<"],
  ["<", ">"],
  [">=", "<="],
  ["<=", ">="],
]);

// original regex failed on "v-1"
const OPERAND_PARSING = String.raw`[~dpbvf]?(?:(?:0x)+[G-Z ]?|f[A-Z])(?:0x)*[0-9A-F]{1,}|[fv]?[-+]?[\d\.]+?|[G-Z ]?[0-9A-F]+|{recall}`;
const REQ_RE = new RegExp(
  `^([A-Z]:)?(${OPERAND_PARSING})(?:([!<>=+\\-*/&\\^%]{1,2})(${OPERAND_PARSING}))?(?:\\.(\\d+)\\.)?$`,
  "i",
);
export class Requirement {
  /** @type {ReqFlag | null} */
  flag = null;
  /** @type {ReqOperand} */
  lhs;
  /** @type {string | null} */
  op = null;
  /** @type {ReqOperand | null} */
  rhs = null;
  hits = 0;
  #ref = "";
  /** @param {{ flag?: ReqFlag | null, lhs?: ReqOperand, op?: string | null, rhs?: ReqOperand | null, hits?: number }} requirement */
  constructor({ flag = null, lhs, op = null, rhs = null, hits = 0 }) {
    this.flag = flag;
    // fromString creates the requirement first and sets lhs afterwards.
    this.lhs = /** @type {ReqOperand} */ (lhs);
    this.op = op;
    this.rhs = rhs;
    this.hits = hits;

    this.#ref = uniqueId();
  }

  toRefString() {
    return `req-${this.#ref}`;
  }
  clone() {
    return new Requirement({ ...this });
  }
  hasHits() {
    return !this.flag || !this.flag.scalable;
  }

  canonicalize() {
    const res = this.clone();
    if (res.rhs != null && res.isComparisonOperator()) {
      // Put the operand with the lower cprio on the left, such as memory before a constant.
      if (res.lhs.type.cprio > res.rhs.type.cprio) {
        [res.lhs, res.rhs] = [res.rhs, res.lhs];
        res.op = /** @type {string} */ (CMP_MIRROR.get(res.op));
      }
    }
    return res;
  }

  isAlwaysTrue() {
    return this.op === "=" && ReqOperand.equals(this.lhs, this.rhs);
  }
  isAlwaysFalse() {
    return (
      this.op === "=" && // equals cmp
      this.lhs &&
      !this.lhs.type.addr && // lhs is a static value
      this.rhs &&
      !this.rhs.type.addr && // rhs is a static value
      !ReqOperand.equals(this.lhs, this.rhs)
    ); // values cant be equal
  }

  /** @returns {this is Requirement & { op: string, rhs: ReqOperand }} */
  isComparisonOperator() {
    return COMPARISON_OPS.has(this.op);
  }
  negateComparison() {
    if (this.isComparisonOperator()) {
      this.op = /** @type {string} */ (CMP_NEGATE.get(this.op));
    }
  }
  isTerminating() {
    return !this.flag || !this.flag.cmod;
  }

  // An operand that does not parse stays undefined. The rest of the code assumes that every
  // operand parsed.
  /** @param {string} def */
  static fromString(def) {
    const req = new Requirement({});
    try {
      // A failed match throws on the next line, and the catch block logs the error.
      const match = /** @type {RegExpMatchArray} */ (def.match(REQ_RE));
      req.lhs = /** @type {ReqOperand} */ (ReqOperand.fromString(match[2]));
      if (match[1]) {
        req.flag = ReqFlagMap[match[1]];
      }

      if (match[3]) {
        if (!(req.flag && req.flag.scalable && COMPARISON_OPS.has(match[3]))) {
          req.op = match[3];
          req.rhs = /** @type {ReqOperand} */ (ReqOperand.fromString(match[4]));
        }
      }

      if (match[5]) {
        req.hits = +match[5];
      }
    } catch (error) {
      console.error("requirement", def, error);
    }
    return req;
  }

  // In the methods below, op is only set together with rhs.
  toAnnotatedString() {
    return (
      this.lhs.toAnnotatedString() +
      (this.op ? ` ${this.op} ${/** @type {ReqOperand} */ (this.rhs).toAnnotatedString()}` : "")
    );
  }
  /**
   * @param {number} [wReqType]
   * @param {number} [wMemSize]
   * @param {number} [wValue]
   */
  toMarkdown(wReqType, wMemSize, wValue) {
    const flag = this.flag ? this.flag.name : "";
    let res = flag.padEnd(ReqFlagWidth + 1, " ");
    res += this.lhs.toMarkdown(wReqType, wMemSize, wValue);
    if (this.op) {
      res += this.op.padEnd(4, " ");
      res += /** @type {ReqOperand} */ (this.rhs).toMarkdown(wReqType, wMemSize, wValue);
      if (!this.flag || !this.flag.scalable) {
        res += "(" + this.hits + ")";
      }
    }
    return res;
  }
}

export class Logic {
  /** @type {Requirement[][]} */
  groups = [];
  /** @type {string | null} Null until fromString parses a string def. */
  mem = null;
  value = false;
  constructor() {}

  /**
   * @param {string} def
   * @param {boolean | null} [value] Whether this is value logic. Defaults to checking def for "$".
   */
  static fromString(def, value = null) {
    const logic = new Logic();
    try {
      logic.value = value == null ? def.includes("$") : !!value;
      for (const g of def.split(logic.value ? "$" : /(?<!0x)S/)) {
        const group = [];
        if (g.length > 0)
        // some sets have empty core groups
        {
          for (const req of g.split(/_/)) {
            group.push(Requirement.fromString(req));
          }
        }
        logic.groups.push(group);
      }
      logic.mem = def;
    } catch (error) {
      console.error("logic", def, error);
    }
    return logic;
  }

  getOperands() {
    return this.groups
      .flat()
      .flatMap((r) => [r.lhs, r.rhs])
      .filter((o) => o != null);
  }

  getAddresses() {
    return (
      this.groups
        // remove everything following an AddAddress
        .flatMap((g) =>
          g.flatMap((r, i) =>
            i > 0 && g[i - 1].flag === ReqFlag.ADDADDRESS ? [] : [r.lhs, r.rhs],
          ),
        )
        // keep only address reads
        .flatMap((opd) => (opd != null && opd.isMemory() ? [opd.value] : []))
    );
  }

  getMemoryLookups() {
    /** @type {Set<string>} */
    const virt = new Set();
    for (const g of this.groups) {
      let prefix = "";
      for (const req of g) {
        if (req.flag === ReqFlag.ADDADDRESS) {
          prefix += req.lhs.toString() + (!req.rhs ? "" : req.op + req.rhs.toString()) + ":";
        } else {
          if (req.lhs && req.lhs.type.addr) {
            virt.add(prefix + req.lhs.toString());
          }
          if (req.rhs && req.rhs.type.addr) {
            virt.add(prefix + req.rhs.toString());
          }
          prefix = "";
        }
      }
    }
    return virt;
  }

  getTypes() {
    return this.getOperands()
      .map((x) => x.type)
      .filter(Boolean);
  }
  getMemSizes() {
    return this.getOperands()
      .map((x) => x.size)
      .filter((s) => s != null);
  }
  getFlags() {
    return this.groups
      .flat()
      .map((x) => x.flag)
      .filter((f) => f != null);
  }

  toMarkdown() {
    let output = "";
    let i = 0;

    const wValue = Math.max(...this.getOperands().map((x) => x.toValueString().length));
    const wReqType = Math.max(...this.getTypes().map((x) => x.name.length));
    const wMemSize = Math.max(...this.getMemSizes().map((x) => x.name.length));

    for (const g of this.groups) {
      output += i === 0 ? "### Core\n" : `### Alt ${i}\n`;
      output += "```\n";
      let j = 1;
      for (const req of g) {
        output += String(j).padStart(3, " ") + ": ";
        output += req.toMarkdown(wReqType, wMemSize, wValue);
        output += "\n";
        j += 1;
      }
      output += "```\n";
      i += 1;
    }
    return output;
  }
}

/** @param {number | string | null | undefined} s */
function parseHex(s) {
  if (typeof s === "number") {
    return s;
  }
  if (!s) {
    return -1;
  }
  const clean = s
    .replace("0x", "")
    .trim()
    .replaceAll(/[^0-9A-Fa-f]/g, "");
  if (!clean) {
    return -1;
  }
  const val = Number.parseInt(clean, 16);
  return Number.isNaN(val) ? -1 : val;
}

// Group 1: Hexadecimal target address in the existing 'refer to $0x...' convention.
const NOTE_REDIRECT = /refer to \$0x([0-9a-fA-F]+)/i;

// Code notes by address: a CodeNoteSet, a Map, or a plain array of notes.
/** @typedef {{ get(address: number): CodeNote | null | undefined } | (CodeNote[] & { get?: undefined })} NotesLookup */
/** @typedef {{ start: number, end: number, node: NoteNode }} NoteRange */

/** @typedef {ChainPart[] | [{ type: "unresolved" }]} AddressChain */

export class ConditionFormatter {
  /** @param {AddressChain} chain @returns {chain is [{ type: "unresolved" }]} */
  static isUnresolvedChain(chain) {
    return chain[0]?.type === "unresolved";
  }

  /**
   * @param {AddressChain} chain
   * @param {Requirement} req
   * @param {NotesLookup} notesLookup
   * @param {CodeNote | null} [source] Use `null` when the lookup found no note; omit when it hasn’t been performed.
   * @returns {AddressChain}
   */
  static advanceAddressChain(chain, req, notesLookup, source) {
    if (req.flag !== ReqFlag.ADDADDRESS) {
      return [];
    }
    if (ConditionFormatter.isUnresolvedChain(chain)) {
      return chain;
    }
    // A memory RHS contributes its value to the calculation, not another pointer offset.
    if (
      req.rhs?.isMemory() ||
      req.rhs?.type === ReqType.RECALL ||
      req.lhs?.type === ReqType.RECALL
    ) {
      return [{ type: "unresolved" }];
    }
    if (
      !req.lhs?.isMemory() ||
      (!chain.length && ConditionFormatter.isIndexOperand(notesLookup, req.lhs, source))
    ) {
      return chain;
    }
    return [...chain, { type: chain.length ? "offset" : "base", value: req.lhs.value }];
  }

  /**
   * @param {Requirement[] | null | undefined} group
   * @param {number} rowIndex
   * @param {NotesLookup} notesLookup
   * @returns {AddressChain}
   */
  static getAddressChainForRow(group, rowIndex, notesLookup) {
    if (!group) {
      return [];
    }
    const end = Math.min(rowIndex, group.length);
    let start = end;
    while (start > 0 && group[start - 1]?.flag === ReqFlag.ADDADDRESS) {
      start--;
    }
    /** @type {AddressChain} */
    let chain = [];
    for (let i = start; i < end; i++) {
      chain = ConditionFormatter.advanceAddressChain(chain, group[i], notesLookup);
    }
    return chain;
  }

  /**
   * @param {NotesLookup} notesLookup
   * @param {ReqOperand | null | undefined} operand
   * @param {CodeNote | null} [source]
   */
  static isIndexOperand(notesLookup, operand, source) {
    if (!operand?.isMemory()) {
      return true;
    }
    if (source === undefined) {
      source = ConditionFormatter.getEffectiveNote(notesLookup, operand.value, false);
    }
    if (!source) {
      return false;
    }
    const note = ConditionFormatter.followNoteRedirects(notesLookup, source);
    return note.resolve([], operand.value - source.addr)?.node.kind === NoteKind.VALUE;
  }

  // Helper to resolve "refer to $0x..." redirects
  /**
   * @param {NotesLookup} notesLookup
   * @param {number} addrVal
   */
  static getEffectiveNote(notesLookup, addrVal, followRedirects = true) {
    // Safety check for notesLookup type
    let note = null;
    if (notesLookup && typeof notesLookup.get === "function") {
      note = notesLookup.get(addrVal);
    } else if (Array.isArray(notesLookup)) {
      // Fallback if notesLookup is a plain array
      note = notesLookup.find((n) => (n.contains && n.contains(addrVal)) || n.addr === addrVal);
    }

    return followRedirects && note
      ? ConditionFormatter.followNoteRedirects(notesLookup, note)
      : note;
  }

  // Follows redirects from an already located note without repeating its address lookup.
  /**
   * @param {NotesLookup} notesLookup
   * @param {CodeNote} note
   */
  static followNoteRedirects(notesLookup, note) {
    let redirects = 0;

    while (redirects < 5) {
      const text = note.note || "";
      const match = text.match(NOTE_REDIRECT);

      if (match) {
        const targetAddr = Number.parseInt(match[1], 16);
        let targetNote = null;

        if (notesLookup && typeof notesLookup.get === "function") {
          targetNote = notesLookup.get(targetAddr);
        } else if (Array.isArray(notesLookup)) {
          targetNote = notesLookup.find(
            (n) => (n.contains && n.contains(targetAddr)) || n.addr === targetAddr,
          );
        }

        if (targetNote) {
          note = targetNote;
          redirects++;
          continue;
        }
      }
      break;
    }
    return note;
  }

  // Resolves a direct address or pointer chain to a field, following note redirects.
  /**
   * @param {NotesLookup} notesLookup
   * @param {number} address
   * @param {AddressChain} [chainInfo]
   */
  static resolveNote(notesLookup, address, chainInfo = []) {
    if (ConditionFormatter.isUnresolvedChain(chainInfo)) {
      return null;
    }
    const base = chainInfo.find((part) => part.type === "base");
    if (chainInfo.length && !base) {
      return null;
    }
    const source = ConditionFormatter.getEffectiveNote(notesLookup, base?.value ?? address, false);
    if (!source) {
      return null;
    }
    const note = ConditionFormatter.followNoteRedirects(notesLookup, source);
    const offsets = base
      ? [...chainInfo.filter((part) => part.type === "offset").map((part) => part.value), address]
      : [];
    const match = note.resolve(offsets, (base?.value ?? address) - source.addr);
    if (!match) {
      return null;
    }
    return { ...match, note };
  }

  // Builds a field label, including any byte offset within the field.
  /** @param {NoteMatch} match */
  static fieldAlias(match) {
    let name = match.node.description.replaceAll(/\[.*?\]/g, "").trim();
    if (match.offset > 0) {
      const suffix = ` +0x${match.offset.toString(16).toUpperCase()}`;
      if (!name.toLowerCase().endsWith(suffix.toLowerCase())) {
        name += suffix;
      }
    }
    return name;
  }

  // Helper: Parse specific value from text (Updated for Floats)
  /**
   * @param {string} text
   * @param {number} targetVal
   */
  static parseValueFromText(text, targetVal) {
    if (!text) {
      return null;
    }
    const lines = text.split(/\r\n|\r|\n/);

    // Updated regex \s*[:=|\-]\s* to support -, | and :
    const regex = /^\s*((?:0x[0-9a-fA-F]+)|(?:[-+]?[0-9]*\.?[0-9]+))\s*[:=|-]\s*(.+)$/;

    // Tolerance for float comparison
    const EPSILON = 0.000001;

    for (const line of lines) {
      const match = line.match(regex);
      if (match) {
        const rawVal = match[1];
        let lineVal;

        if (rawVal.toLowerCase().startsWith("0x")) {
          lineVal = Number.parseInt(rawVal, 16);
        } else if (rawVal.includes(".")) {
          lineVal = Number.parseFloat(rawVal);
        } else {
          lineVal = Number.parseInt(rawVal, 10);
        }

        // Comparison logic
        if (typeof targetVal === "number") {
          if (!Number.isInteger(targetVal) || !Number.isInteger(lineVal)) {
            if (Math.abs(lineVal - targetVal) < EPSILON) {
              return match[2].trim();
            }
          } else {
            if (lineVal === targetVal) {
              return match[2].trim();
            }
          }
        }
      }
    }
    return null;
  }

  // Helper: Parse Bit label
  /**
   * @param {string} text
   * @param {number} bitIndex
   */
  static parseBitLabelFromText(text, bitIndex) {
    if (!text) {
      return null;
    }
    const lines = text.split(/\r\n|\r|\n/);
    // Updated regex to support -, | and :
    const regex = new RegExp(`^\\s*Bit\\s*${bitIndex}\\s*[:=|\\-]\\s*(.+)`, "i");

    for (const line of lines) {
      const match = line.match(regex);
      if (match) {
        return match[1].trim();
      }
    }
    return null;
  }

  // Resolve Enum OR Bit Values
  /**
   * @param {number} value
   * @param {number | null | undefined} contextAddr
   * @param {MemSize | null | undefined} contextSize
   * @param {NotesLookup} notesLookup
   * @param {AddressChain} [chainInfo]
   */
  static resolveEnum(value, contextAddr, contextSize, notesLookup, chainInfo = []) {
    if (contextAddr === null || contextAddr === undefined) {
      return null;
    }

    const match = ConditionFormatter.resolveNote(notesLookup, contextAddr, chainInfo);
    if (!match || match.node.kind !== NoteKind.VALUE) {
      return null;
    }
    const note = match.note;
    const foundNoteContent = match.node.content;

    // 4. BITFIELD LOGIC
    if (contextSize && contextSize.name && contextSize.name.startsWith("Bit")) {
      // The name starts with "Bit" and always has a last character.
      const bitChar = /** @type {string} */ (contextSize.name.at(-1));
      const bitIndex = Number.parseInt(bitChar, 10);

      if (!Number.isNaN(bitIndex)) {
        if (value === 0) {
          return "false";
        }
        if (value === 1) {
          if (foundNoteContent) {
            const label = ConditionFormatter.parseBitLabelFromText(foundNoteContent, bitIndex);
            if (label) {
              return label;
            }
          }
          return "true";
        }
      }
    }

    // 5. ENUM LOGIC
    // Only use pre-parsed if not float
    if (!chainInfo.length && note.enum && Number.isInteger(value)) {
      const match = note.enum.find((e) => e.value === value);
      if (match) {
        return match.meaning;
      }
    }

    if (foundNoteContent) {
      return ConditionFormatter.parseValueFromText(foundNoteContent, value);
    }

    return null;
  }

  /**
   * @param {number | string} address
   * @param {NotesLookup} notesLookup
   * @param {AddressChain} [chain]
   * @param {NoteRange[] | null} [rangeCache]
   */
  static resolveAlias(address, notesLookup, chain = [], rangeCache = null) {
    const targetVal = parseHex(address);
    if (targetVal === -1) {
      return "";
    } // Safety exit

    if (ConditionFormatter.isUnresolvedChain(chain)) {
      return "";
    }
    if (chain.length) {
      const match = ConditionFormatter.resolveNote(notesLookup, targetVal, chain);
      if (match) {
        return ConditionFormatter.fieldAlias(match);
      }
    }

    const directMatch = ConditionFormatter.resolveNote(notesLookup, targetVal);
    const directNote = directMatch?.note;
    if (directNote && directMatch.node !== directNote.noteNodes[0]) {
      return ConditionFormatter.fieldAlias(directMatch);
    }

    if (directNote && directNote.noteNodes) {
      const rootNode =
        directNote.noteNodes.find((n) => n.indentLevel === -2) || directNote.noteNodes[0];
      if (rootNode) {
        let desc = rootNode.description;
        if (!desc || desc.toLowerCase() === "full note") {
          if (rootNode.content) {
            desc = rootNode.content.split(/\r\n|\r|\n/)[0] || "";
          }
        }
        desc = desc
          .replaceAll(/\[.*?\]/g, (m) => {
            if (m.toLowerCase().includes("pointer")) {
              return "[Pointer]";
            }
            return "";
          })
          .trim();

        // Calculate offset from base note address for direct notes
        const delta = directMatch.offset;
        if (delta > 0) {
          const suffix = ` +0x${delta.toString(16).toUpperCase()}`;
          if (!desc.toLowerCase().endsWith(suffix.toLowerCase())) {
            desc += suffix;
          }
        }

        return desc.replaceAll(/\s{2,}/g, " ");
      }
    }

    if (rangeCache && targetVal !== -1) {
      const match = rangeCache.find((r) => targetVal >= r.start && targetVal < r.end);
      if (match && match.node) {
        let desc = match.node.description;
        if (!desc || desc.toLowerCase() === "full note") {
          desc = match.node.content.split(/\r\n|\r|\n/)[0] || "";
        }
        desc = desc
          .replaceAll(/\[.*?\]/g, (m) => {
            if (m.toLowerCase().includes("pointer")) {
              return "[Pointer]";
            }
            return "";
          })
          .trim();
        desc = desc.replaceAll(/\s{2,}/g, " ");
        const delta = targetVal - match.start;
        if (delta > 0) {
          const suffix = ` +0x${delta.toString(16).toUpperCase()}`;
          if (!desc.toLowerCase().endsWith(suffix.toLowerCase())) {
            desc += suffix;
          }
        }
        return desc;
      }
    }
    return "";
  }
}
