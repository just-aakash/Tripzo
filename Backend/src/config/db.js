
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      throw new Error(
        "MONGO_URI is missing from the backend .env file."
      );
    }

    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("=================================");
    console.log("MongoDB connected successfully");
    console.log("Database:", mongoose.connection.name);
    console.log("Host:", mongoose.connection.host);
    console.log("=================================");

    return true;

  } catch (error) {
    console.error("=================================");
    console.error("MongoDB connection failed!");
    console.error(error.message);
    console.error("=================================");

    throw error;
  }
};

module.exports = connectDB;
