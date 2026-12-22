import mongoose from "mongoose";
import { env } from "./env.js";

let connection: Promise<unknown> | undefined;

export function connectDatabase() {
  connection ??= mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
    .then(() => console.log("MongoDB connected"))
    .catch((error) => { connection = undefined; throw error; });
  return connection;
}
