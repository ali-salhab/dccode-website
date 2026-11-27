import { MongoMemoryServer } from "mongodb-memory-server";

let server: MongoMemoryServer | null = null;

/** Starts one real (in-memory) MongoDB for the whole test run. */
export async function setup() {
  server = await MongoMemoryServer.create();
  process.env.TEST_MONGODB_URI = `${server.getUri()}dccode-test`;
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
}

export async function teardown() {
  await server?.stop();
}
