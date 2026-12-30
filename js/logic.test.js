import { describe, expect, it } from "bun:test";
import { CodeNote, CodeNoteSet } from "./achievements";
import { LogicExplainer } from "./explainer";
import { ConditionFormatter, Logic, MemSize, ReqType, Requirement } from "./logic";
/** @import { ChainPart, NoteMatch } from "./achievements" */

const array =
  "[4x16 bytes] Items\n|0x00: [8-bit] State\n0 = Idle\n1 = Ready\n|0x04: [8-bit] Flags\nBit0 = Active\n|0x08: [Float] Ratio\n0.5 = Half";
function notesForArrays() {
  const notes = new CodeNoteSet();
  notes.add(new CodeNote(0x1000, array));
  notes.add(
    new CodeNote(0x2000, `[32-bit pointer] Root\n+0x20: ${array.replaceAll("\n|", "\n+|")}`),
  );
  notes.add(
    new CodeNote(
      0x3000,
      "[4x8 bytes] Inventory\n|0x00: [32-bit pointer] Item\n|+0x08: [8-bit] State\n0 = Idle\n1 = Ready",
    ),
  );
  return notes;
}
/**
 * @param {string} logic
 * @param {CodeNoteSet} notes
 */
const alias = (logic, notes) => {
  const group = Logic.fromString(logic).groups[0];
  const operand = group.at(-1)?.lhs;
  if (!operand?.isMemory()) {
    throw new Error("Expected a final memory operand");
  }
  return ConditionFormatter.resolveAlias(
    operand.value,
    notes,
    ConditionFormatter.getAddressChainForRow(group, group.length - 1, notes),
  );
};
/**
 * @param {string} logic
 * @param {CodeNoteSet} notes
 */
const explain = (logic, notes) =>
  LogicExplainer.explainAsset(Logic.fromString(logic).groups, notes, [], true).mainText;

describe("requirement copies", () => {
  it("keeps the hit count", () => {
    const req = Requirement.fromString("0xH001000=1.5.");

    expect(req.clone().hits).toBe(5);
    expect(req.canonicalize().hits).toBe(5);
  });
});

describe("requirement canonical form", () => {
  it.each([
    ["5>0xH001000", "<"],
    ["5>=0xH001000", "<="],
    ["5<0xH001000", ">"],
    ["5<=0xH001000", ">="],
    ["5=0xH001000", "="],
    ["5!=0xH001000", "!="],
    ["0xH001000>5", ">"],
  ])("canonicalizes %s to memory %s constant", (text, op) => {
    const req = Requirement.fromString(text).canonicalize();

    expect(req.lhs.type).toBe(ReqType.MEM);
    expect(req.op).toBe(op);
    expect(req.rhs?.type).toBe(ReqType.VALUE);
  });
});

describe("operand max values", () => {
  it("has no limit for a recalled value", () => {
    expect(Requirement.fromString("{recall}=1").lhs.maxValue()).toBe(Number.POSITIVE_INFINITY);
  });

  it("uses the memory size limit for a memory read", () => {
    expect(Requirement.fromString("0xH001000=1").lhs.maxValue()).toBe(0xff);
  });
});

describe("computed AddAddress context", () => {
  it.each(["0xX000200", "{recall}"])("does not use an absolute note with RHS %s", (rhs) => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(4, "[8-bit] Unrelated field\n1 = Unrelated enum"));
    notes.add(new CodeNote(0x100, "[32-bit] Index"));
    notes.add(new CodeNote(0x200, "[32-bit] Scale"));
    const logic = `K:0xX000200_I:0xX000100*${rhs}_0xH000004=1`;
    const group = Logic.fromString(`${logic}_0xH000004=1`).groups[0];
    const chain = ConditionFormatter.getAddressChainForRow(group, 2, notes);
    expect(ConditionFormatter.isUnresolvedChain(chain)).toBe(true);
    expect(ConditionFormatter.resolveNote(notes, 4, chain)).toBeNull();
    expect(alias(logic, notes)).toBe("");
    expect(explain(logic, notes)).not.toContain("Unrelated");
    expect(ConditionFormatter.getAddressChainForRow(group, 3, notes)).toEqual([]);
  });

  it.each([
    ["two computed reads", "I:0xX000100+0xX000300_", "I:0xX000200+0xX000300_"],
    ["a direct then computed read", "", "I:0xX000200+0xX000300_"],
    ["a computed then direct read", "I:0xX000100+0xX000300_", ""],
  ])("does not group %s as one string", (_label, first, second) => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(0x100, "[32-bit pointer] First"));
    notes.add(new CodeNote(0x200, "[32-bit pointer] Second"));
    notes.add(new CodeNote(0x300, "[32-bit] Offset"));
    const text = explain(`${first}0xX000004=1145258561_${second}0xX000008=1212630597`, notes);
    expect(text).not.toContain("ABCDEFGH");
    expect(text).not.toContain("grouped");
  });

  it("resolves a documented pointer with a constant mask", () => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(0x100, "[32-bit pointer] Player\n+0x04: [8-bit] State"));
    const logic = `I:0xX000100&${0x1ffffff}_0xH000004=1`;
    expect(alias(logic, notes)).toBe("State");
  });
});

