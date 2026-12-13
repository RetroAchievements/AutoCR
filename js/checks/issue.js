export const FeedbackSeverity = Object.freeze({
  PASS: 0,
  INFO: 1,
  WARN: 2,
  FAIL: 3,
  ERROR: 4,
});

export class Issue {
  type;
  target;
  severity;
  detail = [];
  // Rich presence macro name, set only on macro issues.
  /** @type {string} */
  macro;
  constructor(type, target, detail = null) {
    this.type = type;
    this.severity = type.severity;
    this.target = target;
    this.detail = detail;
  }
}
