export const CONNECT_PATH = "/dorequest.php";

const CONNECT_URL = "https://retroachievements.org/dorequest.php";
const USER_AGENT = "AutoCR/1.0";

/** @type {Record<string, string[]>} */
const ALLOWED_PARAMS = {
  login2: ["u", "p"],
  achievementsets: ["u", "t", "g", "v"],
  codenotes2: ["g"],
};

/**
 * @param {Request} request
 * @returns {Promise<Response>}
 */
export async function forwardConnectRequest(request) {
  // POST keeps passwords and tokens out of URLs and CF's telemetry.
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
  }

  const incoming = new URLSearchParams(await request.text());
  const type = incoming.get("r") ?? "";
  if (!Object.hasOwn(ALLOWED_PARAMS, type)) {
    return new Response("Forbidden", { status: 403 });
  }

  const body = new URLSearchParams({ r: type });
  for (const key of ALLOWED_PARAMS[type]) {
    const value = incoming.get(key);
    if (value !== null) {
      body.set(key, value);
    }
  }

  const response = await fetch(CONNECT_URL, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT },
    body,
  });

  return new Response(response.body, {
    status: response.status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": response.headers.get("Content-Type") ?? "application/json",
    },
  });
}
