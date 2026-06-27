// Shared route handler factory — eliminates the repeated CORS + JSON
// parsing + validation boilerplate across all /api/v1/* endpoints.

import { NextResponse } from "next/server";
import type { ApiError } from "./types";
import { corsHeaders, jsonError, preflight, readJson } from "./http";

type CorsHeaders = Record<string, string>;

interface HandlerConfig<TBody, TResponse> {
  validate: (body: unknown) => ApiError | null;
  handle: (body: TBody, cors: CorsHeaders) => TResponse | Promise<TResponse>;
}

/**
 * Creates a Next.js route handler pair (OPTIONS + POST) from a validate
 * function and a handler function. The wrapper takes care of:
 *   - CORS preflight
 *   - JSON body parsing (with 400 on failure)
 *   - Input validation (with 400 on failure)
 *   - Passing the typed body to the handler
 *   - Wrapping the result in NextResponse.json with CORS headers
 */
export function createHandler<TBody, TResponse>(
  config: HandlerConfig<TBody, TResponse>,
) {
  const OPTIONS = (req: Request) => preflight(req);

  async function POST(req: Request) {
    const cors = corsHeaders(req.headers.get("origin"));
    const r = await readJson(req);
    if ("error" in r) return jsonError(r.error, 400, cors);

    const verr = config.validate(r.body);
    if (verr) return jsonError(verr, 400, cors);

    const result = await config.handle(r.body as TBody, cors);
    return NextResponse.json(result, { headers: cors });
  }

  return { OPTIONS, POST };
}
