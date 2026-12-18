import mongoose from "mongoose";

/**
 * Cached MongoDB connection across Next.js hot reloads.
 * Without global caching, every API request in dev mode could open a new
 * connection and quickly exhaust MongoDB Atlas free-tier connection limits.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export function isMongoConfigured() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return false;
  if (uri.includes("<user>") || uri.includes("<password>") || uri.includes("<db_password>")) {
    return false;
  }
  return true;
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Copy .env.example to .env.local and add your MongoDB Atlas connection string."
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
        minPoolSize: 1,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
