const mongoose = require("mongoose");
const env = require("./env");

const connectDB = async () => {
  if (!env.MONGO_URI) {
    throw new Error(
      "Missing MongoDB connection string. Set MONGO_URI (or MONGODB_URI) in your .env file.",
    );
  }

  mongoose.set("strictQuery", true);

  if (env.NODE_ENV !== "production") {
    const dns = require("node:dns");
    dns.setServers(["1.1.1.1", "8.8.8.8"]);
  }

  const connection = await mongoose.connect(env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 20,
    minPoolSize: 2,
  });

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection lost.');
  });

  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
};

module.exports = { connectDB, disconnectDB };
