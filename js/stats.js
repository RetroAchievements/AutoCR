import { BitProficiency, PAUSERESET, ReqFlag, ReqType, MemSize, Logic } from "./logic";
import { Leaderboard, AssetState } from "./achievements";
/** @import { Achievement, LeaderboardTag, LookupRange, RichPresence } from "./achievements" */
/** @import { Game } from "./game" */
/** @import { FormatType, Requirement } from "./logic" */

/**
 * @typedef {object} LogicStats
 * @property {number} mem_length
 * @property {number} group_count
 * @property {number} alt_groups
 * @property {number} group_maxsize
 * @property {number} cond_count
 * @property {Set<ReqFlag>} unique_flags
 * @property {Set<string>} unique_cmps
 * @property {Set<MemSize>} unique_sizes
 * @property {Set<MemSize>} unique_sizes_all
 * @property {number} max_chain
 * @property {number} hit_targets
 * @property {number} checkpoint_hits
 * @property {number} hit_target_many
 * @property {number} pause_ifs
 * @property {number} pause_locks
 * @property {number} reset_ifs
 * @property {number} reset_with_hits
 * @property {number} deltas
 * @property {number} priors
 * @property {Set<number>} addresses
 * @property {Set<string>} memlookups
 * @property {number} mem_del
 * @property {number} pauselock_alt_reset
 * @property {Map<string, number>} source_modification
 * @property {boolean} remember_recall
 * @property {number} mixed_andor_chains
 * @property {number} addhits_complex_or
 * @property {boolean} start_reset_trigger
 */

/**
 * @typedef {{ is_instant_submission: boolean, conditional_value: boolean }
 *   & Record<LeaderboardTag, LogicStats>} LeaderboardStats
 */

/**
 * @typedef {object} CodeNoteStats
 * @property {Map<string, number>} size_counts
 * @property {Map<string | null | undefined, number>} author_counts
 * @property {number} notes_count
 * @property {number} notes_used
 * @property {number} notes_unused
 */

/**
 * @typedef {object} RichPresenceStats
 * @property {number} mem_length
 * @property {Map<string, FormatType | null>} custom_macros
 * @property {Map<string, LookupRange[]>} lookups
 * @property {number} display_groups
 * @property {number} cond_display
 * @property {number} max_lookups
 * @property {number} min_lookups
 * @property {boolean} is_dynamic_rp
 */

/**
 * @typedef {object} SetStats
 * @property {number} achievement_count
 * @property {number} leaderboard_count
 * @property {Map<AssetState, number>} achievement_state
 * @property {Map<string, Achievement[]>} achievement_type
 * @property {number} total_points
 * @property {number} avg_points
 * @property {Set<ReqFlag>} all_flags
 * @property {Set<string>} all_cmps
 * @property {Set<MemSize>} all_sizes
 * @property {Achievement[]} using_bit_ops
 * @property {Achievement[]} using_alt_groups
 * @property {Achievement[]} using_delta
 * @property {Achievement[]} using_prior
 * @property {Achievement[]} using_hitcounts
 * @property {Achievement[]} using_checkpoint_hits
 * @property {Achievement[]} using_pauselock
 * @property {Achievement[]} using_pauselock_alt_reset
 * @property {Achievement[]} using_remember_recall
 * @property {Map<ReqFlag, Set<Achievement | Leaderboard>>} using_flag
 * @property {Map<string, Leaderboard[]>} leaderboard_type
 * @property {number} lb_instant_submission
 * @property {number} lb_conditional_value
 * @property {Map<number, string[]>} [missing_notes] Set only when the game has code notes.
 */

/**
 * @param {Logic} logic
 * @returns {LogicStats}
 */
