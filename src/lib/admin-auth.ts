import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "iiec_admin_session";

function getExpectedPasscode(): string {
  return process.env.ADMIN_PASSCODE || "IIEC2026";
}

export function createAdminToken(passcode: string): string {
  return crypto
    .createHmac("sha256", "iiec-physics-admin-v1")
    .update(passcode)
    .digest("hex");
}

export function verifyPasscode(input: string): boolean {
  const expected = getExpectedPasscode();
  const inputBuf = Buffer.from(input.trim());
  const expectedBuf = Buffer.from(expected.trim());
  if (inputBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(inputBuf, expectedBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;

  const expectedToken = createAdminToken(getExpectedPasscode());
  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expectedToken);
  if (tokenBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}
