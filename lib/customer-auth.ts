import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const scrypt = promisify(scryptCallback);
const COOKIE = "yi_customer_session";
const SESSION_SECONDS = 60 * 60 * 24 * 14;

function secret() {
  const value = process.env.CUSTOMER_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("CUSTOMER_SESSION_SECRET must be configured with at least 32 characters.");
  return value;
}

export async function hashCustomerPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyCustomerPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = await scrypt(password, salt, expected.length) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function signature(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export function createCustomerSession(accountId: string) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = `${accountId}.${expires}`;
  return { token: `${payload}.${signature(payload)}`, maxAge: SESSION_SECONDS };
}

export async function getCustomerSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [accountId, expiresText, supplied] = parts;
  const payload = `${accountId}.${expiresText}`;
  const expected = Buffer.from(signature(payload), "hex");
  const actual = Buffer.from(supplied, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const expires = Number(expiresText);
  if (!Number.isSafeInteger(expires) || expires <= Math.floor(Date.now() / 1000)) return null;
  return prisma.customerAccount.findUnique({
    where: { id: accountId },
    select: { id: true, name: true, email: true, phone: true, createdAt: true }
  });
}

export const customerSessionCookie = COOKIE;
