"use client";

import { LogOut, Radio } from "lucide-react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { coinbaseConnector, metaMaskConnector, okxConnector } from "@/lib/wagmi";
import { shortAddress } from "@/lib/env";
import { findWalletProvider, requestEip6963Providers } from "@/lib/walletProviders";

export function WalletButtons({ onError }: { onError: (message: string) => void }) {
  const { address, isConnected } = useAccount();
  const { connectAsync, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  async function connectWallet(kind: "okx" | "metamask" | "coinbase") {
    try {
      onError("");
      if (kind === "okx") {
        await requestEip6963Providers();
        if (!findWalletProvider("okx")) throw new Error("OKX Wallet not detected.");
        await connectAsync({ connector: okxConnector });
      }
      if (kind === "metamask") {
        await requestEip6963Providers();
        if (!findWalletProvider("metamask")) throw new Error("MetaMask not detected.");
        await connectAsync({ connector: metaMaskConnector });
      }
      if (kind === "coinbase") {
        await connectAsync({ connector: coinbaseConnector });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Wallet connection failed";
      onError(message.includes("rejected") ? "Wallet connection was rejected" : message);
    }
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-2">
        <div className="signal-card flex items-center gap-2 rounded-md px-3 py-2 text-xs text-cyan-100">
          <Radio size={15} className="text-emerald-300" />
          {shortAddress(address)}
        </div>
        <button
          className="rounded-md border border-white/10 bg-white/5 p-2 text-cyan-100 transition hover:bg-white/10"
          onClick={() => disconnect()}
          title="Disconnect"
        >
          <LogOut size={17} />
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      <button
        className="rounded-md border border-cyan-300/20 bg-cyan-300/10 px-2 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-300/15"
        disabled={isPending}
        onClick={() => connectWallet("okx")}
      >
        OKX Wallet
      </button>
      <button
        className="rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-300/15"
        disabled={isPending}
        onClick={() => connectWallet("metamask")}
      >
        MetaMask
      </button>
      <button
        className="rounded-md border border-blue-300/20 bg-blue-300/10 px-2 py-2 text-xs font-semibold text-blue-100 transition hover:bg-blue-300/15"
        disabled={isPending}
        onClick={() => connectWallet("coinbase")}
      >
        Coinbase
      </button>
    </div>
  );
}
