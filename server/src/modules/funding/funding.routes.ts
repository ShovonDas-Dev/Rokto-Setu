import { Router } from "express";
import { requireAuth } from "../../middleware/require-auth.js";
import {
  getFundingHistoryHandler,
  getFundingSummaryHandler,
  handleFundingCancel,
  handleFundingFail,
  handleFundingMockCancel,
  handleFundingMockFail,
  handleFundingMockSuccess,
  handleFundingSuccess,
  initiateFundingHandler,
} from "./funding.controller.js";

const router = Router();

router.post("/initiate", requireAuth, initiateFundingHandler);

// Provider callbacks are public, but success is accepted only after adapter
// verification with SSLCommerz. Fail/cancel never create contribution records.
router
  .route("/success")
  .get(handleFundingSuccess)
  .post(handleFundingSuccess);
router.route("/fail").get(handleFundingFail).post(handleFundingFail);
router.route("/cancel").get(handleFundingCancel).post(handleFundingCancel);

// Development-only simulation routes. Handlers refuse to run in production and
// never call createVerifiedContribution.
router
  .route("/mock/success")
  .get(handleFundingMockSuccess)
  .post(handleFundingMockSuccess);
router.route("/mock/fail").get(handleFundingMockFail).post(handleFundingMockFail);
router
  .route("/mock/cancel")
  .get(handleFundingMockCancel)
  .post(handleFundingMockCancel);

router.get("/history", requireAuth, getFundingHistoryHandler);
router.get("/summary", requireAuth, getFundingSummaryHandler);

export default router;
