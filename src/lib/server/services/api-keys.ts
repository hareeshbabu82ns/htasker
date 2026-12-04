import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { ApiKey, type ApiKeyDoc } from "@/models";
import type { ApiKeyDTO } from "@/lib/types";
import { connectDb } from "../mongo";

const hashKey = (token: string) => createHash("sha256").update(token).digest("hex");

export function toApiKeyDTO(doc: ApiKeyDoc): ApiKeyDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    prefix: doc.prefix,
    scopes: doc.scopes.filter((s): s is "read" | "write" => s === "read" || s === "write"),
    lastUsedAt: doc.lastUsedAt?.toISOString() ?? null,
    expiresAt: doc.expiresAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function createApiKey(
  userId: string,
  input: { name: string; scopes: ("read" | "write")[]; expiresInDays: number | null },
): Promise<{ key: ApiKeyDTO; token: string }> {
  const token = `htk_${randomBytes(30).toString("base64url")}`;
  const expiresAt = input.expiresInDays === null ? null : new Date(Date.now() + input.expiresInDays * 86_400_000);
  const doc = await ApiKey.create({
    userId,
    name: input.name,
    prefix: token.slice(0, 12),
    hash: hashKey(token),
    scopes: input.scopes,
    expiresAt,
  });
  return { key: toApiKeyDTO(doc.toObject()), token };
}

export async function verifyApiKey(token: string): Promise<{ userId: string; scopes: ("read" | "write")[] } | null> {
  await connectDb();
  const doc = await ApiKey.findOneAndUpdate(
    { hash: hashKey(token), $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
    { $set: { lastUsedAt: new Date() } },
    { new: true },
  ).lean<ApiKeyDoc>();
  if (doc === null) return null;
  return { userId: doc.userId, scopes: toApiKeyDTO(doc).scopes };
}
