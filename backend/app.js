import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import recordRoutes from "./routes/recordRoutes.js";

const app = express();

app.use(
  cors({
    origin: (process.env.CLIENT_URL || "http://localhost:5173")
      .split(",")
      .map((origin) => origin.trim()),
  })
);

app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Physiotherapy Backend API is running",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: mongoose.connection.readyState === 1 ? "ready" : "disconnected",
    database: mongoose.connection.readyState === 1,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/records", recordRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const isInvalidInput = ["ValidationError", "CastError", "StrictModeError"].includes(error.name);
  const isDatabaseUnavailable = ["MongooseServerSelectionError", "MongoNetworkError", "MongoServerError"].includes(error.name);
  const status = error.status || (isInvalidInput ? 400 : isDatabaseUnavailable ? 503 : 500);
  const message = status >= 500
    ? status === 503
      ? "The database is temporarily unavailable. Please try again shortly."
      : "An unexpected server error occurred"
    : error.message;

  if (status >= 500) console.error("Request failed:", error);
  res.status(status).json({ success: false, message });
});

export default app;
