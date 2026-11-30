import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export async function connectDB() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return true;
  }
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
    return true;
  } catch (err) {
    isConnected = false;
    console.error(`[DB] MongoDB connection error: ${err.message}`);
    throw err;
  }
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}
