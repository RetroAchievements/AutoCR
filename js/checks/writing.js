import { analyze_title_case } from "../titlecase";
import { FeedbackSeverity, Issue } from "./issue";
/** @import { ReactNode } from "react" */
/** @import { Achievement, Leaderboard } from "../achievements" */
/** @import { FeedbackRule } from "./issue" */

/** @satisfies {Readonly<Record<string, FeedbackRule>>} */
export const WritingFeedback = Object.freeze({
  TITLE_CASE: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Titles should be written in title case according to the Chicago Manual of Style.",
    ref: ["https://en.wikipedia.org/wiki/Title_case#Chicago_Manual_of_Style"],
  },
  TITLE_PUNCTUATION: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Asset titles are not full sentences, and should not end with punctuation (exception: ?, !, or ellipses).",
    ref: ["https://docs.retroachievements.org/guidelines/content/writing-policy.html#punctuation"],
  },
  DESC_SENTENCE_CASE: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Asset descriptions should not be in title case, but rather sentence case.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#capitalization-1",
    ],
  },
  DESC_PUNCT_CONSISTENCY: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Asset descriptions should be consistent about whether or not they end with punctuation.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#punctuation-1",
    ],
  },
  DESC_BRACKETS: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Asset descriptions should avoid brackets where possible.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#brackets-parentheses",
    ],
  },
  DESC_SYMBOLS: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Asset descriptions are discouraged from using symbols to describe conditions.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#symbols-and-emojis",
    ],
  },
  DESC_QUOTES: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Asset descriptions should only use double quotation marks, except for quotes inside quotes.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#symbols-and-emojis",
    ],
  },
  NUM_FORMAT: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: "Numbers should be formatted to conform to English standards (period for decimal separation, commas for grouping).",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#number-formatting",
    ],
  },
  NO_EMOJI: {
    type: "writing",
    severity: FeedbackSeverity.WARN,
    desc: "Asset titles and descriptions may not contain emoji.",
    ref: [
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#emojis",
      "https://docs.retroachievements.org/guidelines/content/writing-policy.html#symbols-and-emojis",
    ],
  },
  SPECIAL_CHARS: {
    type: "writing",
    severity: FeedbackSeverity.WARN,
    desc: "Avoid using accented/special characters, as they can have rendering issues.",
    ref: [
      //	"https://docs.retroachievements.org/guidelines/content/naming-conventions.html",
      "https://docs.retroachievements.org/developer-docs/tips-and-tricks.html#naming-convention-tips",
    ],
  },
  FOREIGN_CHARS: {
    type: "writing",
    severity: FeedbackSeverity.INFO,
    desc: `Asset titles and descriptions should be written in English and should avoid special characters, unless given special approval.`,
    ref: ["https://docs.retroachievements.org/guidelines/content/writing-policy.html#language"],
  },
});

/** @param {Achievement | Leaderboard} asset */
function* check_title_case(asset) {
  const { suggestion, changes } = analyze_title_case(asset.title);
  if (changes.length > 0) {
    const q = encodeURIComponent(asset.title);
    yield new Issue(
      WritingFeedback.TITLE_CASE,
      "title",
      <ul>
        <li>
          Automated suggestion: <em>{suggestion}</em>
        </li>
        <ul>
          {changes.map((w, i) => (
            <li key={i}>
              <code>{w.word}</code> &rarr; <code>{w.cased}</code>: {w.reason}
            </li>
          ))}
        </ul>
        <li>Additional suggestions (links below have been auto-filled with original title)</li>
        <ul>
          <li>
            <a
              href={`https://titlecaseconverter.com/?style=CMOS&showExplanations=1&keepAllCaps=1&multiLine=1&highlightChanges=1&convertOnPaste=1&straightQuotes=1&title=${q}`}
              target="_blank"
            >
              titlecaseconverter.com
            </a>{" "}
            &mdash; preferred by Writing Team
          </li>
          <li>
            <a href={`https://capitalizemytitle.com/style/Chicago/?title=${q}`} target="_blank">
              capitalizemytitle.com
            </a>{" "}
            &mdash; for backup feedback
          </li>
        </ul>
        <li>
          <em>
            Warning: automated suggestions guess whether words like &quot;up&quot;, &quot;out&quot;
            or &quot;like&quot; are used as prepositions. When in doubt, please rely on the sites
            linked above.
          </em>
        </li>
      </ul>,
    );
  }
}

