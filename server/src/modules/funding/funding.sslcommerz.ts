import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const FUNDING_CURRENCY = "BDT";

const SANDBOX_BASE_URL = "https://sandbox.sslcommerz.com";
const LIVE_BASE_URL = "https://securepay.sslcommerz.com";
const SIGNATURE_LENGTH = 12;

// Development-only signing key. Mock tokens are never accepted by real
// verification and mock mode cannot be enabled in production.
const MOCK_SIGNING_KEY = "rokto-setu-local-mock-only";

export type PaymentMode = "mock" | "sandbox" | "live";
export type TokenMode = "mock" | "real";

export type SslcommerzConfig = {
  storeId: string;
  storePassword: string;
  isLive: boolean;
  baseUrl: string;
  currency: typeof FUNDING_CURRENCY;
  callbackBaseUrl: string;
  clientUrl: string;
  mode: Exclude<PaymentMode, "mock">;
};

export type SslcommerzCheckoutInput = {
  amount: number;
  contributorUserId: string;
  contributorName: string;
  contributorEmail: string;
};

export type SslcommerzCheckoutResult = {
  providerTransactionId: string;
  redirectUrl: string;
  mode: PaymentMode;
};

export type SslcommerzVerificationInput = {
  valId: string;
  tranId: string;
};

/**
 * Only the server-side adapter may produce this type. A `mock` result can
 * never be inserted as a contribution record because the service rejects it.
 */
export type SslcommerzVerificationResult = {
  verified: boolean;
  mode: PaymentMode;
  contributorUserId: string | null;
  contributorEmail: string | null;
  providerTransactionId: string;
  amount: number;
  currency: typeof FUNDING_CURRENCY;
};

export type SslcommerzGateway = {
  createCheckout: (
    input: SslcommerzCheckoutInput,
  ) => Promise<SslcommerzCheckoutResult>;
  verifyPayment: (
    input: SslcommerzVerificationInput,
  ) => Promise<SslcommerzVerificationResult>;
};

type TransactionToken = {
  contributorUserId: string;
  amount: number;
  mode: TokenMode;
};

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function isTrue(value: string): boolean {
  return value.toLowerCase() === "true";
}

function isAcceptedVerificationStatus(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const status = value.trim().toUpperCase();
  return status === "VALID" || status === "VALIDATED";
}

function redactKnownSecrets(value: string): string {
  return ["SSLCZ_STORE_ID", "SSLCZ_STORE_PASSWORD", "BETTER_AUTH_SECRET", "MONGODB_URI"]
    .map(env)
    .filter((secret) => secret.length > 0)
    .reduce((text, secret) => text.split(secret).join("[redacted]"), value);
}

function safeLogValue(
  value: unknown,
  maxLength = 160,
): string | number | boolean | undefined {
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value !== "string") return undefined;

  const compact = redactKnownSecrets(value.replace(/\s+/g, " ").trim());
  if (!compact) return undefined;
  return compact.length > maxLength ? `${compact.slice(0, maxLength)}...` : compact;
}

/** Logs only safe scalar fields from gateway responses, never full payloads. */
function logGatewayDiagnostic(
  step: string,
  payload: Record<string, unknown> = {},
  extra: Record<string, unknown> = {},
) {
  const details: Record<string, string | number | boolean> = {};

  for (const key of [
    "status",
    "APIConnect",
    "no_of_trans_found",
    "reason",
    "error",
    "failedreason",
  ]) {
    const value = safeLogValue(payload[key]);
    if (value !== undefined) details[key] = value;
  }

  for (const [key, rawValue] of Object.entries(extra)) {
    const value = safeLogValue(rawValue);
    if (value !== undefined) details[key] = value;
  }

  console.warn(`[funding] SSLCommerz ${step}`, details);
}

