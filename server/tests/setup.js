const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

async function connectTestDB() {
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-jest';
  process.env.JWT_EXPIRES_IN = '1h';

  const options = {};

  // Reuse a locally cached mongod binary if present (avoids large downloads on slow networks)
  const cachedWinBinary = path.join(
    os.homedir(),
    '.cache',
    'mongodb-binaries',
    'mongod-x64-win32-5.0.19.exe'
  );
  if (!process.env.MONGOMS_SYSTEM_BINARY && fs.existsSync(cachedWinBinary)) {
    options.binary = { systemBinary: cachedWinBinary };
  }

  mongoServer = await MongoMemoryServer.create(options);
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function closeTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
}

module.exports = { connectTestDB, clearTestDB, closeTestDB };