describe("array note explanations", () => {
  it.each(
    /** @type {[string, number, string, ChainPart[]][]} */ ([
      ["direct", 0x1030, "", []],
      ["indirect", 0x50, "I:0xX002000_", [{ type: "base", value: 0x2000 }]],
    ]),
  )(
    "uses %s array fields for aliases, enums, bit labels and floats",
    (label, address, prefix, chain) => {
      const notes = notesForArrays();
      const code = `${prefix}0xH${address.toString(16)}=1`;
      expect(alias(code, notes)).toBe("State");
      expect(ConditionFormatter.resolveEnum(1, address, MemSize.BYTE, notes, chain)).toBe("Ready");
      expect(ConditionFormatter.resolveEnum(1, address + 4, MemSize.BIT0, notes, chain)).toBe(
        "Active",
      );
      expect(ConditionFormatter.resolveEnum(0, address + 4, MemSize.BIT0, notes, chain)).toBe(
        "false",
      );
      expect(ConditionFormatter.resolveEnum(0.5, address + 8, MemSize.FLOAT, notes, chain)).toBe(
        "Half",
      );
      expect(explain(code, notes)).toContain("Ready");
      expect(explain(`${prefix}0xM${(address + 4).toString(16)}=1`, notes)).toContain("[Active]");
    },
  );

  it("follows a pointer stored in the last root-array element", () => {
    const notes = notesForArrays();
    /** @type {ChainPart[]} */
    const chain = [{ type: "base", value: 0x3018 }];
    expect(alias("I:0xX003018_0xH000008=1", notes)).toBe("State");
    expect(ConditionFormatter.resolveEnum(1, 8, MemSize.BYTE, notes, chain)).toBe("Ready");
  });

  it("does not borrow labels from padding or out-of-bounds elements", () => {
    const notes = notesForArrays();
    for (const [
      address,
      prefix,
      chain,
      expectedAlias,
    ] of /** @type {[number, string, ChainPart[], string][]} */ ([
      [0x1032, "", [], "Items +0x32"],
      [0x1040, "", [], ""],
      [0x60, "I:0xX002000_", [{ type: "base", value: 0x2000 }], ""],
    ])) {
      expect(alias(`${prefix}0xH${address.toString(16)}=1`, notes)).toBe(expectedAlias);
      expect(ConditionFormatter.resolveEnum(1, address, MemSize.BYTE, notes, chain)).toBeNull();
    }
  });

  it("does not label a chain reading inside a plain root pointer", () => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(0x1000, "[32-bit pointer] Root\n+0x04: [8-bit] State\n1 = Ready"));
    /** @type {ChainPart[]} */
    const chain = [{ type: "base", value: 0x1001 }];
    expect(ConditionFormatter.resolveNote(notes, 4, chain)).toBeNull();
    expect(ConditionFormatter.resolveEnum(1, 4, MemSize.BYTE, notes, chain)).toBeNull();
    expect(alias("I:0xX001001_0xH000004=1", notes)).toBe("");
  });

  it("preserves relative element positions through a note redirect", () => {
    const notes = notesForArrays();
    notes.add(new CodeNote(0x4000, "[64 bytes] Reference\nrefer to $0x1000"));
    expect(alias("0xH004030=1", notes)).toBe("State");
    expect(ConditionFormatter.resolveEnum(1, 0x4030, MemSize.BYTE, notes)).toBe("Ready");
  });

  it("looks up each redirect address once and retains source-relative offsets", () => {
    const notes = notesForArrays();
    notes.add(new CodeNote(0x4000, "[64 bytes] Reference\nrefer to $0x1000"));
    /** @type {number[]} */
    const addresses = [];
    const lookup = {
      /** @param {number} address */
      get(address) {
        addresses.push(address);
        return notes.get(address);
      },
    };
    const match = /** @type {NoteMatch} */ (ConditionFormatter.resolveNote(lookup, 0x4034));
    expect(match.node.description).toContain("Flags");
    expect(match.offset).toBe(0);
    expect(addresses).toEqual([0x4034, 0x1000]);
    notes.add(new CodeNote(0x1000, "[4x16 bytes] Records"));
    expect(alias("0xH004030=1", notes)).toBe("Records +0x30");
  });

  it("bounds redirect cycles without repeating the initial lookup", () => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(0x1000, "[64 bytes] First\nrefer to $0x4000"));
    notes.add(new CodeNote(0x4000, "[64 bytes] Second\nrefer to $0x1000"));
    /** @type {number[]} */
    const addresses = [];
    const lookup = {
      /** @param {number} address */
      get(address) {
        addresses.push(address);
        return notes.get(address);
      },
    };
    expect(/** @type {NoteMatch} */ (ConditionFormatter.resolveNote(lookup, 0x4030)).offset).toBe(
      48,
    );
    expect(addresses).toHaveLength(6);
  });

  it("recognizes an ASCII field in a later array record", () => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(0x1000, "[2x8 bytes] Profiles\n|0x00: [ASCII, 4 bytes] Serial"));
    const text = explain("0xX001008=1414743380", notes);
    expect(text).toContain("Serial");
    expect(text).toContain("TEST");
  });

  for (const label of ["Region", "Serial", "Text", "String"]) {
    for (const indirect of [false, true]) {
      it(`recognizes ${label} byte buffers in ${indirect ? "pointer fields" : "direct notes"}`, () => {
        const notes = new CodeNoteSet();
        const header = `[8 bytes] ${label}`;
        notes.add(
          new CodeNote(0x1000, indirect ? `[32-bit pointer] Root\n+0x08: ${header}` : header),
        );
        const text = explain(
          indirect ? "I:0xX001000_0xX000008=1414743380" : "0xX001000=1414743380",
          notes,
        );
        expect(text).toContain("TEST");
        expect(text).toContain("String at");
      });
    }
  }

  for (const header of [
    "[2x8 bytes] Serial records",
    "[8-byte struct] Serial record",
    "[32-bit pointer] Serial buffer",
  ]) {
    it(`does not interpret the container ${header} as a string`, () => {
      const notes = new CodeNoteSet();
      notes.add(new CodeNote(0x1000, header));
      expect(explain("0xX001000=1414743380", notes)).not.toContain("String at");
    });
  }

  for (const [header, size] of /** @type {[string, MemSize][]} */ ([
    ["double", MemSize.DBL32],
    ["MBF40", MemSize.MBF32],
  ])) {
    for (const indirect of [false, true]) {
      it(`preserves ${header} value labels for ${indirect ? "pointer fields" : "direct notes"}`, () => {
        const notes = new CodeNoteSet();
        const field = `[${header}] Value\n1 = Enabled\n1.5 = Half`;
        notes.add(
          new CodeNote(0x1000, indirect ? `[32-bit pointer] Root\n+0x08: ${field}` : field),
        );
        const address = indirect ? 8 : 0x1000;
        /** @type {ChainPart[]} */
        const chain = indirect ? [{ type: "base", value: 0x1000 }] : [];
        expect(ConditionFormatter.resolveEnum(1, address, size, notes, chain)).toBe("Enabled");
        expect(ConditionFormatter.resolveEnum(1.5, address, size, notes, chain)).toBe("Half");
      });
    }
  }

  it("preserves ordinary scalar and pointer aliases and enums", () => {
    const notes = new CodeNoteSet();
    notes.add(new CodeNote(0x5000, "[8-bit] Mode\n0 = Off\n1 = On"));
    notes.add(new CodeNote(0x6000, "[32-bit pointer] Actor\n+0x08: [8-bit] Mode\n0 = Off\n1 = On"));
    expect(alias("0xH005000=1", notes)).toBe("Mode");
    expect(alias("I:0xX006000_0xH000008=1", notes)).toBe("Mode");
    expect(ConditionFormatter.resolveEnum(1, 0x5000, MemSize.BYTE, notes)).toBe("On");
    const cache = [{ start: 0x7000, end: 0x7001, node: notes[0].noteNodes[0] }];
    expect(ConditionFormatter.resolveAlias(0x7000, notes, [], cache)).toBe("Mode");
  });
});
