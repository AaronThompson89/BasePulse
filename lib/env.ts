import { isAddress, zeroAddress } from "viem";
import { Attribution } from "ox/erc8021";

export const baseAppId = process.env.NEXT_PUBLIC_BASE_APP_ID || "[base.dev Verify token]";
export const builderCode = process.env.NEXT_PUBLIC_BUILDER_CODE || "bc_bpidxn5h";
export const chainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID || "8453");
export const rawContractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x34dba60fd040f5d9c1db4f28fa2085733a248d81";
export const contractAddress = isAddress(rawContractAddress) ? rawContractAddress : undefined;
export const attributionVersion = "v2";
export const dataSuffix = normalizeDataSuffix(process.env.NEXT_PUBLIC_DATA_SUFFIX);

function normalizeDataSuffix(value?: string): `0x${string}` {
  const normalized = value?.trim();
  if (!normalized || normalized === "[Encoded String]") {
    return Attribution.toDataSuffix({ codes: [builderCode] }) as `0x${string}`;
  }
  return normalized.startsWith("0x") ? (normalized as `0x${string}`) : (`0x${normalized}` as `0x${string}`);
}

export function referrerFromSearch(searchParams: URLSearchParams) {
  const ref = searchParams.get("ref");
  return ref && isAddress(ref) ? ref : zeroAddress;
}

export function shortAddress(address?: string) {
  return address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";
}
