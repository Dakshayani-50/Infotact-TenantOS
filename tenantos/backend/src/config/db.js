import mongoose from 'mongoose';
import { config } from './env.js';

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log(`MongoDB connected (database: "${mongoose.connection.name}")`);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
