require('dotenv').config();
import express, { type Request, type Response } from "express";
const cors = require('cors');
import { errorMiddleware } from "./src/middleware/errorMiddleware";

import userRoutes from "./src/routes/userRoutes";
import recipeRoutes from "./src/routes/recipeRoutes";
import profileRoutes from "./src/routes/profileRoutes";
import searchRoutes from "./src/routes/searchRoutes";
import favoriteRoutes from "./src/routes/favoriteRoutes";
import filterRoutes from "./src/routes/filterRoutes";
import reviewRoutes from "./src/routes/reviewRoutes";
import adminRoutes from "./src/routes/adminRoutes";
import collectionRoutes from "./src/routes/collectionRoutes";
import uploadRoutes from "./src/routes/uploadRoutes";
import socialRoutes from "./src/routes/socialRoutes";

const app = express();

const clientOrigins = (process.env.CLIENT_URL ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = new Set(
  [
    ...clientOrigins,
    "http://16.179.215.71",
    "https://16.179.215.71",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5173",
  ].filter(Boolean) as string[],
);

// app.use(express.json());
// app.use(
//   cors({
//     origin: (
//       origin: string | undefined,
//       callback: (err: Error | null, allow?: boolean) => void,
//     ) => {
//       if (!origin || allowedOrigins.has(origin)) {
//         callback(null, true);
//         return;
//       }
//       callback(new Error(`CORS blocked for origin: ${origin}`));
//     },
//     credentials: true,
//   }),
// );
app.use(express.json());
app.use(
  cors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
  });
});

app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "API is healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/recipes", searchRoutes);
app.use("/api/v1/recipes", recipeRoutes);
app.use("/api/v1/users", profileRoutes);
app.use("/api/v1/favorites", favoriteRoutes);
app.use("/api/v1/filter", filterRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/collections", collectionRoutes);
app.use("/api/v1/social", socialRoutes);
app.use("/api/upload", uploadRoutes);

// Universal 404 handler
app.all("/{*splat}", (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

app.use(errorMiddleware);

module.exports = app;
