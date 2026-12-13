/** @import { ReactNode } from "react" */
/** @import { CodeNote, RichPresenceDisplayString, RichPresenceLookup } from "../achievements" */
/** @import { Requirement } from "../logic" */

// What an issue points at: a requirement, a code note, a rich presence part, or an asset field name.
/** @typedef {Requirement | CodeNote | RichPresenceLookup | RichPresenceDisplayString | string | null} IssueTarget */

export const FeedbackSeverity = Object.freeze({
  PASS: 0,
  INFO: 1,
  WARN: 2,
  FAIL: 3,
  ERROR: 4,
});
/** @typedef {(typeof FeedbackSeverity)[keyof typeof FeedbackSeverity]} FeedbackSeverity */

/**
 * @typedef {object} FeedbackRule
 * @property {"base" | "codenotes" | "logic" | "offset" | "rp" | "setdesign" | "typing" | "writing"} type
 * @property {FeedbackSeverity} severity
 * @property {string} desc
 * @property {string[]} ref
 */

export class Issue {
  /** @type {FeedbackRule} */
  type;
  /** @type {IssueTarget} */
  target;
  /** @type {FeedbackSeverity} */
  severity;
  /** @type {ReactNode} */
  detail = [];
  // Rich presence macro name, set only on macro issues.
  /** @type {string} */
  macro;
  /**
   * @param {FeedbackRule} type
   * @param {IssueTarget} target
   * @param {ReactNode} [detail]
   */
  constructor(type, target, detail = null) {
    this.type = type;
    this.severity = type.severity;
    this.target = target;
    this.detail = detail;
  }
}
