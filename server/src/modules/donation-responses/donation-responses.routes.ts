import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import {
  cancelDonationResponseHandler,
  completeDonationResponseHandler,
  confirmDonationResponseHandler,
  createDonationResponseHandler,
  getDonationResponseByIdHandler,
  getDonationResponsesForRequestHandler,
  getMyDonationResponsesHandler,
} from "./donation-responses.controller.js";

const router = Router();

router.post("/", requireAuth, createDonationResponseHandler);
router.get("/my", requireAuth, getMyDonationResponsesHandler);
router.get(
  "/request/:requestId",
  requireAuth,
  getDonationResponsesForRequestHandler,
);
router.get("/:id", requireAuth, getDonationResponseByIdHandler);
router.patch("/:id/confirm", requireAuth, confirmDonationResponseHandler);
router.patch("/:id/complete", requireAuth, completeDonationResponseHandler);
router.patch("/:id/cancel", requireAuth, cancelDonationResponseHandler);

export default router;
