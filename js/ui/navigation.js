import { game } from "./state";

export function clearSelected() {
  for (const e of document.querySelectorAll("#list-body .selected")) {
    e.classList.remove("selected");
  }
}

export function scrollTo(elem) {
  elem.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

export function jump_to_asset(asset) {
  document.getElementById(asset?.toRefString?.())?.click();
}

export function route_change() {
  const parts = location.hash.toLowerCase().split("/");
  switch (
    parts[3] ??
    "" // choose a route
  ) {
    case "ach":
    case "achievement":
      jump_to_asset(game.set.achievements.get(+parts[4]));
      break;
    case "lb":
    case "leaderboard":
      jump_to_asset(game.set.leaderboards.get(+parts[4]));
      break;
    case "notes":
    case "codenotes":
    case "code-notes":
    case "memory":
      document.getElementById("asset-code-notes")?.click();
      break;
    case "richp":
    case "richpresence":
    case "rich-presence":
    case "rp":
      document.getElementById("asset-rich-presence")?.click();
      break;
    case "review":
      document.getElementById("asset-code-review")?.click();
      break;
    default:
      /** @type {HTMLElement} */ (document.querySelector("#list-body .asset-row"))?.click();
  }
}
