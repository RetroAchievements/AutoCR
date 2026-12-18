import express from "express";

const username = process.env.RA_USERNAME;
const password = process.env.RA_PASSWORD;

if (!username || !password) {
  throw new Error("RA_USERNAME and RA_PASSWORD must be set. See middleware/.env.example.");
}

const app = express();
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  next();
});

async function doRequest(query) {
  const params = new URLSearchParams(query);
  const res = await fetch(`https://retroachievements.org/dorequest.php?${params.toString()}`, {
    headers: { "User-Agent": "authorblues-tools/1.0" },
  });
  const body = await res.json();
  return body;
}

async function login() {
  const data = await doRequest({ r: "login2", u: username, p: password });
  return data.Token;
}

app.get("/game/:id", async (req, res) => {
  try {
    const token = await login();
    const gameid = Number.parseInt(req.params.id, 10);
    console.log(`[request] game ${gameid}`);

    const data = await doRequest({ r: "achievementsets", u: username, t: token, g: gameid });
    res.send(data);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching achievements");
  }
});

app.get("/notes/:id", async (req, res) => {
  try {
    const token = await login();
    const gameid = Number.parseInt(req.params.id, 10);
    console.log(`[request] notes ${gameid}`);

    const data = await doRequest({ r: "codenotes2", t: token, g: gameid });
    res.send(data.CodeNotes);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching code notes");
  }
});

app.get("/pack/:id", async (req, res) => {
  try {
    const token = await login();
    const gameid = Number.parseInt(req.params.id, 10);
    console.log(`[request] pack ${gameid}`);

    const pack = {};
    // v === 2 means "include unpublished leaderboards"
    pack.game = await doRequest({ r: "achievementsets", u: username, t: token, g: gameid, v: 2 });
    pack.notes = (await doRequest({ r: "codenotes2", t: token, g: gameid })).CodeNotes;
    res.send(pack);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error fetching data pack");
  }
});

app.get("/", (req, res) => {
  res.send("Hello RetroAchievements!");
});

export default app;
