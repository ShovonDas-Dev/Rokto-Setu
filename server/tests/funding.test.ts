import assert from "node:assert/strict";
import { test } from "node:test";
import { Decimal128, MongoServerError, ObjectId } from "mongodb";

const validation = await import("../src/modules/funding/funding.validation.js");
const adapter = await import("../src/modules/funding/funding.sslcommerz.js");
const service = await import("../src/modules/funding/funding.service.js");
const controller = await import("../src/modules/funding/funding.controller.js");

const USER_ID = "65f000000000000000000001";
const CHECKOUT_INPUT = {
  amount: 1000,
  contributorUserId: USER_ID,
  contributorName: "Local Tester",
  contributorEmail: "tester@example.com",
};

const ENV_KEYS = [
  "NODE_ENV",
  "SSLCZ_STORE_ID",
  "SSLCZ_STORE_PASSWORD",
  "SSLCZ_IS_LIVE",
  "SSLCZ_MOCK_MODE",
  "SSLCZ_CALLBACK_BASE_URL",
  "SSLCZ_CLIENT_URL",
];

type EnvValues = Partial<Record<(typeof ENV_KEYS)[number], string>>;

function setEnv(values: EnvValues) {
  for (const key of ENV_KEYS) {
    const value = values[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function fakeResponse() {
  return {
    statusCode: 200,
    location: "",
    payload: null as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.payload = payload;
      return this;
    },
    redirect(code: number, url: string) {
      this.statusCode = code;
      this.location = url;
      return this;
    },
  };
}

function redirectStatus(response: ReturnType<typeof fakeResponse>): string | null {
  return new URL(response.location).searchParams.get("payment");
}

test("initiate schema accepts only positive whole-number BDT amounts", () => {
  assert.equal(validation.initiateFundingSchema.safeParse({ amount: 1000 }).success, true);

  for (const amount of [0, -1, 10.5, Number.NaN, Number.POSITIVE_INFINITY, "12.5", "abc"]) {
    assert.equal(validation.initiateFundingSchema.safeParse({ amount }).success, false);
  }

  assert.equal(
    validation.initiateFundingSchema.safeParse({ amount: 1000, name: "Local Tester" })
      .success,
    false,
  );
});

test("missing credential checks report variable names only", () => {
  const secret = "test-store-password-must-not-appear";
  setEnv({ SSLCZ_STORE_ID: "test-store-id", SSLCZ_STORE_PASSWORD: secret });

  assert.deepEqual(adapter.getMissingSslcommerzCredentialNames(), []);

  setEnv({ SSLCZ_STORE_ID: "", SSLCZ_STORE_PASSWORD: "" });
  assert.deepEqual(adapter.getMissingSslcommerzCredentialNames(), [
    "SSLCZ_STORE_ID",
    "SSLCZ_STORE_PASSWORD",
  ]);

  process.env.SSLCZ_STORE_PASSWORD = secret;
  process.env.SSLCZ_CALLBACK_BASE_URL = "https://api.example.test";
  assert.throws(
    () => adapter.getSslcommerzConfig(),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.ok(error.message.includes("SSLCZ_STORE_ID"));
      assert.ok(!error.message.includes(secret));
      return true;
    },
  );
});

test("mock mode creates unique signed IDs and never verifies a payment", async () => {
  setEnv({
    NODE_ENV: "development",
    SSLCZ_STORE_ID: "",
    SSLCZ_STORE_PASSWORD: "",
    SSLCZ_IS_LIVE: "false",
    SSLCZ_MOCK_MODE: "true",
    SSLCZ_CALLBACK_BASE_URL: "",
    SSLCZ_CLIENT_URL: "http://localhost:3000",
  });

  const first = await adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT);
  const second = await adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT);

  assert.equal(first.mode, "mock");
  assert.match(
    first.providerTransactionId,
    /^M1[A-Za-z0-9_-]{16}[0-9a-f]{12}[0-9a-z]{6}\.[0-9a-f]{12}$/,
  );
  assert.notEqual(first.providerTransactionId, second.providerTransactionId);

  const mockUrl = new URL(first.redirectUrl);
  assert.equal(mockUrl.pathname, "/funding");
  assert.equal(mockUrl.searchParams.get("payment"), "mock_checkout");
  assert.equal(mockUrl.searchParams.get("amount"), "1000");

  assert.equal(adapter.isMockTransactionId(first.providerTransactionId), true);
  const lastCharacter = first.providerTransactionId.at(-1);
  const tampered = `${first.providerTransactionId.slice(0, -1)}${lastCharacter === "0" ? "1" : "0"}`;
  assert.equal(adapter.isMockTransactionId(tampered), false);

  const verification = await adapter.sslcommerzGateway.verifyPayment({
    valId: "mock-validation-id",
    tranId: first.providerTransactionId,
  });
  assert.equal(verification.verified, false);
  assert.equal(verification.mode, "mock");
});