export function generate_logic_stats(logic) {
  const stats = {};
  stats.mem_length = -1;

  // flattened version of the logic
  const flat = logic.groups.flat();
  const operands = new Set(logic.getOperands());
  const comparisons = flat.flatMap((req) => (req.isComparisonOperator() ? [req.op] : []));

  // number of groups (number of alt groups is this minus 1)
  stats.group_count = logic.groups.length;
  stats.alt_groups = stats.group_count - 1;

  // size of the largest group
  stats.group_maxsize = Math.max(...logic.groups.map((x) => x.length));

  // total number of conditions
  stats.cond_count = logic.groups.reduce((a, e) => a + e.length, 0);

  // set of unique flags, comparisons, and sizes used in the achievement
  stats.unique_flags = new Set(logic.getFlags());
  stats.unique_cmps = new Set(comparisons);
  stats.unique_sizes = new Set(
    logic.getMemSizes().map((x) => (BitProficiency.has(x) ? MemSize.BYTE : x)),
  );
  stats.unique_sizes_all = new Set(logic.getMemSizes());

  // list of all chained requirements
  /** @type {Requirement[][]} */
  const chains = [];
  for (const g of logic.groups) {
    /** @type {Requirement[]} */
    let curr_chain = [];
    for (const req of g) {
      curr_chain.push(req);
      if (!req.flag || !req.flag.chain) {
        chains.push(curr_chain);
        curr_chain = [];
      }
    }
  }

  // length of longest requirement chain
  stats.max_chain = Math.max(...chains.map((x) => x.length));

  // count of requirements with hit counts
  stats.hit_targets = flat.filter((x) => x.hits > 0).length;
  stats.checkpoint_hits = flat.filter((x) => !PAUSERESET.has(x.flag) && x.hits === 1).length;
  stats.hit_target_many = flat.filter((x) => x.hits > 1).length;

  // count of requirements with PauseIf
  stats.pause_ifs = flat.filter((x) => x.flag === ReqFlag.PAUSEIF).length;
  stats.pause_locks = flat.filter((x) => x.flag === ReqFlag.PAUSEIF && x.hits > 0).length;

  // count of requirements with ResetIf
  stats.reset_ifs = flat.filter((x) => x.flag === ReqFlag.RESETIF).length;
  stats.reset_with_hits = flat.filter((x) => x.flag === ReqFlag.RESETIF && x.hits > 0).length;

  // count of requirements with Deltas and Prior
  stats.deltas = [...operands].filter((x) => x.type === ReqType.DELTA).length;
  stats.priors = [...operands].filter((x) => x.type === ReqType.PRIOR).length;

  // list of addresses & virtual addresses
  stats.addresses = new Set(logic.getAddresses());
  stats.memlookups = logic.getMemoryLookups();

  // check for Mem>Del Counter
  stats.mem_del = flat.filter(
    (x) =>
      x.hits > 0 &&
      x.isComparisonOperator() &&
      x.op !== "=" &&
      x.rhs &&
      x.lhs.value === x.rhs.value &&
      [x.lhs.type, x.rhs.type].includes(ReqType.MEM) &&
      [x.lhs.type, x.rhs.type].includes(ReqType.DELTA),
  ).length;

  /** @type {Set<number>} */
  const groups_with_reset = new Set();
  for (const [gi, g] of logic.groups.entries()) {
    for (const req of g) {
      if (req.flag === ReqFlag.RESETIF) {
        groups_with_reset.add(gi);
      }
    }
  }

  stats.pauselock_alt_reset = 0;
  for (const [gi, g] of logic.groups.entries()) {
    reqloop: for (const [ri, req] of g.entries()) {
      // this is a pauselock
      if (req.hits > 0 && req.flag === ReqFlag.PAUSEIF) {
        for (let i = ri - 1; i >= 0; i--) {
          if (g[i].flag === ReqFlag.RESETNEXTIF) {
            continue reqloop;
          }
          if (g[i].isTerminating()) {
            break;
          }
        }

        if (groups_with_reset.difference(new Set([gi])).size !== 0) {
          stats.pauselock_alt_reset += 1;
        }
      }
    }
  }

  const smod = (stats.source_modification = new Map(
    ["*", "/", "&", "^", "%", "+", "-"].map((x) => [x, 0]),
  ));
  for (const req of flat) {
    if (req.op === null) {
      continue;
    }
    const count = smod.get(req.op);
    if (count !== undefined) {
      smod.set(req.op, count + 1);
    }
  }

  // is Remember/Recall used in this logic?
  stats.remember_recall =
    flat.some((x) => x.flag === ReqFlag.REMEMBER) ||
    [...operands].some((x) => x.type === ReqType.RECALL);

  // count of achievements with mixed AndNext and OrNext
  stats.mixed_andor_chains = chains.filter(
    (ch) =>
      ch.some((req) => req.flag === ReqFlag.ANDNEXT) &&
      ch.some((req) => req.flag === ReqFlag.ORNEXT),
  ).length;

  // count of achievements with AddHits as a complex-OR
  stats.addhits_complex_or = chains.filter(
    // A chain always holds at least one requirement.
    (ch) =>
      ch.some((req) => req.flag === ReqFlag.ADDHITS) &&
      /** @type {Requirement} */ (ch.at(-1)).hits === 1,
  ).length;

  // does this use start-reset-trigger structure?
  stats.start_reset_trigger =
    stats.unique_flags.has(ReqFlag.TRIGGER) &&
    stats.hit_targets > 0 &&
    (stats.unique_flags.has(ReqFlag.RESETIF) || stats.unique_flags.has(ReqFlag.RESETNEXTIF));

  return stats;
}

