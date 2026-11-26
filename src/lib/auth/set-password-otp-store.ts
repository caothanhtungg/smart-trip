import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";

const OTP_TTL_MS = 5 * 60 * 1000;
const GRANT_TTL_MS = 10 * 60 * 1000;
const OTP_PREFIX = "set-password-otp:";
const GRANT_PREFIX = "set-password-verified:";
const VALUE_PREFIX = "smart-trip-otp:v1:";

function emailKey(email: string): string { return email.trim().toLowerCase(); }
function hash(value: string): string { return crypto.createHash("sha256").update(value).digest("hex"); }

export async function saveSetPasswordOtp(email: string, code: string): Promise<void> {
  const key = emailKey(email); const identifier = `${OTP_PREFIX}${key}`; const grant = `${GRANT_PREFIX}${key}`;
  await prisma.$transaction(async (tx) => {
    await tx.verification.deleteMany({ where: { identifier: { in: [identifier, grant] } } });
    await tx.verification.create({ data: { identifier, value: `${VALUE_PREFIX}${hash(code)}`, expiresAt: new Date(Date.now() + OTP_TTL_MS) } });
  });
}

export async function verifySetPasswordOtp(email: string, code: string): Promise<boolean> {
  const identifier = `${OTP_PREFIX}${emailKey(email)}`; const grant = `${GRANT_PREFIX}${emailKey(email)}`;
  return prisma.$transaction(async (tx) => {
    const record = await tx.verification.findFirst({ where: { identifier }, orderBy: { createdAt: "desc" } });
    const suppliedHash = hash(code);
    const storedHash = record?.value.startsWith(VALUE_PREFIX) ? record.value.slice(VALUE_PREFIX.length) : "";
    if (!record || record.expiresAt <= new Date() || storedHash.length !== suppliedHash.length || !crypto.timingSafeEqual(Buffer.from(storedHash), Buffer.from(suppliedHash))) return false;
    if ((await tx.verification.deleteMany({ where: { id: record.id, value: record.value } })).count !== 1) return false;
    await tx.verification.deleteMany({ where: { identifier: grant } });
    await tx.verification.create({ data: { identifier: grant, value: crypto.randomUUID(), expiresAt: new Date(Date.now() + GRANT_TTL_MS) } });
    return true;
  });
}

export async function consumeSetPasswordGrant(email: string): Promise<boolean> {
  const identifier = `${GRANT_PREFIX}${emailKey(email)}`;
  return prisma.$transaction(async (tx) => {
    const record = await tx.verification.findFirst({ where: { identifier }, orderBy: { createdAt: "desc" } });
    if (!record || record.expiresAt <= new Date()) return false;
    return (await tx.verification.deleteMany({ where: { id: record.id, value: record.value } })).count === 1;
  });
}