test("production hard-disables mock mode and local mock callbacks", async () => {
  setEnv({
    NODE_ENV: "production",
    SSLCZ_STORE_ID: "",
    SSLCZ_STORE_PASSWORD: "",
    SSLCZ_IS_LIVE: "false",
    SSLCZ_MOCK_MODE: "true",
    SSLCZ_CALLBACK_BASE_URL: "https://api.example.test",
    SSLCZ_CLIENT_URL: "http://localhost:3000",
  });

  assert.equal(adapter.isMockModeEnabled(), false);
  assert.equal(adapter.getPaymentMode(), "sandbox");

  delete process.env.NODE_ENV;
  assert.equal(adapter.isMockModeEnabled(), false);
  process.env.NODE_ENV = "production";

  await assert.rejects(
    () => adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.ok(error.message.includes("SSLCZ_STORE_ID"));
      assert.ok(error.message.includes("SSLCZ_STORE_PASSWORD"));
      return true;
    },
  );

  const response = fakeResponse();
  controller.handleFundingMockSuccess(
    { query: { tran_id: "M1forged" }, body: {} } as never,
    response as never,
  );
  assert.equal(redirectStatus(response), "invalid");
});

test("service rejects mock verification before any database write", async () => {
  await assert.rejects(
    () =>
      service.createVerifiedContribution({
        verified: true,
        mode: "mock",
        contributorUserId: USER_ID,
        contributorEmail: "tester@example.com",
        providerTransactionId: "M1mock",
        amount: 1000,
        currency: "BDT",
      }),
    /Invalid or unverified SSLCommerz payment result/,
  );
});

