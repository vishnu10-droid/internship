import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import recordRoutes from "./routes/recordRoutes.js";

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header (curl, server-to-server) is always allowed.
      if (!origin) return callback(null, true);
      // Vercel production/preview origins, e.g. https://my-app.vercel.app
      const isVercelOrigin = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
      if (allowedOrigins.includes(origin) || isVercelOrigin) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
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
