import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import {
  approveDonationRequestHandler,
  createDonationRequestHandler,
  deleteDonationRequestHandler,
  getAllDonationRequestsHandler,
  getDonationRequestByIdHandler,
  getMyDonationRequestsHandler,
  getOpenDonationRequestsHandler,
  rejectDonationRequestHandler,
  updateDonationRequestHandler,
  updateDonationRequestStatusHandler,
} from "./donation-requests.controller.js";

const router = Router();

router.post("/", requireAuth, createDonationRequestHandler);
router.get("/my", requireAuth, getMyDonationRequestsHandler);
router.get("/", requireAuth, getAllDonationRequestsHandler);
router.get("/open", getOpenDonationRequestsHandler);
router.get("/:id", requireAuth, getDonationRequestByIdHandler);
router.patch("/:id/status", requireAuth, updateDonationRequestStatusHandler);
router.patch("/:id", requireAuth, updateDonationRequestHandler);
router.delete("/:id", requireAuth, deleteDonationRequestHandler);
router.patch("/:id/approve", requireAuth, approveDonationRequestHandler);
router.patch("/:id/reject", requireAuth, rejectDonationRequestHandler);

export default router;