test("duplicate verified callbacks return the existing record", async () => {
  const existing = {
    _id: new ObjectId(),
    contributorUserId: USER_ID,
    amount: Decimal128.fromString("1000"),
    currency: "BDT",
    provider: "sslcommerz" as const,
    providerTransactionId: "R1duplicate",
    fundedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  let insertCalls = 0;
  const fakeCollection = {
    insertOne: async () => {
      insertCalls += 1;
      throw new MongoServerError({ code: 11000, errmsg: "duplicate key" } as never);
    },
    findOne: async () => existing,
  };

  const result = await service.createVerifiedContribution(
    {
      verified: true,
      mode: "sandbox",
      contributorUserId: USER_ID,
      contributorEmail: "tester@example.com",
      providerTransactionId: existing.providerTransactionId,
      amount: 1000,
      currency: "BDT",
    },
    fakeCollection as never,
  );

  assert.equal(insertCalls, 1);
  assert.equal(result._id.toString(), existing._id.toString());
});

test("verification accepts VALIDATED status and element-only transaction query response", async () => {
  setEnv({
    NODE_ENV: "production",
    SSLCZ_STORE_ID: "test-store-id",
    SSLCZ_STORE_PASSWORD: "test-store-password",
    SSLCZ_IS_LIVE: "false",
    SSLCZ_MOCK_MODE: "false",
    SSLCZ_CALLBACK_BASE_URL: "https://api.example.test",
    SSLCZ_CLIENT_URL: "https://app.example.test",
  });

  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];
  let providerTransactionId = "";

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    requestedUrls.push(url);

    if (url.includes("/gwprocess/v4/api.php")) {
      const params = new URLSearchParams(String(init?.body ?? ""));
      providerTransactionId = params.get("tran_id") ?? "";
      return new Response(
        JSON.stringify({
          status: "SUCCESS",
          GatewayPageURL: "https://sandbox.sslcommerz.com/pay",
        }),
        { status: 200 },
      );
    }

    if (url.includes("/validator/api/validationserverAPI.php")) {
      return new Response(
        JSON.stringify({
          status: "VALIDATED",
          tran_id: providerTransactionId,
          amount: "1000.00",
          currency: "BDT",
        }),
        { status: 200 },
      );
    }

    if (url.includes("/validator/api/merchantTransIDvalidationAPI.php")) {
      return new Response(
        JSON.stringify({
          APIConnect: "DONE",
          no_of_trans_found: 1,
          element: [
            {
              tran_id: providerTransactionId,
              status: "VALIDATED",
              amount: "1000.00",
              currency: "BDT",
            },
          ],
        }),
        { status: 200 },
      );
    }

    throw new Error("Unexpected SSLCommerz URL");
  }) as typeof fetch;

  try {
    const checkout = await adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT);
    const verification = await adapter.sslcommerzGateway.verifyPayment({
      valId: "valid-test-val-id",
      tranId: checkout.providerTransactionId,
    });

    assert.equal(verification.verified, true);
    assert.equal(verification.mode, "sandbox");
    assert.equal(verification.contributorUserId, USER_ID);
    assert.equal(verification.providerTransactionId, checkout.providerTransactionId);
    assert.equal(verification.amount, 1000);
    assert.equal(verification.currency, "BDT");
    assert.ok(requestedUrls.every((url) => url.startsWith("https://sandbox.sslcommerz.com/")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("verification rejects an invalid transaction element status", async () => {
  setEnv({
    NODE_ENV: "production",
    SSLCZ_STORE_ID: "test-store-id",
    SSLCZ_STORE_PASSWORD: "test-store-password",
    SSLCZ_IS_LIVE: "false",
    SSLCZ_MOCK_MODE: "false",
    SSLCZ_CALLBACK_BASE_URL: "https://api.example.test",
    SSLCZ_CLIENT_URL: "https://app.example.test",
  });

  const originalFetch = globalThis.fetch;
  let providerTransactionId = "";

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);

    if (url.includes("/gwprocess/v4/api.php")) {
      const params = new URLSearchParams(String(init?.body ?? ""));
      providerTransactionId = params.get("tran_id") ?? "";
      return new Response(
        JSON.stringify({
          status: "SUCCESS",
          GatewayPageURL: "https://sandbox.sslcommerz.com/pay",
        }),
        { status: 200 },
      );
    }

    if (url.includes("/validator/api/validationserverAPI.php")) {
      return new Response(
        JSON.stringify({
          status: "VALID",
          tran_id: providerTransactionId,
          amount: "1000.00",
          currency: "BDT",
        }),
        { status: 200 },
      );
    }

    if (url.includes("/validator/api/merchantTransIDvalidationAPI.php")) {
      return new Response(
        JSON.stringify({
          APIConnect: "DONE",
          no_of_trans_found: 1,
          element: [{ tran_id: providerTransactionId, status: "INVALID" }],
        }),
        { status: 200 },
      );
    }

    throw new Error("Unexpected SSLCommerz URL");
  }) as typeof fetch;

  try {
    const checkout = await adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT);
    const verification = await adapter.sslcommerzGateway.verifyPayment({
      valId: "invalid-test-val-id",
      tranId: checkout.providerTransactionId,
    });

    assert.equal(verification.verified, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("live mode uses securepay SSLCommerz endpoints", async () => {
  setEnv({
    NODE_ENV: "production",
    SSLCZ_STORE_ID: "test-store-id",
    SSLCZ_STORE_PASSWORD: "test-store-password",
    SSLCZ_IS_LIVE: "true",
    SSLCZ_MOCK_MODE: "false",
    SSLCZ_CALLBACK_BASE_URL: "https://api.example.test",
    SSLCZ_CLIENT_URL: "https://app.example.test",
  });

  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    requestedUrls.push(url);
    return new Response(
      JSON.stringify({
        status: "SUCCESS",
        GatewayPageURL: "https://securepay.sslcommerz.com/pay",
      }),
      { status: 200 },
    );
  }) as typeof fetch;

  try {
    const checkout = await adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT);
    assert.equal(checkout.mode, "live");
    assert.deepEqual(requestedUrls, [
      "https://securepay.sslcommerz.com/gwprocess/v4/api.php",
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("mock callbacks simulate outcomes and never write; fail/cancel are write-free", async () => {
  setEnv({
    NODE_ENV: "development",
    SSLCZ_STORE_ID: "",
    SSLCZ_STORE_PASSWORD: "",
    SSLCZ_IS_LIVE: "false",
    SSLCZ_MOCK_MODE: "true",
    SSLCZ_CALLBACK_BASE_URL: "",
    SSLCZ_CLIENT_URL: "http://localhost:3000",
  });

  const checkout = await adapter.sslcommerzGateway.createCheckout(CHECKOUT_INPUT);
  const tranId = checkout.providerTransactionId;

  const handlers = [
    [controller.handleFundingMockSuccess, "mock-success"],
    [controller.handleFundingMockFail, "mock-failed"],
    [controller.handleFundingMockCancel, "mock-canceled"],
  ] as const;

  for (const [handler, expected] of handlers) {
    const response = fakeResponse();
    handler({ query: { tran_id: tranId }, body: {} } as never, response as never);
    assert.equal(response.statusCode, 302);
    assert.equal(redirectStatus(response), expected);
  }

  const lastCharacter = tranId.at(-1);
  const tamperedTranId = `${tranId.slice(0, -1)}${lastCharacter === "0" ? "1" : "0"}`;
  const tamperedResponse = fakeResponse();
  controller.handleFundingMockSuccess(
    { query: { tran_id: tamperedTranId }, body: {} } as never,
    tamperedResponse as never,
  );
  assert.equal(redirectStatus(tamperedResponse), "invalid");

  for (const [handler, expected] of [
    [controller.handleFundingFail, "failed"],
    [controller.handleFundingCancel, "canceled"],
  ] as const) {
    const response = fakeResponse();
    handler({ query: { tran_id: tranId }, body: {} } as never, response as never);
    assert.equal(response.statusCode, 302);
    assert.equal(redirectStatus(response), expected);
  }
});
