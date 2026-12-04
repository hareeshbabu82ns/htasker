import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "./auth";
import { connectDb, getMongoClient } from "./mongo";
import { verifyApiKey } from "./services/api-keys";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export type Scope = "read" | "write";

export interface Principal {
  userId: string;
  role: "admin" | "user";
  via: "session" | "apiKey";
  scopes: Scope[];
}

async function principalFromApiKey(req: NextRequest): Promise<Principal | null> {
  const header = req.headers.get("authorization");
  const bearer = header?.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : null;
  const token = bearer ?? req.headers.get("x-api-key");
  if (token === null || !token.startsWith("htk_")) return null;
  const key = await verifyApiKey(token);
  if (key === null) throw new HttpError(401, "Invalid or expired API key");
  const user = ObjectId.isValid(key.userId)
    ? await getMongoClient()
        .db()
        .collection("user")
        .findOne({ _id: new ObjectId(key.userId) }, { projection: { banned: 1 } })
    : null;
  if (user === null || user.banned === true) throw new HttpError(401, "API key owner is not active");
  return { userId: key.userId, role: "user", via: "apiKey", scopes: key.scopes };
}

export async function getPrincipal(req: NextRequest): Promise<Principal | null> {
  const apiKey = await principalFromApiKey(req);
  if (apiKey !== null) return apiKey;
  const session = await auth.api.getSession({ headers: req.headers });
  if (session === null) return null;
  const role = session.user.role === "admin" ? "admin" : "user";
  return { userId: session.user.id, role, via: "session", scopes: ["read", "write"] };
}

interface RouteOptions {
  /** Allow access with an API key (default true). */
  apiKey?: boolean;
  /** Require the admin role (implies session only). */
  admin?: boolean;
  /** Required scope; defaults to read for GET/HEAD, write otherwise. */
  scope?: Scope;
  /** Allow unauthenticated access. */
  public?: boolean;
}

type Params = Record<string, string | string[] | undefined>;
type Handler<P extends Params> = (args: {
  req: NextRequest;
  params: P;
  principal: Principal;
}) => Promise<Response | unknown>;

export function route<P extends Params = Params>(handler: Handler<P>, options: RouteOptions = {}) {
  return async (req: NextRequest, ctx: { params: Promise<P> }): Promise<Response> => {
    try {
      await connectDb();
      const params = await ctx.params;
      let principal = await getPrincipal(req);
      if (principal === null) {
        if (options.public !== true) throw new HttpError(401, "Authentication required");
        principal = { userId: "", role: "user", via: "session", scopes: [] };
      } else {
        if (principal.via === "apiKey" && (options.apiKey === false || options.admin === true)) {
          throw new HttpError(403, "This endpoint is not available with API keys");
        }
        if (options.admin === true && principal.role !== "admin") throw new HttpError(403, "Admin only");
        const scope = options.scope ?? (req.method === "GET" || req.method === "HEAD" ? "read" : "write");
        if (!principal.scopes.includes(scope)) throw new HttpError(403, `API key lacks '${scope}' scope`);
      }
      const result = await handler({ req, params, principal });
      if (result instanceof Response) return result;
      if (result === undefined) return new NextResponse(null, { status: 204 });
      return NextResponse.json(result);
    } catch (error: unknown) {
      return errorResponse(error);
    }
  };
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message, details: error.details }, { status: error.status });
  }
  if (error instanceof z.ZodError) {
    return NextResponse.json({ error: "Validation failed", details: z.flattenError(error) }, { status: 422 });
  }
  if (error instanceof SyntaxError) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
    return NextResponse.json({ error: "Duplicate value" }, { status: 409 });
  }
  console.error(error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export async function readJson<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.output<T>> {
  const body: unknown = await req.json();
  return schema.parse(body);
}

export function created(data: unknown): Response {
  return NextResponse.json(data, { status: 201 });
}

export function requireObjectId(id: string | string[] | undefined, label = "id"): ObjectId {
  if (typeof id !== "string" || !ObjectId.isValid(id)) throw new HttpError(404, `Unknown ${label}`);
  return new ObjectId(id);
}

export function searchParam(req: NextRequest, name: string): string | null {
  const value = req.nextUrl.searchParams.get(name);
  return value === null || value === "" ? null : value;
}

export function intParam(req: NextRequest, name: string, fallback: number, min: number, max: number): number {
  const raw = searchParam(req, name);
  const parsed = raw === null ? fallback : Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function timezoneParam(req: NextRequest): string {
  const tz = searchParam(req, "tz") ?? req.headers.get("x-timezone") ?? "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}