/**
 * @param {Leaderboard} lb
 * @returns {LeaderboardStats}
 */
export function generate_leaderboard_stats(lb) {
  /** @type {Partial<LeaderboardStats>} */
  const stats = {};

  stats.is_instant_submission = lb.components["SUB"].groups.every((g) =>
    g.every((req) => req.isAlwaysTrue()),
  );
  stats.conditional_value =
    lb.components["VAL"].groups.length > 1 &&
    lb.components["VAL"].groups
      .slice(1)
      .some(
        (g) =>
          g.some((req) => req.flag === ReqFlag.MEASUREDIF) &&
          g.some((req) => req.flag === ReqFlag.MEASURED || req.flag === ReqFlag.MEASUREDP),
      );

  for (const tag of Leaderboard.COMPONENT_TAGS) {
    stats[tag] = generate_logic_stats(lb.components[tag]);
  }

  // The loop above fills every component tag.
  return /** @type {LeaderboardStats} */ (stats);
}

/**
 * @param {Game} game
 * @returns {CodeNoteStats}
 */
export function generate_code_note_stats(game) {
  const { notes } = game;
  const stats = {};

  /** @type {Map<string, number>} */
  stats.size_counts = new Map();
  /** @type {Map<string | null | undefined, number>} */
  stats.author_counts = new Map();
  for (const note of notes) {
    stats.author_counts.set(note.author, 1 + (stats.author_counts.get(note.author) ?? 0));
    if (note.type != null || note.size !== 1) {
      const type = note.type ? note.type.name : "Unknown";
      stats.size_counts.set(type, 1 + (stats.size_counts.get(type) ?? 0));
    }
  }

  stats.notes_count = notes.length;
  /** @type {{ asset: Achievement | Leaderboard | string, addrs: number[] }[]} */
  const asset_addresses = [
    ...game.set.getAchievements().map((e) => ({ asset: e, addrs: e.logic.getAddresses() })),
    ...game.set.getLeaderboards().map((e) => ({
      asset: e,
      addrs: Object.values(e.components).flatMap((cmp) => cmp.getAddresses()),
    })),
  ];

  if (game.rp) {
    const display_cond_addrs = game.rp.display
      .map((display) => display.condition)
      .filter((cond) => cond !== null)
      .flatMap((cond) => cond.getAddresses());
    const lookup_addrs = game.rp.display
      .flatMap((display) => display.lookups)
      .flatMap((lookup) => lookup.calc.getAddresses());
    asset_addresses.push({
      asset: "Rich Presence",
      addrs: [...display_cond_addrs, ...lookup_addrs],
    });
  }

  notes.forEach((note) => {
    note.assetList = asset_addresses
      .filter((e) => e.addrs.some((x) => note.contains(x)))
      .map((e) => e.asset);
  });

  const used_notes = notes.filter((x) => x.assetList.length > 0);

  stats.notes_used = used_notes.length;
  stats.notes_unused = stats.notes_count - stats.notes_used;

  return stats;
}