/** Mock mode is hard-disabled in production. */
export function isMockModeEnabled(): boolean {
  const nodeEnv = env("NODE_ENV").toLowerCase();
  return (
    (nodeEnv === "development" || nodeEnv === "test") &&
    isTrue(env("SSLCZ_MOCK_MODE"))
  );
}

export function getPaymentMode(): PaymentMode {
  if (isMockModeEnabled()) return "mock";
  return isTrue(env("SSLCZ_IS_LIVE")) ? "live" : "sandbox";
}

/** Returns variable names only; never returns credential values. */
export function getMissingSslcommerzCredentialNames(): string[] {
  const missing: string[] = [];
  if (!env("SSLCZ_STORE_ID")) missing.push("SSLCZ_STORE_ID");
  if (!env("SSLCZ_STORE_PASSWORD")) missing.push("SSLCZ_STORE_PASSWORD");
  return missing;
}

/** Real checkout also needs a publicly reachable callback origin. */
export function getMissingSslcommerzRealConfigNames(): string[] {
  return [
    ...getMissingSslcommerzCredentialNames(),
    ...(env("SSLCZ_CALLBACK_BASE_URL") ? [] : ["SSLCZ_CALLBACK_BASE_URL"]),
  ];
}

export function getClientUrl(): string {
  const configured = env("SSLCZ_CLIENT_URL") || "http://localhost:3000";
  const url = new URL(configured);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("SSLCZ_CLIENT_URL must use HTTP or HTTPS.");
  }
  return url.toString().replace(/\/+$/, "");
}

/**
 * Server-side configuration for real provider calls. Credentials are read only
 * here and are never returned by an API or written to logs.
 */
export function getSslcommerzConfig(): SslcommerzConfig {
  const missing = getMissingSslcommerzRealConfigNames();
  if (missing.length > 0) {
    throw new Error(`SSLCommerz configuration is incomplete: ${missing.join(", ")}`);
  }

  const isLive = isTrue(env("SSLCZ_IS_LIVE"));
  return {
    storeId: env("SSLCZ_STORE_ID"),
    storePassword: env("SSLCZ_STORE_PASSWORD"),
    isLive,
    baseUrl: isLive ? LIVE_BASE_URL : SANDBOX_BASE_URL,
    currency: FUNDING_CURRENCY,
    callbackBaseUrl: env("SSLCZ_CALLBACK_BASE_URL"),
    clientUrl: getClientUrl(),
    mode: isLive ? "live" : "sandbox",
  };
}

function callbackUrl(config: SslcommerzConfig, path: string): string {
  const base = config.callbackBaseUrl.replace(/\/+$/, "");
  return `${base}/api/funding/${path}`;
}

function signingKeyFor(mode: TokenMode): string {
  if (mode === "mock") return MOCK_SIGNING_KEY;
  if (!env("SSLCZ_STORE_PASSWORD")) {
    throw new Error("SSLCommerz configuration is incomplete: SSLCZ_STORE_PASSWORD");
  }
  return env("SSLCZ_STORE_PASSWORD");
}

function signTokenBody(body: string, key: string): string {
  return createHmac("sha256", key).update(body).digest("hex").slice(0, SIGNATURE_LENGTH);
}

function signaturesMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function encodeUserId(userId: string): string {
  return Buffer.from(userId, "hex").toString("base64url");
}

function decodeUserId(encodedUserId: string): string | null {
  const userId = Buffer.from(encodedUserId, "base64url").toString("hex");
  return /^[0-9a-f]{24}$/.test(userId) ? userId : null;
}

function createTransactionId(input: SslcommerzCheckoutInput, mode: TokenMode): string {
  const amountPart = input.amount.toString(36).padStart(6, "0");
  if (amountPart.length > 6) {
    throw new Error("Amount is too large for a funding transaction.");
  }

  const contributorUserId = input.contributorUserId.trim();
  if (!/^[0-9a-fA-F]{24}$/.test(contributorUserId)) {
    throw new Error("The signed-in account cannot be used for funding.");
  }

  const prefix = mode === "mock" ? "M1" : "R1";
  const body = `${prefix}${encodeUserId(contributorUserId)}${randomBytes(6).toString("hex")}${amountPart}`;

  return `${body}.${signTokenBody(body, signingKeyFor(mode))}`;
}

