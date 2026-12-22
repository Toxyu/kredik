import "reflect-metadata";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { randomBytes } from "crypto";
import { AppController } from "../src/app.controller";
import { configureApp } from "../src/app.setup";
import { JwtAuthGuard } from "../src/common/guards/jwt-auth.guard";
import { decryptPii, encryptPii, parsePiiKey } from "../src/common/utils/pii-crypto";
import { LoansController } from "../src/modules/loans/loans.controller";
import { LoansService } from "../src/modules/loans/loans.service";
import { PrismaService } from "../src/prisma.service";

let role = "BORROWER";
jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: "auth-1" } }, error: null }) } }),
}));

const KEY = randomBytes(32).toString("hex");
const valid = {
  productCode: "PERSONAL", amount: 1000, tenureMonths: 3, purpose: "School fees for term one", termsAccepted: true,
  nextOfKinName: "  Test   Kin ", nextOfKinPhone: "0712345678",
  witness1Name: "Test Witness One", witness1Phone: "+254112345678",
  witness2Name: "Test O'Witness-Two", witness2Phone: "254722345678",
  contactsConsent: true,
};
const PII = ["Test Kin", "712345678", "Test Witness One", "112345678", "Test O'Witness-Two", "722345678"];

type Args = { select?: Record<string, unknown>; data?: Record<string, unknown> };
const stored: Record<string, unknown> = {};
// Behaves like Prisma: without a select every column comes back, ciphertext included.
const project = ({ select }: Args) => select
  ? Object.fromEntries(Object.keys(select).filter((k) => k in stored).map((k) => [k, stored[k]]))
  : { ...stored };
const audit = jest.fn();
const create = jest.fn(async (args: Args) => { Object.assign(stored, { id: "loan-1", status: "PENDING" }, args.data); return project(args); });
const tx = {
  loan: {
    create,
    findUnique: async (args: Args) => project(args),
    findUniqueOrThrow: async (args: Args) => project(args),
    updateMany: async () => ({ count: 1 }),
  },
  auditLog: { create: audit },
};
const prisma = {
  user: { findUnique: async () => ({ id: "user-1", email: "a@example.test", role, accountStatus: "ACTIVE", kycStatus: "VERIFIED" }) },
  loanProduct: { findUnique: async () => ({ id: "p", active: true, minAmount: 1000, maxAmount: 5000, minMonths: 1, maxMonths: 12, annualRate: 0.1, processingFeeRate: 0.03, insuranceFeeRate: 0.01, exciseDutyRate: 0.20 }) },
  loan: { findMany: async (args: Args) => [project(args)] },
  $transaction: async (fn: (client: typeof tx) => unknown) => fn(tx),
  $queryRaw: jest.fn(async () => [1]),
};

