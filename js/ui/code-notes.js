/** @import { IssueGroup } from "../feedback" */
/** @import { CodeNote, Leaderboard } from "../achievements" */
/** @import { IssueTarget } from "../checks/issue" */
/** @import { MouseEvent as ReactMouseEvent } from "react" */
import { useState, Fragment } from "react";
import { Achievement } from "../achievements";
import { toDisplayHex } from "../logic";
import { jump_to_asset } from "./navigation";
import { ConsoleIcon, AssetFeedback, SetBadge } from "./shared";
import { game } from "./state";
import { TooltipManager } from "./tooltip";

function CodeNotesTable({
  notes = /** @type {CodeNote[]} */ ([]),
  issues: issueGroups = /** @type {IssueGroup[]} */ ([]),
}) {
  /** @param {{ asset: Achievement | Leaderboard | string }} props */
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  function LinkToAsset({ asset }) {
    if (typeof asset === "string") {
      return <>{asset}</>;
    }

    /** @param {ReactMouseEvent} e */
    const handleclick = (e) => {
      jump_to_asset(asset);
      TooltipManager.startHide();
      e.preventDefault();
      return false;
    };

    const route = document.getElementById(asset.toRefString())?.getAttribute("data-route");
    // oxlint-disable-next-line @nkzw/no-instanceof
    if (asset instanceof Achievement) {
      return (
        <>
          🏆{" "}
          <a href={`#!/game/${game.id}${route}`} onClick={handleclick}>
            {asset.title}
          </a>
        </>
      );
    }
    return (
      <>
        📊{" "}
        <a href={`#!/game/${game.id}${route}`} onClick={handleclick}>
          {asset.title}
        </a>
      </>
    );
  }

  const issues = issueGroups.flat();
  return (
    <div className="data-table">
      <table className="code-notes">
        <thead>
          <tr className="group-hdr header">
            <td colSpan={4}>Code Notes</td>
          </tr>
          <tr className="col-hdr header">
            <td>Address</td>
            <td>Note</td>
            <td>Author</td>
            <td>Assets</td>
          </tr>
        </thead>
        <tbody>
          {notes.map((note) => (
            <tr
              className={issues.some((x) => x.target === note) ? "warn" : ""}
              id={note.toRefString()}
              key={note.addr}
            >
              <td>
                {toDisplayHex(note.addr)}
                {note.isArray() ? (
                  <>
                    <br />
                    &#x2010;&nbsp;{toDisplayHex(note.addr + note.size - 1)}
                  </>
                ) : (
                  <></>
                )}
              </td>
              <td>
                <pre>{note.note}</pre>
              </td>
              <td>
                <span
                  className="tooltip"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    TooltipManager.show(<pre>{note.author}</pre>, rect);
                  }}
                  onMouseLeave={() => TooltipManager.startHide()}
                >
                  <a href={`https://retroachievements.org/user/${note.author}`}>
                    <img
                      height="24"
                      src={`https://media.retroachievements.org/UserPic/${note.author}.png`}
                      width="24"
                    />
                  </a>
                </span>
              </td>
              <td>
                <span
                  className="tooltip"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    TooltipManager.show(
                      <ul style={{ width: "500px", listStyleType: "none", padding: 0, margin: 0 }}>
                        {note.assetList.map((a, i) => (
                          <li key={i}>
                            <LinkToAsset asset={a} />
                          </li>
                        ))}
                      </ul>,
                      rect,
                    );
                  }}
                  onMouseLeave={() => TooltipManager.startHide()}
                >
                  {note.assetList.length}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CodeNotesOverview() {
  const feedback = game.notes.feedback;
  const feedback_targets = new Set(feedback.issues.flat().map((x) => x.target));
  const stats = feedback.stats;

  const authors = new Set(game.notes.map((note) => note.author));
  const [authState, setAuthState] = useState(
    Object.fromEntries([...authors].map((a) => [a, true])),
  );
  const [warnsOnly, setWarnsOnly] = useState(false);
  const [hideUnused, setHideUnused] = useState(false);
  const [hideUsed, setHideUsed] = useState(false);

  let displaynotes = game.notes.filter((note) => authState[String(note.author)]);
  if (warnsOnly) {
    displaynotes = displaynotes.filter((note) => feedback_targets.has(note));
  }
  if (hideUnused) {
    displaynotes = displaynotes.filter((note) => note.assetList.length > 0);
  }
  if (hideUsed) {
    displaynotes = displaynotes.filter((note) => note.assetList.length === 0);
  }
  /** @type {Set<IssueTarget>} */
  const shownNotes = new Set(displaynotes);
  const displayissues = feedback.issues.map((group) =>
    group.filterIssues((issue) => !issue.target || shownNotes.has(issue.target)),
  );

  return (
    <>
      <div className="main-header">
        <div className="float-right">
          <ConsoleIcon />
        </div>
        <SetBadge href={`https://retroachievements.org/codenotes.php?g=${game.id}`} />
        <h1 id="asset-title">{game.set.title}</h1>
        <ul className="list-inside">
          <li>
            <a href={`https://retroachievements.org/codenotes.php?g=${game.id}`}>
              {game.notes.length} code notes
            </a>{" "}
            <></>
            by {authors.size} author(s):{" "}
            {[...authors].map((name, i) => (
              <Fragment key={name}>
                {i > 0 ? " | " : ""}
                <span>
                  <input
                    defaultChecked
                    onChange={(e) => {
                      setAuthState(
                        Object.assign({}, authState, {
                          [String(name)]: e.currentTarget.checked,
                        }),
                      );
                    }}
                    type="checkbox"
                  />{" "}
                  <a href={`https://retroachievements.org/user/${name}`}>{name}</a>
                </span>
              </Fragment>
            ))}
          </li>
          <li>
            <label htmlFor="warnsOnly">Only show warnings</label>
            <input
              id="warnsOnly"
              onChange={(e) => {
                setWarnsOnly(e.currentTarget.checked);
              }}
              type="checkbox"
            />
            {" | "}
            <label htmlFor="hideUnused">Hide unused notes</label>
            <input
              id="hideUnused"
              onChange={(e) => {
                setHideUnused(e.currentTarget.checked);
              }}
              type="checkbox"
            />
            {" | "}
            <label htmlFor="hideUsed">Hide used notes</label>
            <input
              id="hideUsed"
              onChange={(e) => {
                setHideUsed(e.currentTarget.checked);
              }}
              type="checkbox"
            />
          </li>
        </ul>
      </div>

      <button
        className="float-right"
        onClick={() => {
          let delnotes = `1.0.0.0\n${game.set.title}\n`;
          for (const note of displaynotes) {
            delnotes += `N0:${toDisplayHex(note.addr)}:""\n`;
          }

          const e = document.createElement("a");
          e.setAttribute("href", "data:text/plaincharset=utf-8," + encodeURIComponent(delnotes));
          e.setAttribute("download", `${game.id}-User.txt`);

          e.style.display = "none";
          document.body.append(e);
          e.click();
          document.body.removeChild(e);
        }}
        type="button"
      >
        Quick Delete
      </button>
      <CodeNotesTable issues={displayissues} notes={displaynotes} />

      <div className="stats">
        <h1>Statistics</h1>
        <ul>
          <li>
            {stats.notes_count} code notes ({stats.notes_used} used, {stats.notes_unused} unused)
          </li>
          <li>Sizes noted</li>
          <ul>
            {[...stats.size_counts.entries()].map(([k, v]) => (
              <li key={k}>
                <code>{k}</code>: {v}
              </li>
            ))}
          </ul>
          <li>Author contributions</li>
          <ul>
            {[...stats.author_counts.entries()].map(([k, v]) => (
              <li key={k}>
                <a href={`https://retroachievements.org/user/${k}`}>{k}</a>: {v} (
                {((100 * v) / stats.notes_count).toFixed(1)}%)
              </li>
            ))}
          </ul>
        </ul>
      </div>

      <AssetFeedback issues={displayissues} />
    </>
  );
}
