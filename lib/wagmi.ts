"use client";

import { QueryClient } from "@tanstack/react-query";
import { base } from "wagmi/chains";
import { cookieStorage, createConfig, createStorage, http } from "wagmi";
import { coinbaseWallet, injected } from "wagmi/connectors";
import { dataSuffix } from "@/lib/env";
import { findWalletProvider } from "@/lib/walletProviders";

type InjectedTarget = NonNullable<Parameters<typeof injected>[0]>["target"];

const okxTarget = {
  id: "okx",
  name: "OKX Wallet",
  provider(window?: unknown) {
    return findWalletProvider("okx", window) as never;
  },
} satisfies InjectedTarget;

const metaMaskTarget = {
  id: "metaMask",
  name: "MetaMask",
  provider(window?: unknown) {
    return findWalletProvider("metamask", window) as never;
  },
} satisfies InjectedTarget;

export const okxConnector = injected({ target: okxTarget });
export const metaMaskConnector = injected({ target: metaMaskTarget });
export const coinbaseConnector = coinbaseWallet({
  appName: "BasePulse",
  preference: { options: "eoaOnly" },
});

export const wagmiConfig = createConfig({
  chains: [base],
  connectors: [okxConnector, metaMaskConnector, coinbaseConnector],
  ssr: true,
  storage: createStorage({
    storage: cookieStorage,
  }),
  transports: {
    [base.id]: http(),
  },
});

export const queryClient = new QueryClient();
export const attributionDataSuffix = dataSuffix;