/** @param {{ text: string, pattern: RegExp }} props */
function HighlightedFeedback({ text, pattern }) {
  /** @type {ReactNode[]} */
  const parts = text.split(pattern);
  for (let i = 1; i < parts.length; i += 2) {
    parts[i] = (
      <span className="warn" key={i}>
        {parts[i]}
      </span>
    );
  }
  return <>{parts}</>;
}

const EMOJI_RE = /(\p{Emoji_Presentation})/gu;

const TYPOGRAPHY_PUNCT = /([\u2018\u2019\u201C\u201D])/gu;

const FOREIGN_RE =
  /([\p{Script=Arabic}\p{Script=Armenian}\p{Script=Bengali}\p{Script=Bopomofo}\p{Script=Braille}\p{Script=Buhid}\p{Script=Canadian_Aboriginal}\p{Script=Cherokee}\p{Script=Cyrillic}\p{Script=Devanagari}\p{Script=Ethiopic}\p{Script=Georgian}\p{Script=Greek}\p{Script=Gujarati}\p{Script=Gurmukhi}\p{Script=Han}\p{Script=Hangul}\p{Script=Hanunoo}\p{Script=Hebrew}\p{Script=Hiragana}\p{Script=Inherited}\p{Script=Kannada}\p{Script=Katakana}\p{Script=Khmer}\p{Script=Lao}\p{Script=Limbu}\p{Script=Malayalam}\p{Script=Mongolian}\p{Script=Myanmar}\p{Script=Ogham}\p{Script=Oriya}\p{Script=Runic}\p{Script=Sinhala}\p{Script=Syriac}\p{Script=Tagalog}\p{Script=Tagbanwa}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Thaana}\p{Script=Thai}\p{Script=Tibetan}\p{Script=Yi}]+)/gu;

// oxlint-disable-next-line no-control-regex
const NON_ASCII_RE = /([^\u0000-\u007F\u00A5\u00A3\p{L}]+)/gu;

/** @param {Achievement | Leaderboard} asset */
function* check_writing_mistakes(asset) {
  for (const elt of /** @type {const} */ (["title", "desc"])) {
    if (EMOJI_RE.test(asset[elt])) {
      yield new Issue(WritingFeedback.NO_EMOJI, elt);
    } else if (TYPOGRAPHY_PUNCT.test(asset[elt])) {
      const corrected = asset[elt]
        .replaceAll(/[\u2018\u2019]/g, "'")
        .replaceAll(/[\u201C\u201D]/g, '"');
      yield new Issue(
        WritingFeedback.SPECIAL_CHARS,
        elt,
        <ul>
          <li>
            &quot;Smart&quot; quotes are great for typography, but often don&apos;t render correctly
            in emulators.{" "}
            <a href="https://en.wikipedia.org/wiki/Quotation_mark#Curved_quotes_within_and_across_applications">
              What are smart quotes?
            </a>
          </li>
          <li>
            <em>
              <HighlightedFeedback pattern={TYPOGRAPHY_PUNCT} text={asset[elt]} />
            </em>{" "}
            &#x27F9; <code>{corrected}</code>
          </li>
        </ul>,
      );
    } else if (FOREIGN_RE.test(asset[elt])) {
      yield new Issue(
        WritingFeedback.FOREIGN_CHARS,
        elt,
        <ul>
          <li>
            <em>
              <HighlightedFeedback pattern={FOREIGN_RE} text={asset[elt]} />
            </em>
          </li>
          <li>
            For policy exceptions regarding the use of foreign language,{" "}
            <a href="https://retroachievements.org/messages/create?to=QATeam">message QATeam</a>
          </li>
        </ul>,
      );
    } else if (NON_ASCII_RE.test(asset[elt])) {
      yield new Issue(
        WritingFeedback.SPECIAL_CHARS,
        elt,
        <ul>
          <li>
            <em>
              <HighlightedFeedback pattern={NON_ASCII_RE} text={asset[elt]} />
            </em>
          </li>
        </ul>,
      );
    }
  }
}

/** @param {Achievement | Leaderboard} asset */
function* check_brackets(asset) {
  if (asset.desc.trim().match(/.[{[(](.+)[}\])]/)) {
    yield new Issue(WritingFeedback.DESC_BRACKETS, "desc");
  }
}

export const WRITING_TESTS = [check_title_case, check_writing_mistakes, check_brackets];
