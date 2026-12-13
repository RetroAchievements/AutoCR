/* oxlint-disable react/static-components */
import { useEffect, useState, useRef } from "react";
/** @import { ReactNode } from "react" */
/** @import { Achievement, Leaderboard } from "../achievements" */
/** @import { FeedbackRule } from "../checks/issue" */
import { FeedbackSeverity } from "../checks/issue";
import { Feedback } from "../feedback";
import { ReqFlag, MemSize } from "../logic";
import { copy_to_clipboard, ConsoleIcon, KeywordList, SetBadge, AssetCard } from "./shared";
import { game } from "./state";

/**
 * @param {Achievement} ach
 * @param {string[]} ops
 */
const usesOps = (ach, ops) =>
  ops.some((op) => (ach.feedback.stats.source_modification.get(op) ?? 0) > 0);

/**
 * @param {(Achievement | Leaderboard)[]} assets
 * @param {FeedbackRule[]} warn
 */
function has_issue(assets, warn) {
  return assets.some((asset) =>
    asset.feedback.issues.some((g) =>
      g.some((issue) => warn.includes(issue.type) && issue.severity > FeedbackSeverity.INFO),
    ),
  );
}

export function CodeReviewOverview() {
  const feedback = game.set.feedback;
  const stats = feedback.stats;

  const achievements = game.set.getAchievements();
  const leaderboards = game.set.getLeaderboards();

  const all_assets = [...achievements, ...leaderboards];
  const all_stats = [
    ...achievements.map((ach) => ach.feedback.stats),
    ...leaderboards.map((lb) => lb.feedback.stats["STA"]),
  ];

  const set_contents = [
    [achievements.length, "achievement"],
    [leaderboards.length, "leaderboard"],
  ];

  const pOCA = all_stats.filter((stats) => stats.memlookups.size <= 1).length / all_assets.length;
  const pDelta =
    all_assets.filter((asset) =>
      asset.feedback.issues.some((g) =>
        g.some((issue) =>
          /** @type {FeedbackRule[]} */ ([
            Feedback.IMPROPER_DELTA,
            Feedback.MISSING_DELTA,
          ]).includes(issue.type),
        ),
      ),
    ).length / all_assets.length;
  const pUUO =
    all_assets.filter((asset) =>
      asset.feedback.issues.some((g) =>
        g.some((issue) =>
          /** @type {FeedbackRule[]} */ ([
            Feedback.UUO_PAUSE,
            Feedback.UUO_RESET,
            Feedback.UUO_RNI,
          ]).includes(issue.type),
        ),
      ),
    ).length / all_assets.length;

  const review_row = [
    "",
    achievements.some((x) => x.achtype === "progression" || x.achtype === "win_condition") ? 1 : 0,
    "",
    "",
    "",
    leaderboards.length ? "" : 0,
    achievements.some((x) => x.achtype !== "") ? "" : 1,
    "",
    "",
    all_assets.some((asset) =>
      asset.feedback.issues.some((g) =>
        g.some((issue) => issue.type.type === "writing" && issue.severity > FeedbackSeverity.INFO),
      ),
    )
      ? 0
      : 1,
    "",
    "",
    "",
    game.notes.some((note) => note.type != null && note.type !== MemSize.BYTE) ? "" : 0,
    game.notes.some((note) => note.note.match(/bit\s?[0-7]/g) != null) ? 1 : 0,
    "",
    game.notes.some((note) => note.isProbablePointer()) ? 1 : "-",
    "",
    game.notes.feedback.issues.some((g) =>
      g.some((issue) => issue.type.type === "codenotes" && issue.severity > FeedbackSeverity.INFO),
    )
      ? 0
      : 1,
    "",
    has_issue(all_assets, [Feedback.IMPROPER_DELTA, Feedback.MISSING_DELTA]) ? 0 : 1,
    Math.min(1, stats.all_cmps.difference(new Set(["="])).size * 0.2),
    has_issue(all_assets, [Feedback.TYPE_MISMATCH]) ? 0 : 1,
    !stats.all_flags.has(ReqFlag.ANDNEXT)
      ? "-"
      : has_issue(all_assets, [Feedback.USELESS_ANDNEXT])
        ? 0
        : 1,
    !stats.using_alt_groups.length
      ? "-"
      : has_issue(all_assets, [Feedback.COMMON_ALT, Feedback.USELESS_ALT])
        ? 0
        : 1,
    !stats.all_flags.has(ReqFlag.ORNEXT) ? "-" : 1,
    !stats.using_hitcounts.length
      ? "-"
      : has_issue(all_assets, [Feedback.HIT_NO_RESET, Feedback.RESET_HITCOUNT_1])
        ? 0
        : 1,
    achievements.some((ach) => ach.feedback.stats.start_reset_trigger) ? "-" : 1,
    !stats.using_pauselock.length
      ? "-"
      : has_issue(all_assets, [Feedback.PAUSELOCK_NO_RESET])
        ? 0
        : 1,
    (game.rp?.displayStrings.length === 1 ? 0 : 0.5) +
      (game.rp?.scriptLookups.every((l) => l.isFormatter()) ? 0 : 0.5),
    !leaderboards.length ? "-" : 1,
    pOCA ? (-pOCA).toFixed(1) : "",
    "",
    pDelta ? (-pDelta).toFixed(1) : "",
    "",
    pUUO ? (-pUUO).toFixed(1) : "",
    !stats.using_prior.length ? "-" : 1,
    !stats.all_sizes.has(MemSize.BITCOUNT) ? "-" : 1,
    "",
    !all_stats.some((stats) => stats.addhits_complex_or > 0) ? "-" : 1,
    !stats.all_flags.has(ReqFlag.ADDSOURCE) && !stats.all_flags.has(ReqFlag.SUBSOURCE) ? "-" : 1,
    !achievements.some((ach) => usesOps(ach, ["*", "/", "+", "-"])) ? "-" : 1,
    !all_stats.some((stats) => stats.pause_ifs > stats.pause_locks)
      ? "-"
      : has_issue(all_assets, [Feedback.UUO_PAUSE])
        ? 0
        : 1,
    "",
    !stats.all_flags.has(ReqFlag.RESETNEXTIF)
      ? "-"
      : has_issue(all_assets, [Feedback.UUO_RNI])
        ? 0
        : 1,
    ![ReqFlag.MEASURED, ReqFlag.MEASUREDP, ReqFlag.MEASUREDIF].some((flag) =>
      stats.all_flags.has(flag),
    )
      ? "-"
      : 1,
    !stats.all_flags.has(ReqFlag.TRIGGER)
      ? "-"
      : has_issue(all_assets, [Feedback.UUO_TRIGGER])
        ? 0
        : 1,
    !all_stats.some((stats) => stats.mixed_andor_chains > 0) ? "-" : 1,
    "",
    !stats.all_flags.has(ReqFlag.SUBHITS) ? "-" : 1,
    !stats.all_flags.has(ReqFlag.ADDADDRESS) ? "-" : 1,
    "",
    !stats.using_remember_recall.length ? "-" : 1,
    !achievements.some((ach) => usesOps(ach, ["&", "^", "%"])) ? "-" : 1,
    ![
      MemSize.DBL32,
      MemSize.DBL32_BE,
      MemSize.FLOAT,
      MemSize.FLOAT_BE,
      MemSize.MBF32,
      MemSize.MBF32_LE,
    ].some((size) => stats.all_sizes.has(size))
      ? "-"
      : 1,
    "",
  ];

  /** @param {{ assets: (Achievement | Leaderboard)[], label: ReactNode, warn?: FeedbackRule[] }} props */
  // oxlint-disable-next-line unicorn/consistent-function-scoping
  function AssetCardList({ assets, label, warn = /** @type {FeedbackRule[]} */ ([]) }) {
    const body = assets.map((asset) => (
      <AssetCard
        asset={asset}
        key={asset.id}
        warn={asset.feedback.issues.some((g) =>
          g.some((issue) => warn.includes(issue.type) && issue.severity > FeedbackSeverity.INFO),
        )}
      />
    ));

    return (
      <li>
        <details>
          <summary>
            {label}: {assets.length} asset{assets.length === 1 ? "" : "s"}
          </summary>
          <ul>{body}</ul>
        </details>
      </li>
    );
  }

  /** @param {{ flag: ReqFlag, warn?: FeedbackRule[] }} props */
  function AssetsByFlag({ flag, warn = /** @type {FeedbackRule[]} */ ([]) }) {
    // generate_set_stats adds an entry for every flag.
    return (
      <AssetCardList
        assets={[.../** @type {Set<Achievement | Leaderboard>} */ (stats.using_flag.get(flag))]}
        label={
          <>
            <code>{flag.name}</code>
          </>
        }
        warn={warn}
      />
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
        <div className="float-right">
          <button onClick={(e) => copy_to_clipboard(review_row.join("\t"))} type="button">
            Review Data
          </button>
        </div>
        <p>
          Set contains{" "}
          {set_contents
            .filter(([c, _]) => c)
            .map(([c, t]) => `${c} ${t}${c === 1 ? "" : "s"}`)
            .join(" and ")}
        </p>
      </div>
      <div>
        <h1>Basic Toolkit</h1>
        <ul>
          <li>
            Comparison Operators used: ({stats.all_cmps.size}):{" "}
            <KeywordList list={[...stats.all_cmps]} />
          </li>
          <ul>
            <AssetCardList
              assets={achievements.filter(
                (ach) =>
                  ach.feedback.stats.unique_cmps.size > 1 ||
                  !ach.feedback.stats.unique_cmps.has("="),
              )}
              label={<>Using non-equality comparators</>}
            />
          </ul>
          <li>
            Memory Sizes used ({stats.all_sizes.size}):{" "}
            <KeywordList list={[...stats.all_sizes].map((x) => x.name)} />
          </li>
          <ul>
            <AssetCardList
              assets={achievements.filter(
                (ach) =>
                  ach.feedback.stats.unique_sizes.size > 1 ||
                  !ach.feedback.stats.unique_sizes.has(MemSize.BYTE),
              )}
              label={
                <>
                  Using sizes other than <code>8-bit</code>
                </>
              }
              warn={[Feedback.TYPE_MISMATCH]}
            />
            <AssetCardList
              assets={stats.using_bit_ops}
              label={
                <>
                  Using bit operations (<code>BitX</code> or <code>BitCount</code>)
                </>
              }
            />
          </ul>
          <li>
            <code>Mem</code> & <code>Delta</code> Usage
          </li>
          <ul>
            <AssetCardList
              assets={achievements.filter((ach) =>
                ach.feedback.issues.some((g) => g.some((x) => x.type === Feedback.MISSING_DELTA)),
              )}
              label={
                <>
                  Lacking <code>Delta</code>
                </>
              }
            />
            <AssetCardList
              assets={achievements.filter((ach) =>
                ach.feedback.issues.some((g) => g.some((x) => x.type === Feedback.IMPROPER_DELTA)),
              )}
              label={
                <>
                  Using <code>Delta</code> improperly or insufficiently
                </>
              }
            />
          </ul>
          <AssetCardList
            assets={stats.using_alt_groups}
            label={<>Using Alt groups</>}
            warn={[Feedback.COMMON_ALT, Feedback.USELESS_ALT]}
          />
          <li>Hitcounts</li>
          <ul>
            <AssetCardList
              assets={stats.using_checkpoint_hits}
              label={<>Using Checkpoint hits</>}
              warn={[Feedback.HIT_NO_RESET, Feedback.RESET_HITCOUNT_1]}
            />
            <AssetCardList
              assets={stats.using_hitcounts}
              label={
                <>
                  Using hitcounts (<code>&gt;1</code>)
                </>
              }
              warn={[Feedback.HIT_NO_RESET]}
            />
          </ul>
          <li>Specific Flags</li>
          <ul>
            <AssetsByFlag
              flag={ReqFlag.RESETIF}
              warn={[
                Feedback.PAUSELOCK_NO_RESET,
                Feedback.HIT_NO_RESET,
                Feedback.UUO_RESET,
                Feedback.RESET_HITCOUNT_1,
              ]}
            />
            <AssetsByFlag
              flag={ReqFlag.PAUSEIF}
              warn={[Feedback.PAUSELOCK_NO_RESET, Feedback.UUO_PAUSE, Feedback.PAUSING_MEASURED]}
            />
          </ul>
        </ul>
        <h1>Intermediate Toolkit</h1>
        <ul>
          <AssetCardList
            assets={achievements.filter((ach) => ach.feedback.stats.priors > 0)}
            label={
              <>
                Using <code>Prior</code>
              </>
            }
            warn={[Feedback.BAD_PRIOR]}
          />
          <li>Specific Flags</li>
          <ul>
            <AssetsByFlag flag={ReqFlag.ANDNEXT} warn={[Feedback.USELESS_ANDNEXT]} />
            <AssetsByFlag flag={ReqFlag.ADDHITS} warn={[Feedback.HIT_NO_RESET]} />
          </ul>
        </ul>
        <h1>Advanced Toolkit</h1>
        <ul>
          <li>PauseLocks</li>
          <ul>
            <AssetCardList
              assets={stats.using_pauselock}
              label={<>PauseLocks</>}
              warn={[Feedback.PAUSELOCK_NO_RESET]}
            />
            <AssetCardList
              assets={stats.using_pauselock_alt_reset}
              label={<>PauseLocks (with Alt resets)</>}
              warn={[Feedback.PAUSELOCK_NO_RESET]}
            />
          </ul>
          <AssetCardList
            assets={achievements.filter((ach) => ach.feedback.stats.mem_del > 0)}
            label={
              <>
                Using a <code>Mem</code> &ne; <code>Delta</code> counter
              </>
            }
            warn={[]}
          />
          <li>Specific Flags</li>
          <ul>
            <AssetsByFlag
              flag={ReqFlag.RESETNEXTIF}
              warn={[Feedback.PAUSELOCK_NO_RESET, Feedback.HIT_NO_RESET, Feedback.UUO_RNI]}
            />
            <AssetsByFlag flag={ReqFlag.SUBHITS} warn={[Feedback.HIT_NO_RESET]} />
            <AssetsByFlag flag={ReqFlag.ADDADDRESS} warn={[Feedback.STALE_ADDADDRESS]} />
            <AssetsByFlag flag={ReqFlag.ADDSOURCE} warn={[]} />
            <AssetsByFlag flag={ReqFlag.SUBSOURCE} warn={[]} />
            <AssetsByFlag flag={ReqFlag.MEASURED} warn={[Feedback.PAUSING_MEASURED]} />
            <AssetsByFlag flag={ReqFlag.MEASUREDP} warn={[Feedback.PAUSING_MEASURED]} />
            <AssetsByFlag flag={ReqFlag.MEASUREDIF} warn={[]} />
            <AssetsByFlag flag={ReqFlag.TRIGGER} warn={[]} />
            <AssetsByFlag flag={ReqFlag.ORNEXT} warn={[]} />
            <AssetCardList
              assets={stats.using_remember_recall}
              label={
                <>
                  <code>Remember</code>+<code>Recall</code>
                </>
              }
              warn={[]}
            />
          </ul>
          <li>Source modification:</li>
          <ul>
            <AssetCardList
              assets={achievements.filter((ach) => usesOps(ach, ["*", "/", "+", "-"]))}
              label={
                <>
                  Using <code>*</code>, <code>/</code>, <code>+</code>, <code>-</code>
                </>
              }
              warn={[]}
            />
            <AssetCardList
              assets={achievements.filter((ach) => usesOps(ach, ["&", "^", "%"]))}
              label={
                <>
                  Using <code>&</code>, <code>^</code>, <code>%</code>
                </>
              }
              warn={[]}
            />
          </ul>
          <AssetCardList
            assets={achievements.filter((ach) => ach.feedback.stats.mixed_andor_chains > 0)}
            label={
              <>
                Using complex <code>AndNext</code>+<code>OrNext</code> chains
              </>
            }
            warn={[]}
          />
          <AssetCardList
            assets={achievements.filter((ach) => ach.feedback.stats.addhits_complex_or > 0)}
            label={
              <>
                Using <code>AddHits</code> as complex-<code>OR</code>
              </>
            }
            warn={[Feedback.HIT_NO_RESET]}
          />
        </ul>
        <h1>Other Details</h1>
        <ul>
          <AssetCardList
            assets={achievements.filter((ach) => ach.points === 25)}
            label={<>Achievements worth 25 points</>}
            warn={[]}
          />
          <AssetCardList
            assets={achievements.filter((ach) => ach.points > 25)}
            label={<>Achievements worth &gt;25 points</>}
            warn={[]}
          />
        </ul>
        <h1>Badge Grid</h1>
        <BadgeGrid set={game.set} />
      </div>
    </>
  );
}

function BadgeGrid({ set = game.set }) {
  const PADDING = 10;
  const ROWLEN = 10;
  const achs = set.getAchievements();

  const HEIGHT = PADDING + 96 + PADDING + (64 + PADDING) * Math.ceil(achs.length / ROWLEN);
  const WIDTH = 2 * PADDING + (64 + PADDING) * ROWLEN;

  const canvasRef = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const [status, setStatus] = useState("⏳ Initializing...");
  const [isReady, setIsReady] = useState(false);

  const handleCopyClick = async () => {
    if (!isReady) {
      return;
    }

    setStatus("⚙️ Processing...");
    // isReady is only set after the effect has drawn on the mounted canvas.
    const canvas = /** @type {HTMLCanvasElement} */ (canvasRef.current);

    try {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setStatus("❌ Error");
          return;
        }
        try {
          const item = new ClipboardItem({ "image/png": blob });
          await navigator.clipboard.write([item]);
          setStatus("✅ Copied!");
          setTimeout(() => setStatus("📋 Copy Image"), 2000);
        } catch (error) {
          console.error("Clipboard write failed:", error);
          setStatus("❌ Too Large?");
        }
      }, "image/png");
    } catch (error) {
      console.error("Canvas conversion failed:", error);
      setStatus("❌ Error");
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    // Track if this effect is still active to prevent race conditions on fast set switching
    let isActive = true;

    // Only a prior non-2D context request makes getContext("2d") return null.
    const ctx = /** @type {CanvasRenderingContext2D} */ (
      canvas.getContext("2d", { willReadFrequently: true })
    );

    /**
     * @param {string} url
     * @returns {Promise<HTMLImageElement | null>}
     */
    const loadImage = (url) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = url;

        img.onload = () => resolve(img);
        img.onerror = (e) => {
          console.warn("Failed to load:", url, e);
          resolve(null);
        };
      });
    };

    const render = async () => {
      setIsReady(false);

      // 1. Draw Background
      ctx.fillStyle = "#2b374a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 2. Draw Icon Backgrounds (Placeholders)
      ctx.fillStyle = "#111111";
      ctx.fillRect(PADDING + 3, PADDING + 3, 96, 96);

      for (let i = 0; i < achs.length; i++) {
        const x = 2 * PADDING + (i % ROWLEN) * (64 + PADDING);
        const y = PADDING + 96 + PADDING + Math.floor(i / ROWLEN) * (64 + PADDING);
        ctx.fillRect(x + 3, y + 3, 64, 64);
      }

      // 3. Draw Text Metadata
      const authorlist = achs.map((a) => a.author).filter(Boolean);
      /** @type {[string | null, number][]} */
      const authcount = [],
        authors = new Set(authorlist);
      for (const auth of authors) {
        authcount.push([auth, authorlist.filter((x) => x === auth).length]);
      }
      authcount.sort(([, a], [, b]) => b - a);

      /**
       * @param {string} text
       * @param {number} x
       * @param {number} y
       * @param {string | null} [font]
       */
      function dropShadow(text, x, y, font = null, maxwidth = 10_000) {
        if (font) {
          ctx.font = font;
        }
        ctx.fillStyle = "black";
        ctx.fillText(text, x + 2, y + 2, maxwidth);
        ctx.fillStyle = "white";
        ctx.fillText(text, x, y, maxwidth);
      }

      ctx.textBaseline = "top";
      dropShadow(
        set.title || "Untitled",
        PADDING + 96 + PADDING + 5,
        PADDING + 5,
        "bold 32px serif",
        WIDTH - (PADDING * 3 + 96),
      );

      const authorText =
        authcount.length > 0 ? "Set developed by " + authcount.map(([a, _]) => a).join(", ") : "";
      dropShadow(
        authorText,
        PADDING + 96 + PADDING + 10,
        PADDING + 48,
        "18px serif",
        WIDTH - (PADDING * 3 + 96),
      );

      if (set.console && set.console.icon) {
        ctx.textBaseline = "middle";
        ctx.textAlign = "right";
        dropShadow(
          set.console.name,
          WIDTH - (2 * PADDING + 32 + PADDING),
          PADDING + 96 - 16,
          "12px serif",
        );
      }

      // 4. Load Icons (Set & Console) - Parallel
      const iconPromises = [];
      if (set.icon) {
        iconPromises.push(loadImage(set.icon).then((img) => ({ type: "set", img })));
      }
      if (set.console && set.console.icon) {
        const consoleIconUrl = `https://static.retroachievements.org/assets/images/system/${set.console.icon}.png`;
        iconPromises.push(loadImage(consoleIconUrl).then((img) => ({ type: "console", img })));
      }

      const icons = await Promise.all(iconPromises);
      if (!isActive) {
        return;
      }

      icons.forEach(({ type, img }) => {
        if (!img) {
          return;
        }
        if (type === "set") {
          ctx.drawImage(img, PADDING, PADDING, 96, 96);
        }
        if (type === "console") {
          ctx.drawImage(img, WIDTH - 2 * PADDING - 32, PADDING + 96 - 32, 32, 32);
        }
      });

      // 5. Load Badges in Parallel Batches
      const BATCH_SIZE = 10;
      const total = achs.length;
      let loaded = 0;

      for (let i = 0; i < total; i += BATCH_SIZE) {
        if (!isActive) {
          return;
        }

        const batch = achs.slice(i, i + BATCH_SIZE);
        const batchPromises = batch.map((ach, batchIdx) => {
          const globalIdx = i + batchIdx;
          if (!ach.badge) {
            return Promise.resolve();
          }

          return loadImage(ach.badge).then((badgeImg) => {
            if (!isActive) {
              return;
            }
            if (badgeImg) {
              const x = 2 * PADDING + (globalIdx % ROWLEN) * (64 + PADDING);
              const y = PADDING + 96 + PADDING + Math.floor(globalIdx / ROWLEN) * (64 + PADDING);
              ctx.drawImage(badgeImg, x, y, 64, 64);
            }
          });
        });

        await Promise.all(batchPromises);
        loaded += batch.length;
        setStatus(`⏳ ${Math.min(100, Math.round((loaded / total) * 100))}%`);
      }

      if (!isActive) {
        return;
      }
      setIsReady(true);
      setStatus("📋 Copy Image");
    };

    render();

    return () => {
      isActive = false;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        className="copy-btn"
        disabled={!isReady}
        onClick={handleCopyClick}
        style={{
          display: "none",
          opacity: isReady ? 1 : 0.7,
          cursor: isReady ? "pointer" : "wait",
        }}
        type="button"
      >
        {status}
      </button>
      <canvas height={HEIGHT} ref={canvasRef} width={WIDTH}></canvas>
    </div>
  );
}