/**
 * @param {RichPresence} rp
 * @returns {RichPresenceStats}
 */
export function generate_rich_presence_stats(rp) {
  const stats = {};

  stats.mem_length = rp.text.length;
  stats.custom_macros = new Map(
    Object.entries(rp.macros).filter(([k, v]) => rp.custom_macros.has(k)),
  );
  stats.lookups = rp.lookups;

  stats.display_groups = rp.display.length;
  stats.cond_display = rp.display.filter((x) => x.condition != null).length;
  stats.max_lookups = Math.max(...rp.display.map((x) => x.lookups.length));
  stats.min_lookups = Math.min(...rp.display.map((x) => x.lookups.length));

  stats.is_dynamic_rp = stats.max_lookups > 0 || stats.cond_display > 0;

  return stats;
}

/**
 * @param {Game} game
 * @returns {SetStats}
 */
export function generate_set_stats(game) {
  const { set } = game;
  const stats = {};
  stats.achievement_count = set.achievements.size;
  stats.leaderboard_count = set.leaderboards.size;

  const achievements = set.getAchievements();
  const leaderboards = set.getLeaderboards();

  /** @type {LogicStats[]} */
  const all_logic_stats = [];
  for (const ach of achievements) {
    all_logic_stats.push(ach.feedback.stats);
  }
  for (const lb of leaderboards) {
    all_logic_stats.push(...Leaderboard.COMPONENT_TAGS.map((x) => lb.feedback.stats[x]));
  }

  // counts of achievement types
  const achstate = (stats.achievement_state = new Map(
    Object.values(AssetState).map((x) => [x, 0]),
  ));
  for (const ach of achievements) {
    achstate.set(ach.state, /** @type {number} */ (achstate.get(ach.state)) + 1);
  }

  const achtype = (stats.achievement_type = new Map(
    ["", "progression", "win_condition", "missable"].map((x) => [
      x,
      /** @type {Achievement[]} */ ([]),
    ]),
  ));
  for (const ach of achievements) {
    /** @type {Achievement[]} */ (achtype.get(ach.achtype ?? "")).push(ach);
  }

  // points total and average
  stats.total_points = achievements.reduce((a, e) => a + e.points, 0);
  stats.avg_points = stats.achievement_count > 0 ? stats.total_points / stats.achievement_count : 0;

  // all components used across all achievements
  stats.all_flags = all_logic_stats.reduce(
    (a, e) => a.union(e.unique_flags),
    /** @type {Set<ReqFlag>} */ (new Set()),
  );
  stats.all_cmps = all_logic_stats.reduce(
    (a, e) => a.union(e.unique_cmps),
    /** @type {Set<string>} */ (new Set()),
  );
  stats.all_sizes = all_logic_stats.reduce(
    (a, e) => a.union(e.unique_sizes),
    /** @type {Set<MemSize>} */ (new Set()),
  );

  // number of achievements using bit operations, such as BitX and BitCount
  stats.using_bit_ops = achievements.filter(
    (ach) => new Set(ach.feedback.stats.unique_sizes_all).intersection(BitProficiency).size > 0,
  );

  // number of achievements using each feature
  stats.using_alt_groups = achievements.filter((ach) => ach.feedback.stats.alt_groups > 0);
  stats.using_delta = achievements.filter((ach) => ach.feedback.stats.deltas > 0);
  stats.using_prior = achievements.filter((ach) => ach.feedback.stats.priors > 0);
  stats.using_hitcounts = achievements.filter((ach) => ach.feedback.stats.hit_target_many > 0);
  stats.using_checkpoint_hits = achievements.filter(
    (ach) => ach.feedback.stats.checkpoint_hits > 0,
  );
  stats.using_pauselock = achievements.filter((ach) => ach.feedback.stats.pause_locks > 0);
  stats.using_pauselock_alt_reset = achievements.filter(
    (ach) => ach.feedback.stats.pauselock_alt_reset > 0,
  );
  stats.using_remember_recall = achievements.filter((ach) => ach.feedback.stats.remember_recall);

  // count of achievements using each flag type
  stats.using_flag = new Map(
    Object.values(ReqFlag).map((x) => [
      x,
      /** @type {Set<Achievement | Leaderboard>} */ (new Set()),
    ]),
  );
  for (const ach of achievements) {
    for (const flag of ach.feedback.stats.unique_flags) {
      /** @type {Set<Achievement | Leaderboard>} */ (stats.using_flag.get(flag)).add(ach);
    }
  }
  for (const lb of leaderboards) {
    for (const tag of Leaderboard.COMPONENT_TAGS) {
      for (const flag of lb.feedback.stats[tag].unique_flags) {
        /** @type {Set<Achievement | Leaderboard>} */ (stats.using_flag.get(flag)).add(lb);
      }
    }
  }

  // count leaderboard types
  const lbtype = (stats.leaderboard_type = /** @type {Map<string, Leaderboard[]>} */ (new Map()));
  for (const lb of leaderboards) {
    const t = lb.getType();
    let list = lbtype.get(t);
    if (!list) {
      lbtype.set(t, (list = []));
    }
    list.push(lb);
  }

  // number of leaderboards using each feature
  stats.lb_instant_submission = leaderboards.filter(
    (lb) => lb.feedback.stats.is_instant_submission,
  ).length;
  stats.lb_conditional_value = leaderboards.filter(
    (lb) => lb.feedback.stats.conditional_value,
  ).length;

  if (game.notes.length > 0) {
    /** @type {Map<number, string[]>} */
    const addrs = new Map();
    /**
     * @param {number} addr
     * @param {string} val
     */
    function _attach_source(addr, val) {
      let list = addrs.get(addr);
      if (!list) {
        addrs.set(addr, (list = []));
      }
      list.push(val);
    }

    for (const ach of achievements) {
      for (const addr of new Set(ach.logic.getAddresses())) {
        _attach_source(addr, `🏆 Achievement: ${ach.title}`);
      }
    }
    for (const lb of leaderboards) {
      for (const [tag, logic] of Object.entries(lb.components)) {
        for (const addr of new Set(logic.getAddresses())) {
          _attach_source(addr, `📊 Leaderboard (${tag}): ${lb.title}`);
        }
      }
    }

    let displayMode = false,
      clause = 0;
    if (game.rp && game.rp.text) {
      for (const line of game.rp.text.split(/\r\n|(?!\r\n)[\n-\r\u0085\u2028\u2029]/g)) {
        if (line.toLowerCase().startsWith("display:")) {
          displayMode = true;
          continue;
        }
        if (displayMode) {
          for (const m of line.matchAll(/^(\?(.+)\?)?(.+)$/g)) {
            clause++;
            if (m[1]) {
              for (const addr of Logic.fromString(m[2]).getAddresses()) {
                _attach_source(addr, `🎮 Rich Presence Display Condition #${clause}`);
              }
            }
            for (const m2 of m[3].matchAll(/@([ _a-z][ _a-z0-9]*)\((.+?)\)/gi)) {
              for (const addr of Logic.fromString(m2[2]).getAddresses()) {
                _attach_source(
                  addr,
                  `🎮 Rich Presence Display Lookup(${m2[1]}) in Clause #${clause}`,
                );
              }
            }
          }
        }
      }
    }

    stats.missing_notes = new Map(
      [...addrs.entries()].filter(([x, _]) => !game.notes.some((note) => note.contains(x))),
    );
  }

  return stats;
}
