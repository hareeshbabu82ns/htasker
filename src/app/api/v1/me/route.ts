import { route } from "@/lib/server/http";

export const GET = route(async ({ principal }) => ({ userId: principal.userId, role: principal.role, via: principal.via, scopes: principal.scopes }));
