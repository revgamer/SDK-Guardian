import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';

/** Start an in-memory MongoDB for one test file and clean it between tests. */
export function useMemoryDatabase(): void {
  let server: MongoMemoryServer | undefined;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri('sdk-guardian-test'));
    await mongoose.connection.syncIndexes();
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db?.collections();
    for (const collection of collections ?? []) await collection.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await server?.stop();
  });
}
