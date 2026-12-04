import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDb } from "@/lib/server/mongo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDb();
    await mongoose.connection.db?.admin().ping();
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
