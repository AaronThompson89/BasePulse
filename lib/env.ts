import { isAddress, zeroAddress } from "viem";

export const baseAppId = process.env.NEXT_PUBLIC_BASE_APP_ID || "[base.dev Verify token]";
export const builderCode = process.env.NEXT_PUBLIC_BUILDER_CODE || "[Builder Code]";
export const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "8453");
export const rawContractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x34dba60fd040f5d9c1db4f28fa2085733a248d81";
export const contractAddress = isAddress(rawContractAddress) ? rawContractAddress : undefined;
export const dataSuffix = normalizeHex(process.env.NEXT_PUBLIC_DATA_SUFFIX);

function normalizeHex(value?: string): `0x${string}` {
  if (!value || value === "[Encoded String]") return "0x";
  return value.startsWith("0x") ? (value as `0x${string}`) : (`0x${value}` as `0x${string}`);
}

export function referrerFromSearch(searchParams: URLSearchParams) {
  const ref = searchParams.get("ref");
  return ref && isAddress(ref) ? ref : zeroAddress;
}

export function shortAddress(address?: string) {
  return address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";
}
