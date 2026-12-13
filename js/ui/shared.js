import { Fragment } from "react";
import { Achievement, Leaderboard } from "../achievements";
import { scrollTo, jump_to_asset } from "./navigation";
import { game } from "./state";

export async function copy_to_clipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    console.error(error.message);
  }
}

export function ConsoleIcon({ console = null }) {
  if (console == null) {
    console = game.set.console;
  }
  if (console == null) {
    return null;
  }

  return (
    <a href={`https://retroachievements.org/system/${console.id}/games`}>
      <img
        src={`https://static.retroachievements.org/assets/images/system/${console.icon}.png`}
        title={console.name}
      />
    </a>
  );
}

export function KeywordList({ list, sorted = true }) {
  list = [...list];
  if (list.length === 0) {
    return <>None</>;
  }
  if (sorted) {
    list.sort();
  }
  return (
    <>
      {list.map((x, i) => (
        <Fragment key={x}>
          {i === 0 ? "" : ", "} <code>{x}</code>
        </Fragment>
      ))}
    </>
  );
}

function IssueList({ issues = [] }) {
  if (issues.length === 0) {
    return null;
  }
  return (
    <ul>
      {issues.map((issue, i) => (
        <li key={i}>
          <sup>
            (
            <a
              href="#"
              onClick={() => {
                const ctarget =
                  typeof issue.target === "string"
                    ? `asset-${issue.target}`
                    : issue.target?.toRefString();
                if (ctarget) {
                  scrollTo(document.getElementById(ctarget));
                }
              }}
            >
              #{i + 1}
            </a>
            )
          </sup>{" "}
          {issue.type.desc}
          {issue.type.ref.map((ref, i) => (
            <Fragment key={i}>
              <sup key={ref}>
                [<a href={ref}>ref</a>]
              </sup>
            </Fragment>
          ))}
          {issue.detail}
        </li>
      ))}
    </ul>
  );
}

function SubFeedback({ issues = [], label = "" }) {
  if (issues.length === 0) {
    return null;
  }
  return (
    <>
      <h2>{label}</h2>
      <IssueList issues={issues} />
    </>
  );
}

export function AssetFeedback({ issues = [] }) {
  if (!issues.some((x) => x.length > 0)) {
    return null;
  }
  return (
    <div className="feedback">
      <h1>Feedback</h1>
      {issues.map((group, i) => (
        <SubFeedback issues={group} key={i} label={group.label} />
      ))}
    </div>
  );
}

export function SetBadge({ href = null }) {
  return (
    <a href={href ? href : `https://retroachievements.org/game/${game.id}`}>
      <img
        className="icon float-left"
        src={
          game.set.icon ? game.set.icon : "https://media.retroachievements.org/Images/000001.png"
        }
      />
    </a>
  );
}

function AchievementBadge({ ach, className = "" }) {
  if (ach == null) {
    return null;
  }
  return (
    <img
      className={"icon " + className}
      src={ach.badge ? ach.badge : "https://media.retroachievements.org/Images/000001.png"}
    />
  );
}

export function LinkedAchievementBadge({ ach, className = "" }) {
  return (
    <a href={`https://retroachievements.org/achievement/${ach.id}`}>
      <AchievementBadge ach={ach} className={className} />
    </a>
  );
}

export function AssetCard({ asset, warn }) {
  let body = null;
  // oxlint-disable-next-line @nkzw/no-instanceof
  if (asset instanceof Achievement) {
    let icon = null;
    if (asset.achtype === "progression") {
      icon = <span title="progression">✅</span>;
    }
    if (asset.achtype === "win_condition") {
      icon = <span title="win_condition">🏅</span>;
    }
    if (asset.achtype === "missable") {
      icon = <span title="missable">⚠️</span>;
    }
    body = (
      <>
        <div>
          <AchievementBadge ach={asset} />
        </div>
        <div>
          <p>
            🏆 <strong>{asset.title}</strong> ({asset.points}) {icon}
          </p>
          <p>
            <em>{asset.desc}</em>
          </p>
        </div>
      </>
    );
    // oxlint-disable-next-line @nkzw/no-instanceof
  } else if (asset instanceof Leaderboard) {
    body = (
      <>
        <div>
          <p>
            📊 <strong>{asset.title}</strong>
          </p>
          <p>
            <em>{asset.desc}</em>
          </p>
        </div>
      </>
    );
  }
  return (
    <div
      className={"asset-card" + (warn ? " warning" : "")}
      onClick={() => {
        jump_to_asset(asset);
      }}
    >
      {body}
    </div>
  );
}