let app: INestApplication;
let base: string;
const call = async (path: string, body?: unknown, headers: Record<string, string> = { authorization: "Bearer t" }) => {
  const response = await fetch(`${base}/api${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, text: await response.text() };
};

beforeAll(async () => {
  process.env.SUPABASE_URL = "http://supabase.invalid";
  process.env.SUPABASE_ANON_KEY = "test";
  const module = await Test.createTestingModule({
    controllers: [LoansController, AppController],
    providers: [LoansService, JwtAuthGuard, { provide: PrismaService, useValue: prisma }],
  }).compile();
  app = module.createNestApplication();
  configureApp(app);
  await app.listen(0, "127.0.0.1");
  base = await app.getUrl();
});
afterAll(() => app.close());
beforeEach(() => { role = "BORROWER"; process.env.PII_ENCRYPTION_KEY = KEY; audit.mockClear(); create.mockClear(); });

describe("PII encryption", () => {
  const key = parsePiiKey(KEY)!;
  it("round-trips with a random IV", () => {
    const a = encryptPii("Test Kin", key);
    expect(a).not.toBe(encryptPii("Test Kin", key));
    expect(decryptPii(a, key)).toBe("Test Kin");
  });
  it("rejects tampering, truncated tags and wrong keys", () => {
    const [v, iv, tag, data] = encryptPii("Test Kin", key).split(":");
    const flip = (hex: string) => (hex[0] === "0" ? "1" : "0") + hex.slice(1);
    for (const bad of [[v, iv, tag, flip(data)], [v, iv, flip(tag), data], [v, flip(iv), tag, data], [v, iv, tag.slice(0, 8), data]]) {
      expect(() => decryptPii(bad.join(":"), key)).toThrow();
    }
    expect(() => decryptPii([v, iv, tag, data].join(":"), randomBytes(32))).toThrow();
  });
  it("refuses a missing or malformed key", () => {
    expect(parsePiiKey(undefined)).toBeNull();
    expect(parsePiiKey("abc")).toBeNull();
  });
});

describe("loan contacts over HTTP", () => {
  it("normalizes, encrypts, records consent and returns no contact data", async () => {
    const res = await call("/loans", valid);
    expect(res.status).toBe(201);
    const data = create.mock.calls[0][0].data!;
    expect(decryptPii(data.nextOfKinNameEnc as string, parsePiiKey(KEY)!)).toBe("Test Kin");
    expect(decryptPii(data.nextOfKinPhoneEnc as string, parsePiiKey(KEY)!)).toBe("+254712345678");
    expect(data.contactsConsentAt).toBeInstanceOf(Date);
    expect(data.processingFee).toBe(30);
    expect(data.insuranceFee).toBe(10);
    expect(data.exciseDuty).toBe(6);
    const logged = JSON.stringify(audit.mock.calls);
    expect(logged).toContain("contactsConsentAt");
    for (const secret of ["Enc", ...PII]) { expect(res.text).not.toContain(secret); expect(logged).not.toContain(secret); }
  });

  it.each(["/loans/mine", "/loans/admin/queue"])("redacts %s", async (path) => {
    await call("/loans", valid);
    if (path.includes("admin")) role = "LOAN_OFFICER";
    const res = await call(path);
    expect(res.status).toBe(200);
    expect(res.text).toContain("loan-1");
    expect(res.text).not.toContain("Enc");
  });

  it("redacts the review response", async () => {
    await call("/loans", valid);
    role = "LOAN_OFFICER";
    const res = await call("/loans/loan-1/review", { status: "REJECTED" });
    expect(res.status).toBe(201);
    expect(res.text).not.toContain("Enc");
  });

  it.each([
    ["below the KES 1,000 product floor", { amount: 999 }],
    ["consent refused", { contactsConsent: false }],
    ["consent missing", { contactsConsent: undefined }],
    ["blank name", { witness1Name: "   " }],
    ["digits in name", { nextOfKinName: "Kin 0712345678" }],
    ["oversized name", { witness2Name: "a".repeat(101) }],
    ["bad phone", { witness2Phone: "+254912345678" }],
    ["non-string phone", { nextOfKinPhone: 712345678 }],
    ["unknown field", { nextOfKinNameEnc: "x" }],
  ])("rejects %s", async (_name, patch) => {
    expect((await call("/loans", { ...valid, ...patch })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("fails closed without an encryption key", async () => {
    delete process.env.PII_ENCRYPTION_KEY;
    expect((await call("/loans", valid)).status).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });

  it("enforces authentication and staff roles, and exposes no contact retrieval", async () => {
    expect((await call("/loans/mine", undefined, {})).status).toBe(401);
    expect((await call("/loans/admin/queue")).status).toBe(403);
    expect((await call("/loans/loan-1/review", { status: "APPROVED" })).status).toBe(403);
    role = "SUPER_ADMIN";
    expect((await call("/loans/loan-1/contacts")).status).toBe(404);
  });

  it("keeps disbursement and repayment fail-closed", async () => {
    role = "ADMIN";
    expect((await call("/loans/loan-1/disburse", { idempotencyKey: "12345678" })).status).toBe(503);
    expect((await call("/loans/loan-1/repay", { amount: 10, idempotencyKey: "12345678" })).status).toBe(503);
  });
});

describe("health endpoints", () => {
  afterAll(() => { process.env.NODE_ENV = "test"; });
  it("answers plain HTTP in production while other routes require HTTPS", async () => {
    process.env.NODE_ENV = "production";
    expect((await call("/health", undefined, {})).status).toBe(200);
    expect((await call("/ready", undefined, {})).status).toBe(200);
    expect((await call("/loans/mine")).status).toBe(400);
    prisma.$queryRaw.mockRejectedValueOnce(new Error("down"));
    expect((await call("/ready", undefined, {})).status).toBe(503);
  });
});
