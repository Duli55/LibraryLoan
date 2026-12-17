import dns from "node:dns";
import mongoose from "mongoose";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

export async function connectDB(uri: string | undefined): Promise<void> {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to backend/.env");
  }
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}
