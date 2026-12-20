import "dotenv/config";
import mongoose from "mongoose";

export async function connectDB(uriOverride) {
  const mongoUri =
    uriOverride || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/rewear";

  try {
    mongoose.set("strictQuery", true);
    if (mongoose.connection.readyState === 1) {
      return mongoose.connection;
    }
    const conn = await mongoose.connect(mongoUri, {
      autoIndex: true
    });
    if (process.env.NODE_ENV !== "test") {
      console.log(
        `[Database] MongoDB connected successfully: ${conn.connection.host}/${conn.connection.name}`
      );
    }
    return conn;
  } catch (error) {
    console.error(`[Database Error] Could not connect to MongoDB:`, error.message);
    throw error;
  }
}

export default connectDB;
