/* oxlint-disable react/static-components */
/** @import { ReactNode } from "react" */
/** @import { Achievement, Leaderboard } from "../achievements" */
import { useEffect, useRef, Fragment } from "react";
import { AssetState } from "../achievements";
import { ReqFlag, toDisplayHex } from "../logic";
import { ConsoleIcon, KeywordList, AssetFeedback, SetBadge } from "./shared";
import { game } from "./state";

/** @param {{ setup: (canvas: HTMLCanvasElement) => void }} props */
function ChartCanvas({ setup }) {
  const graph = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  useEffect(() => {
    // Effects run after mount, when the ref holds the canvas.
    setup(/** @type {HTMLCanvasElement} */ (graph.current));
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={graph} />;
}

export function AchievementSetOverview() {
  const feedback = game.set.feedback;
  // oxlint-disable-next-line no-unused-vars
  const feedback_targets = new Set(feedback.issues.flat().map((x) => x.target));
  const stats = feedback.stats;

  function AverageFeedback() {
    const ravg = Math.round(stats.avg_points);
    if (ravg < 5) {
      return <strong>(low)</strong>;
    }
    if (ravg < 4) {
      return <strong>(very low)</strong>;
    }
    if (ravg > 10) {
      return <strong>(high)</strong>;
    }
    if (ravg > 15) {
      return <strong>(very high)</strong>;
    }
    return null;
  }

  // oxlint-disable-next-line unicorn/consistent-function-scoping
  function CodeNotesInfo() {
    if (game.notes.length === 0) {
      return null;
    }
    // oxlint-disable-next-line no-unused-vars
    const notestats = game.notes.feedback.stats;
    // generate_set_stats sets missing_notes whenever the game has code notes, checked above.
    const setstats = game.set.feedback.stats;
    const missing_notes = /** @type {Map<number, string[]>} */ (setstats.missing_notes);
    return (
      <>
        <li>Code Notes:</li>
        <ul>
          <li>
            <details>
              <summary>Missing code notes: {missing_notes.size} (click to expand)</summary>
              <ul>
                {[...missing_notes.entries()]
                  .sort(([a, _1], [b, _2]) => a - b)
                  .map(([addr, loc]) => (
                    <Fragment key={addr}>
                      <li>
                        <code>{toDisplayHex(addr)}</code>
                      </li>
                      <ul>
                        {loc.map((x, i) => (
                          <li key={i}>used in {x}</li>
                        ))}
                      </ul>
                    </Fragment>
                  ))}
              </ul>
            </details>
          </li>
        </ul>
      </>
    );
  }

  // oxlint-disable-next-line unicorn/consistent-function-scoping
  function RichPresenceInfo() {
    if (!game.rp) {
      return null;
    }
    const stats = game.rp.feedback.stats;
    return (
      <>
        <li>Rich Presence:</li>
        <ul>
          <li>Is dynamic? {stats.is_dynamic_rp ? "Yes ✅" : "No ❌⚠️"}</li>
          <li>
            Display clauses: {stats.display_groups} ({stats.cond_display} conditional displays)
          </li>
          <ul>
            <li>Max lookups in one display: {stats.max_lookups}</li>
            <li>Min lookups in one display: {stats.min_lookups}</li>
          </ul>
        </ul>
      </>
    );
  }

  /** @param {{ x: number | Achievement[] }} props */
  function ShowPercentage({ x }) {
    if (Array.isArray(x)) {
      x = x.length;
    }
    return (
      <>
        {x} ({Math.round((100 * x) / stats.achievement_count)}%)
      </>
    );
  }

  const achievements = game.set.getAchievements();
  const leaderboards = game.set.getLeaderboards();

  const set_contents = [
    [achievements.length, "achievement"],
    [leaderboards.length, "leaderboard"],
  ];

  const isSetReady =
    game.set.feedback.pass() &&
    game.notes.feedback.pass() &&
    game.rp?.feedback?.pass() &&
    [achievements, leaderboards].every((assetgroup) =>
      assetgroup.every((asset) => asset.feedback.pass()),
    );

  /** @type {ReactNode} */
  let setNotReady = null;
  if (!isSetReady && !achievements.some((ach) => ach.state === AssetState.CORE)) {
    setNotReady = (
      <div className="set-warning">
        <h2>⚠️ This set may not yet be ready for review ⚠️</h2>
        <p>
          There are several errors not yet addressed. Please check the feedback provided for each
          asset.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="main-header">
        <div className="float-right">
          <ConsoleIcon />
        </div>
        <SetBadge />
        <h1 id="asset-title">{game.set.title}</h1>
        <p>
          Set contains{" "}
          {set_contents
            .filter(([c, _]) => c)
            .map(([c, t]) => `${c} ${t}${c === 1 ? "" : "s"}`)
            .join(" and ")}
        </p>
      </div>
      {setNotReady}
      <div className="chart float-right">
        <h3>Achievement Typing</h3>
        <ChartCanvas
          setup={(canvas) => {
            const chartdata = [...stats.achievement_type.entries()];
            /** @type {Record<string, string>} */
            const COLORS = {
              "": "#FBDD70",
              progression: "#8DD7E1",
              win_condition: "#A36FD4",
              missable: "#F28590",
            };
            new Chart(canvas, {
              type: "doughnut",
              data: {
                labels: chartdata.map(([k, _]) => (k ? k : "(none)")),
                datasets: [
                  {
                    label: "achievement count",
                    data: chartdata.map(([_, v]) => v.length),
                    backgroundColor: chartdata.map(([k, _]) => COLORS[k]),
                  },
                ],
              },
            });
          }}
        />
      </div>
      <div className="stats">
        <h1>Statistics</h1>
        <ul>
          <li>Achievements</li>
          <ul>
            <li>
              {stats.achievement_count} achievements: <></>
              {[...stats.achievement_type.entries()]
                .map(([k, v]) => `${v.length} ${k ? k : "standard"}`)
                .join(", ")}
            </li>
            <li>Total points: {stats.total_points}</li>
            <li>
              <span title="~7 points per achievement is a good target">Average points</span>: ~
              {stats.avg_points.toFixed(1)} <AverageFeedback />
            </li>
          </ul>

          <li>Leaderboards</li>
          <ul>
            <li>
              {stats.leaderboard_count}{" "}
              <span title="breakdown determined heuristically">leaderboards</span>:
            </li>
            <ul>
              {[...stats.leaderboard_type.entries()].map(([k, v]) => (
                <li key={k}>
                  {v.length} {k}
                </li>
              ))}
            </ul>
            <li>Instant submission leaderboards: {stats.lb_instant_submission}</li>
            <li>Leaderboards with complex/conditional value: {stats.lb_conditional_value}</li>
          </ul>

          <RichPresenceInfo />

          <li>Proficiencies</li>
          <ul>
            <li>
              Flags used ({stats.all_flags.size}):{" "}
              <KeywordList list={[...stats.all_flags].map((x) => x.name)} />
            </li>
            <ul>
              {[...stats.all_flags].sort().map((k) => (
                <li key={k.name}>
                  <code>{k.name}</code> used in{" "}
                  {/** @type {Set<Achievement | Leaderboard>} */ (stats.using_flag.get(k)).size}{" "}
                  achievements
                </li>
              ))}
              <li>
                Unused flags:{" "}
                <KeywordList
                  list={[...new Set(Object.values(ReqFlag)).difference(stats.all_flags)].map(
                    (x) => x.name,
                  )}
                />
              </li>
            </ul>
            <li>
              Comparisons used ({stats.all_cmps.size}): <KeywordList list={[...stats.all_cmps]} />
            </li>
            <li>
              Sizes used ({stats.all_sizes.size}):{" "}
              <KeywordList list={[...stats.all_sizes].map((x) => x.name)} />
            </li>
            <li>Achievement features:</li>
            <ul>
              <li>
                Achievements using <code>Delta</code> checks:{" "}
                <ShowPercentage x={stats.using_delta} />
              </li>
              <li>
                Achievements using <code>Prior</code>: <ShowPercentage x={stats.using_prior} />
              </li>
              <li>Achievements using Alt groups: {stats.using_alt_groups.length}</li>
              <li>Achievements using hitcounts: {stats.using_hitcounts.length}</li>
              <li>
                Achievements using{" "}
                <span title="requirements with a hitcount of 1">checkpoint hits</span>:{" "}
                {stats.using_checkpoint_hits.length}
              </li>
              <li>
                Achievements using{" "}
                <span title="BitX and BitCount memory sizes">bit operations</span>:{" "}
                {stats.using_bit_ops.length}
              </li>
              <li>
                Achievements using <span title="PauseIf with a hitcount">PauseLocks</span>:{" "}
                {stats.using_pauselock.length} ({stats.using_pauselock_alt_reset.length} with Alt
                reset)
              </li>
            </ul>
          </ul>

          <CodeNotesInfo />
        </ul>
      </div>
      <AssetFeedback issues={feedback.issues} />
    </>
  );
}
