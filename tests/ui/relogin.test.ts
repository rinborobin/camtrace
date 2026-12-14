import { expect, test } from "vitest";
import { ApiRequestError } from "@/lib/api";
import { retryAfterRelogin } from "@/lib/ui/relogin";

test("401 triggers one relogin then retry", async () => {
  let calls = 0;
  let relogins = 0;
  const result = await retryAfterRelogin(
    async () => {
      calls++;
      if (calls === 1) throw new ApiRequestError("Sign in first", 401);
      return "ok";
    },
    async () => {
      relogins++;
      return true;
    },
  );
  expect(result).toBe("ok");
  expect(calls).toBe(2);
  expect(relogins).toBe(1);
});

test("second 401 is rethrown, relogin not called twice", async () => {
  let relogins = 0;
  await expect(
    retryAfterRelogin(
      async () => {
        throw new ApiRequestError("Sign in first", 401);
      },
      async () => {
        relogins++;
        return true;
      },
    ),
  ).rejects.toMatchObject({ status: 401 });
  expect(relogins).toBe(1);
});

test("non-401 errors are rethrown without relogin", async () => {
  let relogins = 0;
  await expect(
    retryAfterRelogin(
      async () => {
        throw new ApiRequestError("CamDX unreachable", 502);
      },
      async () => {
        relogins++;
        return true;
      },
    ),
  ).rejects.toMatchObject({ status: 502 });
  expect(relogins).toBe(0);
});

test("relogin returning false rethrows the original error", async () => {
  await expect(
    retryAfterRelogin(
      async () => {
        throw new ApiRequestError("Sign in first", 401);
      },
      async () => false,
    ),
  ).rejects.toThrow("Sign in first");
});

test("ApiRequestError is still an Error with the server message", () => {
  const e = new ApiRequestError("Nope", 403);
  expect(e).toBeInstanceOf(Error);
  expect(e.message).toBe("Nope");
  expect(e.status).toBe(403);
});

test("403 (signed in as the wrong role) also triggers one relogin then retry", async () => {
  let calls = 0;
  let relogins = 0;
  const result = await retryAfterRelogin(
    async () => {
      calls++;
      if (calls === 1) throw new ApiRequestError("Citizens only", 403);
      return "ok";
    },
    async () => {
      relogins++;
      return true;
    },
  );
  expect(result).toBe("ok");
  expect(relogins).toBe(1);
});
