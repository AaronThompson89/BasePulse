import { zeroAddress, type Address } from "viem";

export type NormalizedPulse = {
  author: Address;
  text: string;
  statusType: number;
  timestamp: bigint;
  likes: bigint;
  confirms: bigint;
  archived: boolean;
};

export type UserStats = {
  posts: bigint;
  likes: bigint;
  confirms: bigint;
  points: bigint;
  referrer: Address;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function safeBigInt(value: unknown, fallback = 0n) {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return BigInt(value);
  if (typeof value === "string" && /^\d+$/.test(value)) return BigInt(value);
  return fallback;
}

export function safeNumber(value: unknown, fallback = 0) {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (typeof value === "bigint" && value <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(value);
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : fallback;
  }
  return fallback;
}

function safeString(value: unknown) {
  return typeof value === "string" ? value : "";
}

function safeAddress(value: unknown) {
  return typeof value === "string" && value.startsWith("0x") ? (value as Address) : zeroAddress;
}

export function normalizePulse(value: unknown): NormalizedPulse | undefined {
  const arrayValue = Array.isArray(value) ? value : undefined;
  const recordValue = isRecord(value) ? value : undefined;
  const author = safeAddress(arrayValue?.[0] ?? recordValue?.author);
  if (author === zeroAddress) return undefined;
  return {
    author,
    text: safeString(arrayValue?.[1] ?? recordValue?.text),
    statusType: safeNumber(arrayValue?.[2] ?? recordValue?.statusType),
    timestamp: safeBigInt(arrayValue?.[3] ?? recordValue?.timestamp),
    likes: safeBigInt(arrayValue?.[4] ?? recordValue?.likes),
    confirms: safeBigInt(arrayValue?.[5] ?? recordValue?.confirms),
    archived: Boolean(arrayValue?.[6] ?? recordValue?.archived),
  };
}

export function normalizeUserStats(value: unknown): UserStats {
  const arrayValue = Array.isArray(value) ? value : undefined;
  const recordValue = isRecord(value) ? value : undefined;
  return {
    posts: safeBigInt(arrayValue?.[0] ?? recordValue?.posts),
    likes: safeBigInt(arrayValue?.[1] ?? recordValue?.likes),
    confirms: safeBigInt(arrayValue?.[2] ?? recordValue?.confirms),
    points: safeBigInt(arrayValue?.[3] ?? recordValue?.points),
    referrer: safeAddress(arrayValue?.[4] ?? recordValue?.referrer),
  };
}
