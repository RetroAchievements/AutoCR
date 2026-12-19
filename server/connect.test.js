import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { forwardConnectRequest } from "./connect.js";

/** @param {string} body */
function postRequest(body) {
  return new Request("http://localhost/dorequest.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
}

describe("forwardConnectRequest", () => {
  afterEach(() => {
    mock.restore();
  });

  it("given an allowed request type, forwards the form body as AutoCR", async () => {
    const fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(
      new Response('{"Success":false,"Code":"invalid_credentials"}', {
        status: 401,
        headers: { "Content-Type": "application/json", "Set-Cookie": "session=abc" },
      }),
    );

    const response = await forwardConnectRequest(
      postRequest("r=achievementsets&u=Scott&t=abc&g=7"),
    );

    const [url, init] = /** @type {[string, RequestInit]} */ (fetchSpy.mock.calls[0]);
    expect(url).toBe("https://retroachievements.org/dorequest.php");
    expect(new Headers(init.headers).get("User-Agent")).toBe("AutoCR/1.0");
    expect(String(init.body)).toBe("r=achievementsets&u=Scott&t=abc&g=7");
    expect(response.status).toBe(401);
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(await response.json()).toEqual({ Success: false, Code: "invalid_credentials" });
  });

  it("403s on unknown request types", async () => {
    const fetchSpy = spyOn(globalThis, "fetch");

    const response = await forwardConnectRequest(
      postRequest("r=awardachievement&u=Scott&t=abc&a=9"),
    );

    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
