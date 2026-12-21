import cors from "cors";
import express from "express";
import donationResponsesRouter from "./modules/donation-responses/donation-responses.routes.js";
import donationRequestsRouter from "./modules/donation-requests/donation-requests.routes.js";
import fundingRouter from "./modules/funding/funding.routes.js";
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
app.use(express.urlencoded({ extended: false }));

app.get("/api/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

app.use("/api/users", usersRouter);
app.use("/api/donation-requests", donationRequestsRouter);
app.use("/api/donation-responses", donationResponsesRouter);
app.use("/api/funding", fundingRouter);

app.use(errorHandler);

export default app;