function parseTransactionId(transactionId: string, mode: TokenMode): TransactionToken | null {
  const [body, signature, extra] = transactionId.split(".");
  if (!body || !signature || extra !== undefined) return null;
  if (!signaturesMatch(signature, signTokenBody(body, signingKeyFor(mode)))) return null;

  const prefix = mode === "mock" ? "M1" : "R1";
  const pattern = new RegExp(`^${prefix}[A-Za-z0-9_-]{16}[0-9a-f]{12}[0-9a-z]{6}$`);
  if (!pattern.test(body)) return null;

  const contributorUserId = decodeUserId(body.slice(2, 18));
  const amount = Number.parseInt(body.slice(30, 36), 36);
  return contributorUserId && Number.isInteger(amount) && amount > 0
    ? { contributorUserId, amount, mode }
    : null;
}

/** Mock callbacks are accepted only while mock mode is enabled. */
export function isMockTransactionId(transactionId: string): boolean {
  return isMockModeEnabled() && parseTransactionId(transactionId, "mock") !== null;
}

function mockCheckoutUrl(transactionId: string, amount: number): string {
  const url = new URL("/funding", getClientUrl());
  url.searchParams.set("payment", "mock_checkout");
  url.searchParams.set("tran_id", transactionId);
  url.searchParams.set("amount", String(amount));
  return url.toString();
}

async function postForm(
  url: string,
  params: URLSearchParams,
): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    body: params,
    headers: { "content-type": "application/x-www-form-urlencoded" },
    method: "POST",
  });

  if (!response.ok) {
    console.warn("[funding] SSLCommerz HTTP request failed", {
      status: response.status,
      path: new URL(url).pathname,
    });
    throw new Error("SSLCommerz request failed.");
  }

  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    console.warn("[funding] SSLCommerz returned a non-JSON response", {
      status: response.status,
      path: new URL(url).pathname,
    });
    throw new Error("SSLCommerz returned an invalid response.");
  }
}

function unverified(tranId: string): SslcommerzVerificationResult {
  return {
    verified: false,
    mode: getPaymentMode(),
    contributorUserId: null,
    contributorEmail: null,
    providerTransactionId: tranId,
    amount: 0,
    currency: FUNDING_CURRENCY,
  };
}

