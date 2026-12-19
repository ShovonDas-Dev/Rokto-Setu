import cors from "cors";
import express from "express";
import usersRouter from "./modules/users/users.routes.js";
import { errorHandler } from "./shared/error-handler.js";

const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS
  ?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!allowedOrigins?.length) {
  throw new Error("CORS_ALLOWED_ORIGINS must contain at least one origin.");
}

const app = express();

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

app.use("/api/users", usersRouter);

app.use(errorHandler);

export default app;
