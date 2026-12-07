import { Hook } from "@hono/zod-validator";
import { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { BlankEnv, HTTPResponseError } from "hono/types";

// Postgres error codes you'll commonly hit
const PG_ERRORS: Record<string, { status: 400 | 404 | 409; message: string }> =
  {
    "23505": { status: 409, message: "already exists" }, // unique_violation
    "23503": { status: 400, message: "related resource not found" }, // foreign_key_violation
    "23502": { status: 400, message: "missing required field" }, // not_null_violation
    "22001": { status: 400, message: "value too long" }, // string_data_right_truncation
    "22P02": { status: 400, message: "invalid input format" }, // invalid_text_representation (e.g. bad uuid)
  };

const getPgCode = (err: unknown): string | undefined => {
  // Drizzle wraps the driver error; the Postgres error is in `.cause`
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.cause?.code ?? e?.code;
};

const handleErrorResponse = (
  err: Error | HTTPResponseError,
  c: Context<BlankEnv, any, {}>,
) => {
  console.error(err);

  if (err instanceof HTTPException) {
    if (err.status === 401 && err.res) {
      return c.json({ message: "unauthorized" }, { status: err.status });
    }
    return c.json({ message: err.message }, { status: err.status });
  }

  const pgCode = getPgCode(err);
  if (pgCode && PG_ERRORS[pgCode]) {
    const { status, message } = PG_ERRORS[pgCode];
    return c.json({ message }, { status });
  }

  return c.json({ message: "Internal Server Error" }, { status: 500 });
};

const handleErrorValidator: Hook<any, any, any> = (result, c) => {
  if (!result.success) {
    return c.json(
      {
        message: "bad request",
        errors: result.error.issues.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        })),
      },
      { status: 400 },
    );
  }
};

export { handleErrorResponse, handleErrorValidator };
