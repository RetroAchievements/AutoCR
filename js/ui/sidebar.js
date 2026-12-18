import { createRoot } from "react-dom/client";
import { useEffect, Fragment } from "react";
import { AchievementInfo, LeaderboardInfo } from "./asset-info";
import { CodeNotesOverview } from "./code-notes";
import { CodeReviewOverview } from "./code-review";
import { scrollTo, route_change } from "./navigation";
import { RichPresenceOverview } from "./rich-presence";
import { AchievementSetOverview } from "./set-overview";
import { game } from "./state";
import { GlobalTooltip } from "./tooltip";
/** @import { MouseEvent as ReactMouseEvent, ReactNode } from "react" */

const container = createRoot(
  /** @type {HTMLElement} */ (document.getElementById("info-container")),
);

// CSS class for each FeedbackSeverity value, in order.
const SEVERITY_TO_CLASS = ["pass", "info", "warn", "fail", "fail"];

/** @param {HTMLElement} tab */
function selectTab(tab) {
  const ASSETLIST = /** @type {HTMLElement} */ (document.getElementById("asset-list"));
  for (const x of ASSETLIST.getElementsByClassName("selected")) {
    x.classList.remove("selected");
  }
  tab.classList.add("selected");

  scrollTo(tab);
  /** @type {HTMLElement} */ (document.getElementById("asset-info")).scrollTop = 0;
}

/**
 * @param {ReactMouseEvent<HTMLTableRowElement>} e
 * @param {ReactNode} node
 */
function show_overview(e, node) {
  container.render(
    <Fragment>
      <GlobalTooltip />
      {node}
    </Fragment>,
  );
  selectTab(e.currentTarget);

  const route = e.currentTarget.getAttribute("data-route");
  history.pushState({}, "", `#!/game/${game.id}${route}`);
}

function SetOverviewTab() {
  const warn = SEVERITY_TO_CLASS[game.set.feedback.status()];
  return (
    <tr
      className={`asset-row ${warn}`}
      data-route=""
      id="asset-set-overview"
      onClick={(e) => show_overview(e, <AchievementSetOverview />)}
    >
      <td className="asset-name">🗺️ Set Overview</td>
    </tr>
  );
}

function CodeReviewTab() {
  return (
    <tr
      className={`asset-row`}
      data-route="/review"
      id="asset-code-review"
      onClick={(e) => show_overview(e, <CodeReviewOverview />)}
    >
      <td className="asset-name">🔍 Detailed Set Breakdown</td>
    </tr>
  );
}

function CodeNotesTab() {
  if (game.notes.length === 0) {
    return null;
  }
  const warn = SEVERITY_TO_CLASS[game.notes.feedback.status()];
  return (
    <tr
      className={`asset-row ${warn}`}
      data-route="/notes"
      id="asset-code-notes"
      onClick={(e) => show_overview(e, <CodeNotesOverview />)}
    >
      <td className="asset-name">📝 Code Notes</td>
    </tr>
  );
}

function RichPresenceTab() {
  if (!game.rp || game.rp.displayStrings.length === 0) {
    return null;
  }
  const warn = SEVERITY_TO_CLASS[game.rp.feedback.status()];
  return (
    <tr
      className={`asset-row ${warn}`}
      data-route="/richp"
      id="asset-rich-presence"
      onClick={(e) => show_overview(e, <RichPresenceOverview />)}
    >
      <td className="asset-name">🎮 Rich Presence</td>
    </tr>
  );
}

function AchievementTabs() {
  let achievements = game.set.getAchievements();
  if (achievements.length === 0) {
    return null;
  }

  // preload all images
  if (game.set.icon) {
    new Image().src = game.set.icon;
  }
  for (const ach of achievements) {
    new Image().src = ach.badge;
  }

  achievements = achievements.sort((a, b) => a.state.rank - b.state.rank);
  return (
    <>
      <tr className="asset-header">
        <td>Achievements</td>
      </tr>
      {achievements.map((ach) => {
        const warn = SEVERITY_TO_CLASS[ach.feedback.status()];
        return (
          <tr
            className={`asset-row ${warn}`}
            data-route={`/achievement/${ach.id}`}
            id={ach.toRefString()}
            key={`a${ach.id}`}
            onClick={(e) => show_overview(e, <AchievementInfo ach={ach} />)}
          >
            <td className="asset-name">
              🏆 {ach.state.marker}
              {ach.title} ({ach.points})
            </td>
          </tr>
        );
      })}
    </>
  );
}

function LeaderboardTabs() {
  let leaderboards = game.set.getLeaderboards();
  if (leaderboards.length === 0) {
    return null;
  }

  leaderboards = leaderboards.sort((a, b) => a.state.rank - b.state.rank);
  return (
    <>
      <tr className="asset-header">
        <td>Leaderboards</td>
      </tr>
      {leaderboards.map((lb) => {
        const warn = SEVERITY_TO_CLASS[lb.feedback.status()];
        return (
          <tr
            className={`asset-row ${warn}`}
            data-route={`/leaderboard/${lb.id}`}
            id={lb.toRefString()}
            key={`b${lb.id}`}
            onClick={(e) => show_overview(e, <LeaderboardInfo lb={lb} />)}
          >
            <td className="asset-name">
              📊 {lb.hidden.marker} {lb.state.marker}
              {lb.title}
            </td>
          </tr>
        );
      })}
    </>
  );
}

export function SidebarTabs() {
  // oxlint-disable-next-line @nkzw/require-use-effect-arguments
  useEffect(route_change);

  return (
    <>
      <SetOverviewTab />
      <CodeNotesTab />
      <RichPresenceTab />
      <CodeReviewTab />
      <AchievementTabs />
      <LeaderboardTabs />
    </>
  );
}
