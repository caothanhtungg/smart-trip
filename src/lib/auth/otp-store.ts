import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";

const OTP_TTL_MS = 5 * 60 * 1000;
const VERIFIED_EMAIL_GRANT_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const OTP_IDENTIFIER_PREFIX = "email-otp:";
const VERIFIED_EMAIL_IDENTIFIER_PREFIX = "email-verified:";
const OTP_VALUE_PREFIX = "smart-trip-otp:v1:";

type OtpFailureReason = "EXPIRED" | "INCORRECT" | "MAX_ATTEMPTS" | "NOT_FOUND";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function identifierFor(email: string): string {
  return `${OTP_IDENTIFIER_PREFIX}${normalizeEmail(email)}`;
}

function verifiedIdentifierFor(email: string): string {
  return `${VERIFIED_EMAIL_IDENTIFIER_PREFIX}${normalizeEmail(email)}`;
}

function hashOtp(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function serializeValue(code: string, attempts: number): string {
  return `${OTP_VALUE_PREFIX}${hashOtp(code)}:${attempts}`;
}

function parseValue(value: string): { hash: string; attempts: number } | null {
  const match = new RegExp(`^${OTP_VALUE_PREFIX}([a-f0-9]{64}):(\\d+)$`).exec(value);
  if (!match) return null;
  const attempts = Number(match[2]);
  return Number.isSafeInteger(attempts) && attempts >= 0 ? { hash: match[1], attempts } : null;
}

export function generateOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export async function saveOtp(email: string, code: string): Promise<void> {
  const identifier = identifierFor(email);
  const verifiedIdentifier = verifiedIdentifierFor(email);
  await prisma.$transaction(async (tx) => {
    await tx.verification.deleteMany({
      where: { identifier: { in: [identifier, verifiedIdentifier] } },
    });
    await tx.verification.create({
      data: {
        identifier,
        value: serializeValue(code, 0),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
      },
    });
  });
}

export async function verifyOtp(
  email: string,
  inputCode: string
): Promise<{ valid: boolean; reason?: OtpFailureReason }> {
  const identifier = identifierFor(email);
  const verifiedIdentifier = verifiedIdentifierFor(email);
  const suppliedHash = hashOtp(inputCode.trim());

  return prisma.$transaction(async (tx) => {
    const record = await tx.verification.findFirst({
      where: { identifier },
      orderBy: { createdAt: "desc" },
    });

    if (!record) return { valid: false, reason: "NOT_FOUND" };

    if (record.expiresAt.getTime() <= Date.now()) {
      await tx.verification.deleteMany({ where: { id: record.id } });
      return { valid: false, reason: "EXPIRED" };
    }

    const parsed = parseValue(record.value);
    if (!parsed || parsed.attempts >= MAX_ATTEMPTS) {
      await tx.verification.deleteMany({ where: { id: record.id } });
      return { valid: false, reason: "MAX_ATTEMPTS" };
    }

    const matches = crypto.timingSafeEqual(
      Buffer.from(parsed.hash, "hex"),
      Buffer.from(suppliedHash, "hex")
    );
    if (!matches) {
      const attempts = parsed.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) {
        await tx.verification.deleteMany({ where: { id: record.id, value: record.value } });
        return { valid: false, reason: "MAX_ATTEMPTS" };
      }
      const updated = await tx.verification.updateMany({
        where: { id: record.id, value: record.value },
        data: { value: `${OTP_VALUE_PREFIX}${parsed.hash}:${attempts}` },
      });
      if (updated.count === 0) {
        return { valid: false, reason: "INCORRECT" };
      }
      return { valid: false, reason: "INCORRECT" };
    }

    const consumed = await tx.verification.deleteMany({
      where: { id: record.id, value: record.value },
    });
    if (consumed.count === 0) {
      return { valid: false, reason: "NOT_FOUND" };
    }

    await tx.verification.deleteMany({ where: { identifier: verifiedIdentifier } });
    await tx.verification.create({
      data: {
        identifier: verifiedIdentifier,
        value: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + VERIFIED_EMAIL_GRANT_TTL_MS),
      },
    });

    return { valid: true };
  });
}

export async function consumeVerifiedEmail(email: string): Promise<boolean> {
  const verifiedIdentifier = verifiedIdentifierFor(email);

  return prisma.$transaction(async (tx) => {
    const record = await tx.verification.findFirst({
      where: { identifier: verifiedIdentifier },
      orderBy: { createdAt: "desc" },
    });

    if (!record) return false;

    if (record.expiresAt.getTime() <= Date.now()) {
      await tx.verification.deleteMany({ where: { id: record.id } });
      return false;
    }

    const deleted = await tx.verification.deleteMany({
      where: { id: record.id, value: record.value },
    });
    return deleted.count === 1;
  });
}
