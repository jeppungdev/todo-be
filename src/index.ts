import { Hono } from "hono";
import { logger } from "hono/logger";
import authHandler from "./handlers/auth";
import todosHandler from "./handlers/todos";
import { handleErrorResponse } from "./utils/error-response";

const app = new Hono().basePath("/api").onError(handleErrorResponse);
app.use(logger());
app.get("/heartbeat", (c) => {
  return c.json({
    status: true,
  });
});

// routes
app.route("/", authHandler);
app.route("/todos", todosHandler);

export default {
  port: 9876,
  fetch: app.fetch,
};
