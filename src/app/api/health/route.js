import { NextResponse } from "next/server";
import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import { getStorageMode } from "@/lib/clinicalStore";
import { getActiveAiMode } from "@/lib/aiAnalyzer";
import mongoose from "mongoose";

export async function GET() {
  const storageMode = getStorageMode();
  const aiMode = getActiveAiMode();

  if (!isMongoConfigured()) {
    return NextResponse.json({
      ok: true,
      service: "clinical-report-analyzer",
      step: 4,
      storageMode,
      aiMode,
      database: {
        configured: false,
        connected: false,
        hint: "Running in Local Demo Sandbox (.local-demo-db.json). Add MONGODB_URI in .env.local anytime to switch to MongoDB Atlas.",
      },
      timestamp: new Date().toISOString(),
    });
  }

  try {
    await connectDB();
    return NextResponse.json({
      ok: true,
      service: "clinical-report-analyzer",
      step: 4,
      storageMode,
      aiMode,
      database: {
        configured: true,
        connected: mongoose.connection.readyState === 1,
        dbName: mongoose.connection.name,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        service: "clinical-report-analyzer",
        step: 4,
        storageMode,
        aiMode,
        database: {
          configured: true,
          connected: false,
          error: error.message,
        },
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
