import { Game } from "../game";

export let game = new Game();

/** @param {number} id */
export function reset_game(id) {
  game = new Game(id);
}
