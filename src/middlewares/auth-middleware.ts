import { env } from "hono/adapter";
import { createMiddleware } from "hono/factory";
import { jwt } from "hono/jwt";

const authMiddleware = createMiddleware((c, next) => {
  return jwt({
    alg: "HS256",
    cookie: {
      key: "access_token",
      secret: env(c).COOKIE_SECRET,
    },
    secret: env(c).JWT_SECRET as string,
  })(c, next);
});

export default authMiddleware;