export const sslcommerzGateway: SslcommerzGateway = {
  async createCheckout(input) {
    const paymentMode = getPaymentMode();

    if (paymentMode === "mock") {
      const providerTransactionId = createTransactionId(input, "mock");
      return {
        providerTransactionId,
        redirectUrl: mockCheckoutUrl(providerTransactionId, input.amount),
        mode: "mock",
      };
    }

    const config = getSslcommerzConfig();
    const providerTransactionId = createTransactionId(input, "real");

    const params = new URLSearchParams({
      store_id: config.storeId,
      store_passwd: config.storePassword,
      total_amount: input.amount.toFixed(2),
      currency: config.currency,
      tran_id: providerTransactionId,
      success_url: callbackUrl(config, "success"),
      fail_url: callbackUrl(config, "fail"),
      cancel_url: callbackUrl(config, "cancel"),
      ipn_url: "",
      cus_name: input.contributorName || "Supporter",
      cus_email: input.contributorEmail,
      cus_phone: "01700000000",
      cus_add1: "N/A",
      cus_city: "Dhaka",
      cus_state: "Dhaka",
      cus_postcode: "1205",
      cus_country: "Bangladesh",
      shipping_method: "NO",
      num_of_item: "1",
      product_name: "Rokto Setu Funding",
      product_category: "Donation",
      product_profile: "general",
    });

    const payload = await postForm(
      `${config.baseUrl}/gwprocess/v4/api.php`,
      params,
    );

    if (
      payload.status !== "SUCCESS" ||
      typeof payload.GatewayPageURL !== "string" ||
      payload.GatewayPageURL.length === 0
    ) {
      throw new Error("SSLCommerz session was not created.");
    }

    return { providerTransactionId, redirectUrl: payload.GatewayPageURL, mode: config.mode };
  },

  async verifyPayment(input) {
    // Mock mode never fakes provider verification.
    if (isMockModeEnabled()) return unverified(input.tranId);

    const token = parseTransactionId(input.tranId, "real");
    if (!token) {
      logGatewayDiagnostic("verification rejected", {}, {
        reason: "invalid_transaction_token",
      });
      return unverified(input.tranId);
    }

    const config = getSslcommerzConfig();

    const validation = await postForm(
      `${config.baseUrl}/validator/api/validationserverAPI.php`,
      new URLSearchParams({
        val_id: input.valId,
        store_id: config.storeId,
        store_passwd: config.storePassword,
        format: "json",
      }),
    );

    if (!isAcceptedVerificationStatus(validation.status)) {
      logGatewayDiagnostic("validation rejected", validation, {
        step: "validationserverAPI",
      });
      return unverified(input.tranId);
    }

    const transaction = await postForm(
      `${config.baseUrl}/validator/api/merchantTransIDvalidationAPI.php`,
      new URLSearchParams({
        tran_id: input.tranId,
        store_id: config.storeId,
        store_passwd: config.storePassword,
        format: "json",
      }),
    );

    const elements = Array.isArray(transaction.element)
      ? transaction.element
      : [];
    const transactionElement = elements.find((element) => {
      if (!element || typeof element !== "object" || Array.isArray(element)) {
        return false;
      }
      const record = element as Record<string, unknown>;
      return (
        typeof record.tran_id === "string" &&
        record.tran_id.trim() === input.tranId
      );
    }) as Record<string, unknown> | undefined;

    // The transaction query API returns no top-level status on success; the
    // confirmed transaction status lives inside the matching `element` entry.
    const confirmedStatus =
      elements.length > 0
        ? transactionElement?.status
        : transaction.status;

    if (!isAcceptedVerificationStatus(confirmedStatus)) {
      const elementStatuses = elements
        .map((element) => {
          if (!element || typeof element !== "object" || Array.isArray(element)) {
            return "";
          }
          const record = element as Record<string, unknown>;
          return typeof record.status === "string" ? record.status : "";
        })
        .filter(Boolean)
        .join(",");
      logGatewayDiagnostic("transaction query rejected", transaction, {
        step: "merchantTransIDvalidationAPI",
        matchingElementFound: transactionElement !== undefined,
        elementStatuses,
      });
      return unverified(input.tranId);
    }

    const providerTransactionId =
      typeof validation.tran_id === "string" ? validation.tran_id.trim() : "";
    const amount = Number(validation.amount);
    const currency =
      typeof validation.currency === "string"
        ? validation.currency.trim().toUpperCase()
        : "";
    const contributorEmail =
      typeof validation.cus_email === "string"
        ? validation.cus_email.trim()
        : "";

    if (
      providerTransactionId !== input.tranId ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      currency !== config.currency ||
      token.amount !== amount
    ) {
      logGatewayDiagnostic("field verification rejected", {}, {
        step: "validationserverAPI",
        reason:
          providerTransactionId !== input.tranId
            ? "tran_id_mismatch"
            : currency !== config.currency
              ? "currency_mismatch"
              : "amount_mismatch",
        providerAmount: Number.isFinite(amount) ? amount : "invalid",
        expectedAmount: token.amount,
        currency: currency || "missing",
      });
      return unverified(input.tranId);
    }

    return {
      verified: true,
      mode: config.mode,
      contributorUserId: token.contributorUserId,
      contributorEmail: contributorEmail || null,
      providerTransactionId,
      amount,
      currency,
    };
  },
};
