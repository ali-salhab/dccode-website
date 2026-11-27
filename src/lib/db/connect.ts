import "server-only";
import mongoose from "mongoose";
import { env } from "@/lib/env";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalForMongoose = globalThis as unknown as { __dccodeMongoose?: Cache };
const cache: Cache = globalForMongoose.__dccodeMongoose ?? { conn: null, promise: null };
globalForMongoose.__dccodeMongoose = cache;

mongoose.set("strictQuery", true);

/** Returns a shared, lazily-created Mongoose connection (reused across requests and HMR). */
export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    cache.conn = mongoose;
    return mongoose;
  }
  if (!cache.promise && mongoose.connection.readyState === 2) {
    cache.promise = mongoose.connection.asPromise().then(() => mongoose);
  }
  if (!cache.promise) {
    const uri = env().MONGODB_URI;
    cache.promise = mongoose
      .connect(uri, {
        maxPoolSize: 10,
        minPoolSize: 1,
        serverSelectionTimeoutMS: 8000,
        socketTimeoutMS: 30000,
        autoIndex: true,
      })
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}
