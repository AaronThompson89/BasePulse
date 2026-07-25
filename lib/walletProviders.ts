"use client";

type WalletProvider = {
  request?: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
  isMetaMask?: boolean;
  providers?: WalletProvider[];
};

type Eip6963ProviderDetail = {
  info?: {
    name?: string;
    rdns?: string;
  };
  provider?: WalletProvider;
};

type WalletWindow = Window & {
  ethereum?: WalletProvider;
  okxwallet?: WalletProvider & { ethereum?: WalletProvider };
  okxWallet?: WalletProvider & { ethereum?: WalletProvider };
};

export type WalletKind = "okx" | "metamask";

const announcedProviders: WalletProvider[] = [];
const eip6963Windows = new WeakSet<WalletWindow>();

function asWalletWindow(source?: unknown) {
  return (source ?? (typeof window !== "undefined" ? window : undefined)) as WalletWindow | undefined;
}

function isOkxProvider(provider?: WalletProvider) {
  return Boolean(provider?.isOkxWallet || provider?.isOKExWallet);
}

function isMetaMaskProvider(provider?: WalletProvider) {
  return Boolean(provider?.isMetaMask && !isOkxProvider(provider));
}

function rememberProvider(provider?: WalletProvider) {
  if (provider && !announcedProviders.includes(provider)) announcedProviders.push(provider);
}

export function initEip6963ProviderDiscovery(source?: unknown) {
  const walletWindow = asWalletWindow(source);
  if (!walletWindow || eip6963Windows.has(walletWindow)) return;
  eip6963Windows.add(walletWindow);
  walletWindow.addEventListener("eip6963:announceProvider", ((event: CustomEvent<Eip6963ProviderDetail>) => {
    rememberProvider(event.detail?.provider);
  }) as EventListener);
}

export async function requestEip6963Providers(source?: unknown) {
  const walletWindow = asWalletWindow(source);
  if (!walletWindow) return;
  initEip6963ProviderDiscovery(walletWindow);
  walletWindow.dispatchEvent(new Event("eip6963:requestProvider"));
  await new Promise((resolve) => setTimeout(resolve, 80));
}

export function findWalletProvider(kind: WalletKind, source?: unknown) {
  const walletWindow = asWalletWindow(source);
  if (!walletWindow) return undefined;
  initEip6963ProviderDiscovery(walletWindow);

  const matches = kind === "okx" ? isOkxProvider : isMetaMaskProvider;
  const ethereum = walletWindow.ethereum;
  const providers = ethereum?.providers ?? [];

  if (kind === "okx") {
    const direct = walletWindow.okxwallet?.ethereum ?? walletWindow.okxwallet ?? walletWindow.okxWallet?.ethereum ?? walletWindow.okxWallet;
    if (isOkxProvider(direct)) return direct;
  }

  const fromArray = providers.find(matches);
  if (fromArray) return fromArray;

  const fromAnnounce = announcedProviders.find(matches);
  if (fromAnnounce) return fromAnnounce;

  if (matches(ethereum)) return ethereum;
  return undefined;
}
