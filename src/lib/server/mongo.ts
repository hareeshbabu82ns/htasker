import "server-only";
import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import { env } from "./env";

type Cache = { client?: MongoClient; mongoose?: Promise<typeof mongoose> };
const globalCache = globalThis as unknown as { __htracker?: Cache };
const cache: Cache = (globalCache.__htracker ??= {});

/** Native client used by Better Auth. Connects lazily on first operation. */
export function getMongoClient(): MongoClient {
  cache.client ??= new MongoClient(env.mongoUri);
  return cache.client;
}

/** Mongoose connection used by the app's own models. */
export function connectDb(): Promise<typeof mongoose> {
  cache.mongoose ??= mongoose.connect(env.mongoUri).catch((error: unknown) => {
    cache.mongoose = undefined;
    throw error;
  });
  return cache.mongoose;
}
