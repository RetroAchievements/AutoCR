import { AchievementSet, CodeNote, CodeNoteSet, RichPresence } from "./achievements";
/** @import { AchievementSetJSON, CodeNoteJSON } from "./achievements" */

/** @typedef {{ game: AchievementSetJSON & { GameId: number }, notes: CodeNoteJSON[] }} ServerPackJSON */

// Everything loaded for one game.
export class Game {
  id;
  set = new AchievementSet();
  notes = new CodeNoteSet();
  /** @type {RichPresence | null} */
  rp = null;

  constructor(id = -1) {
    this.id = id;
  }

  // Load the achievement sets and code notes that fetchServerPack() gets from RetroAchievements.
  /** @param {ServerPackJSON} pack */
  addServerPack(pack) {
    this.id = pack.game.GameId;
    this.addAchievementSet(pack.game);
    this.addCodeNotes(pack.notes);
  }

  /** @param {AchievementSetJSON} json */
  addAchievementSet(json) {
    this.set.addJSON(json);
    // A loaded rich presence file, or an earlier set's script, takes priority over this set's script.
    if (json.RichPresencePatch) {
      this.rp ??= RichPresence.fromText(json.RichPresencePatch);
    }
  }

  /** @param {CodeNoteJSON[]} json */
  addCodeNotes(json) {
    for (const obj of json) {
      if (obj.Note) {
        this.notes.add(new CodeNote(obj.Address, obj.Note, obj.User));
      }
    }
  }

  /** @param {string} text */
  addRichPresence(text) {
    this.rp = RichPresence.fromText(text);
  }

  /** @param {string} text */
  addUserFile(text) {
    this.set.addLocal(text, this.notes);
  }
}
