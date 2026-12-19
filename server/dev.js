import { serve } from "bun";
import index from "../index.html";
import { CONNECT_PATH, forwardConnectRequest } from "./connect.js";

const server = serve({
  development: { console: true, hmr: true },
  routes: {
    "/": index,
    [CONNECT_PATH]: forwardConnectRequest,
  },
});

console.log(`AutoCR is running at ${server.url}`);
