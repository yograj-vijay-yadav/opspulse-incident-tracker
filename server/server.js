import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import incidentRoutes from "./routes/incidentRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/opspulse";

// Fail fast when the database is unavailable instead of buffering queries.
mongoose.set("bufferCommands", false);

app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "OpsPulse API",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use("/api/incidents", incidentRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = () => {
  app.listen(PORT, () => {
    console.log(`OpsPulse API running on http://localhost:${PORT}`);
  });

  mongoose
    .connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    .then(() => console.log("MongoDB connected"))
    .catch((error) => {
      console.error("MongoDB connection failed:", error.message);
      console.error("The API stays online. The health endpoint reports database: disconnected.");
    });
};

startServer();
