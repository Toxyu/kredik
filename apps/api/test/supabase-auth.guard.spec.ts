import { ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { PrismaService } from "../src/prisma.service";
import { SupabaseAuthGuard } from "../src/common/guards/supabase-auth.guard";

const mockSupabaseClient = {
  auth: { getUser: jest.fn() },
  from: jest.fn(),
};

jest.mock("@supabase/supabase-js", () => ({
  createClient: jest.fn(() => mockSupabaseClient),
}));

describe("SupabaseAuthGuard", () => {
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_ANON_KEY;
  let prisma: {
    user: {
      findFirst: jest.Mock;
      upsert: jest.Mock;
    };
  };
  let reflector: { getAllAndOverride: jest.Mock };
  let guard: SupabaseAuthGuard;

  beforeEach(() => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "test-publishable-key";
    prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({
          id: "supabase-user-id",
          email: "borrower@example.com",
          role: UserRole.BORROWER,
        }),
      },
    };
    reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) };
    guard = new SupabaseAuthGuard(
      prisma as unknown as PrismaService,
      reflector as unknown as Reflector,
    );
    mockSupabaseClient.auth.getUser.mockReset();
    mockSupabaseClient.from.mockReset();
  });

  afterAll(() => {
    if (originalUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = originalKey;
  });

  function contextFor(request: { headers: { authorization?: string }; user?: { id: string; email: string; role: string } }) {
    return {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  }

  it("rejects requests without a bearer token", async () => {
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it("uses the database profile role instead of request-supplied role data", async () => {
    mockSupabaseClient.auth.getUser.mockResolvedValue({
      data: { user: { id: "supabase-user-id", email: "borrower@example.com", email_confirmed_at: "now" } },
      error: null,
    });
    const profileQuery = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: { full_name: "Borrower Example", phone: "+254712345678", role: "admin" },
        error: null,
      }),
    };
    mockSupabaseClient.from.mockReturnValue(profileQuery);
    prisma.user.upsert.mockResolvedValue({
      id: "supabase-user-id",
      email: "borrower@example.com",
      role: UserRole.ADMIN,
    });
    const request = {
      headers: { authorization: "Bearer valid-token" },
      user: { id: "forged-id", email: "attacker@example.com", role: "SUPER_ADMIN" },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);

    expect(mockSupabaseClient.auth.getUser).toHaveBeenCalledWith("valid-token");
    expect(prisma.user.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ id: "supabase-user-id", role: UserRole.ADMIN }),
      update: expect.objectContaining({ role: UserRole.ADMIN }),
    }));
    expect(request.user).toEqual({
      id: "supabase-user-id",
      email: "borrower@example.com",
      role: UserRole.ADMIN,
    });
  });

  it("rejects sessions whose email is not confirmed", async () => {
    mockSupabaseClient.auth.getUser.mockResolvedValue({
      data: { user: { id: "supabase-user-id", email: "borrower@example.com", email_confirmed_at: null } },
      error: null,
    });

    await expect(guard.canActivate(contextFor({
      headers: { authorization: "Bearer unconfirmed-token" },
    }))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.user.upsert).not.toHaveBeenCalled();
  });
});
