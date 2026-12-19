import { createRoot } from "react-dom/client";
import { ConnectError, clearSavedLogin, fetchServerPack, getSavedLogin, logIn } from "./connect";
import { assess_game } from "./feedback";
import { initAutoCRSidebarLayout } from "./ui/layout";
import { clearSelected, route_change } from "./ui/navigation";
import { SidebarTabs } from "./ui/sidebar";
import { game, reset_game } from "./ui/state";

const sidebar = createRoot(/** @type {HTMLElement} */ (document.getElementById("list-body")));
const filePicker = /** @type {HTMLInputElement} */ (document.getElementById("file-picker"));
const gameIdInput = /** @type {HTMLInputElement} */ (document.getElementById("game-id"));
const loadingOverlay = /** @type {HTMLElement} */ (document.getElementById("loading-overlay"));
const loginForm = /** @type {HTMLFormElement} */ (document.getElementById("ra-login"));
const loginError = /** @type {HTMLElement} */ (document.getElementById("ra-login-error"));
const account = /** @type {HTMLElement} */ (document.getElementById("ra-account"));
const accountUser = /** @type {HTMLElement} */ (document.getElementById("ra-account-user"));

function render_login() {
  const login = getSavedLogin();
  loginForm.hidden = login !== null;
  account.hidden = login === null;
  accountUser.textContent = login?.user ?? "";
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fields = new FormData(loginForm);
  loginError.textContent = "";
  try {
    await logIn(String(fields.get("username")), String(fields.get("password")));
  } catch (error) {
    loginError.textContent = error instanceof Error ? error.message : String(error);
    return;
  }
  loginForm.reset();
  render_login();
  main();
});

/** @type {HTMLElement} */ (document.getElementById("ra-sign-out")).addEventListener(
  "click",
  () => {
    clearSavedLogin();
    render_login();
  },
);

/** @param {number} id */
function reset_loaded(id) {
  reset_game(id);
  clearSelected();
}

/** @type {HTMLElement} */ (document.getElementById("unload-set")).addEventListener("click", () => {
  history.pushState(null, "", location.pathname + location.search);
  location.reload();
});

const submit_gameid = () => {
  location.hash = "#!/game/" + gameIdInput.value;
};
/** @type {HTMLElement} */ (document.getElementById("load-game-id")).addEventListener(
  "click",
  submit_gameid,
);
gameIdInput.addEventListener("keyup", ({ key }) => {
  if (key === "Enter") {
    submit_gameid();
  }
});

filePicker.addEventListener("change", () => {
  // A file input always has a FileList.
  load_files(/** @type {FileList} */ (filePicker.files));
});

/** @param {Event} event */
function __noop(event) {
  event.stopPropagation();
  event.preventDefault();
}

document.ondragover = __noop;
document.ondragenter = __noop;

document.ondrop = function (event) {
  event.preventDefault();
  load_files(/** @type {DataTransfer} */ (event.dataTransfer).files);
};

document.onkeydown = function (event) {
  const crow = document.querySelector(".asset-row.selected");
  if (!crow) {
    return;
  }
  let handled = true;
  switch (event.key) {
    case "Up":
    case "ArrowUp":
      for (let n = crow.previousElementSibling; n; n = n.previousElementSibling) {
        if (n.classList.contains("asset-row")) {
          /** @type {HTMLElement} */ (n).click();
          break;
        }
      }
      break;
    case "Down":
    case "ArrowDown":
      for (let n = crow.nextElementSibling; n; n = n.nextElementSibling) {
        if (n.classList.contains("asset-row")) {
          /** @type {HTMLElement} */ (n).click();
          break;
        }
      }
      break;
    default:
      handled = false;
  }

  if (handled) {
    event.preventDefault();
    event.stopPropagation();
  }
};

/** @param {FileList} fileList */
function load_files(fileList) {
  for (const file of fileList) {
    const idregex = file.name.match(/^(\d+)/);
    // A file name without a leading game ID throws here.
    const thisid = +(/** @type {RegExpMatchArray} */ (idregex)[1]);
    if (thisid !== game.id) {
      reset_loaded(thisid);
    }

    const reader = new FileReader();
    if (file.name.endsWith("-Notes.json")) {
      reader.onload = function () {
        game.addCodeNotes(JSON.parse(/** @type {string} */ (reader.result)));
        update();
      };
    } else if (file.name.endsWith(".json")) {
      reader.onload = function () {
        game.addAchievementSet(JSON.parse(/** @type {string} */ (reader.result)));
        update();
      };
    } else if (file.name.endsWith("-Rich.txt")) {
      reader.onload = function () {
        game.addRichPresence(/** @type {string} */ (reader.result));
        update();
      };
    } else if (file.name.endsWith("-User.txt")) {
      reader.onload = function () {
        game.addUserFile(/** @type {string} */ (reader.result));
        update();
      };
    }
    reader.readAsText(file);
  }
}

function update() {
  // reassess everything, because newly loaded code notes can change any asset's feedback
  assess_game(game);

  // re-render the sidebar with any newly-loaded assets
  sidebar.render(<SidebarTabs />);

  // change document title to match loaded game
  document.title = "[AutoCR] " + (game.set.title ?? "");
}

/** @param {HashChangeEvent} [event] */
function main(event) {
  if (location.hash.startsWith("#!/")) {
    const parts = location.hash.toLowerCase().split("/");
    switch (parts[1]) {
      case "game": {
        if (Number(parts[2]) === game.id) {
          return route_change();
        }

        const login = getSavedLogin();
        if (!login) {
          loginError.textContent = `Sign in to load game ${parts[2]}.`;
          return;
        }

        // Keep the previous ID until the pack arrives and sets the new one.
        reset_loaded(game.id);
        loadingOverlay.classList.add("shown");
        fetchServerPack(login, Number(parts[2]))
          .then((data) => {
            game.addServerPack(data);
            update();
          })
          .catch((error) => {
            if (error instanceof ConnectError && error.status === 401) {
              // The token was replaced or revoked. Reloading shows the sign-in form again.
              clearSavedLogin();
              location.reload();
              return;
            }
            loginError.textContent = error instanceof Error ? error.message : String(error);
            console.error("Error fetching data:", error);
          })
          .finally(() => {
            loadingOverlay.classList.remove("shown");
          });
        return;
      }
    }
  }
}

render_login();
main();
window.onhashchange = main;
initAutoCRSidebarLayout();
