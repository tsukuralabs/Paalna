require('dotenv').config();
import express, { type Request, type Response } from "express";
const cors = require('cors');
import { errorMiddleware } from "./src/middleware/errorMiddleware";

import userRoutes from "./src/routes/authRoutes";
import recipeRoutes from "./src/routes/recipeRoutes";

const app = express();

app.use(express.json());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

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
app.use("/api/v1/recipes", recipeRoutes);

// Universal 404 handler
app.all("/{*splat}", (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

app.use(errorMiddleware);

module.exports = app;
