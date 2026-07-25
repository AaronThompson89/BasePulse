"use client";

import { useMemo, useState } from "react";
import { Archive, CheckCircle2, Heart, Radio, Send, Signal, Sparkles } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { concatHex, encodeFunctionData, zeroAddress, type Address } from "viem";
import {
  useAccount,
  useChainId,
  usePublicClient,
  useReadContract,
  useReadContracts,
  useSendTransaction,
  useSwitchChain,
} from "wagmi";
import { basePulseAbi } from "@/lib/basePulseAbi";
import { attributionDataSuffix } from "@/lib/wagmi";
import { attributionVersion, builderCode, chainId, contractAddress, dataSuffix, referrerFromSearch, shortAddress } from "@/lib/env";
import { WalletButtons } from "@/components/WalletButtons";
import { normalizePulse, normalizeUserStats, safeBigInt, type NormalizedPulse } from "@/lib/normalizeOnchain";

const statuses = ["building", "learning", "shipping", "exploring"] as const;
const feedSize = 12;

function normalizeError(error: unknown) {
  const message = error instanceof Error ? error.message : "Transaction failed";
  if (/user rejected|rejected request|denied/i.test(message)) return "Transaction was cancelled by the user";
  if (/revert|execution reverted/i.test(message)) return "Transaction failed or reverted";
  return message.split("\n")[0] || "Transaction failed";
}

function PulseCard({
  id,
  pulse,
  connected,
  current,
  busy,
  onLike,
  onConfirm,
  onArchive,
}: {
  id: bigint;
  pulse: NormalizedPulse;
  connected: boolean;
  current?: Address;
  busy: boolean;
  onLike: (id: bigint) => void;
  onConfirm: (id: bigint) => void;
  onArchive: (id: bigint, archived: boolean) => void;
}) {
  const isMine = current?.toLowerCase() === pulse.author.toLowerCase();
  const timestampMs = pulse.timestamp > 0n && pulse.timestamp <= 8_640_000_000n ? Number(pulse.timestamp) * 1000 : 0;

  return (
    <article className={`signal-card rounded-md p-4 ${pulse.archived ? "opacity-55" : ""}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="pulse-dot h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-300" />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-cyan-50">{shortAddress(pulse.author)}</div>
            <div className="text-[11px] uppercase tracking-normal text-cyan-200/55">
              {timestampMs ? formatDistanceToNow(timestampMs, { addSuffix: true }) : "live"}
            </div>
          </div>
        </div>
        <span className="rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-xs text-emerald-100">
          {statuses[pulse.statusType] ?? "online"}
        </span>
      </div>
      <p className="mb-4 break-words text-[15px] leading-6 text-slate-100">{pulse.text}</p>
      <div className="flex items-center gap-2">
        <button
          className="flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 text-xs text-cyan-50 transition hover:bg-white/10"
          disabled={!connected || busy}
          onClick={() => onLike(id)}
          title="Like pulse"
        >
          <Heart size={15} />
          {pulse.likes.toString()}
        </button>
        <button
          className="flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 text-xs text-cyan-50 transition hover:bg-white/10"
          disabled={!connected || busy}
          onClick={() => onConfirm(id)}
          title="Confirm pulse"
        >
          <CheckCircle2 size={15} />
          {pulse.confirms.toString()}
        </button>
        {isMine ? (
          <button
            className="ml-auto flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 text-xs text-cyan-50 transition hover:bg-white/10"
            disabled={!connected || busy}
            onClick={() => onArchive(id, !pulse.archived)}
            title="Archive pulse"
          >
            <Archive size={15} />
            {pulse.archived ? "Restore" : "Archive"}
          </button>
        ) : null}
      </div>
    </article>
  );
}

export default function Home() {
  const { address, isConnected } = useAccount();
  const activeChainId = useChainId();
  const publicClient = usePublicClient();
  const { switchChainAsync } = useSwitchChain();
  const { sendTransactionAsync } = useSendTransaction();
  const [text, setText] = useState("");
  const [statusType, setStatusType] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [referrer] = useState<Address>(() => {
    if (typeof window === "undefined") return zeroAddress;
    return referrerFromSearch(new URLSearchParams(window.location.search));
  });
  const [postedOnce, setPostedOnce] = useState(false);

  const enabled = Boolean(contractAddress);
  const common = {
    address: contractAddress,
    abi: basePulseAbi,
  } as const;

  function configuredAddress() {
    if (!contractAddress) throw new Error("Contract address is missing");
    return contractAddress;
  }

  const totalRead = useReadContract({
    ...common,
    functionName: "totalPulses",
    query: { enabled },
  });

  const userRead = useReadContract({
    ...common,
    functionName: "getUser",
    args: address ? [address] : undefined,
    query: { enabled: enabled && Boolean(address) },
  });

  const total = safeBigInt(totalRead.data);
  const pulseIds = useMemo(() => {
    const ids: bigint[] = [];
    for (let id = total; id > 0n && ids.length < feedSize; id--) ids.push(id);
    return ids;
  }, [total]);

  const pulseReads = useReadContracts({
    contracts: pulseIds.map((id) => ({
      ...common,
      functionName: "getPulse",
      args: [id],
    })),
    query: { enabled: enabled && pulseIds.length > 0 },
  });

  const pulses = pulseIds
    .map((id, index) => ({
      id,
      pulse: normalizePulse(pulseReads.data?.[index]?.result),
    }))
    .filter((item): item is { id: bigint; pulse: NormalizedPulse } => Boolean(item.pulse));

  const userStats = normalizeUserStats(userRead.data);
  const contractProblem = contractAddress ? "" : "Contract address is missing. Add NEXT_PUBLIC_CONTRACT_ADDRESS to enable onchain reads and writes.";
  const networkProblem = isConnected && activeChainId !== chainId ? `Wrong network. Switch to Base (${chainId}).` : "";
  const primaryLabel = !isConnected
    ? "Connect Wallet"
    : !text.trim()
      ? "Write Status"
      : busy
        ? "Broadcasting..."
        : postedOnce
          ? "Post Again"
          : "Post Pulse";

  async function refresh() {
    const results = await Promise.allSettled([totalRead.refetch(), userRead.refetch(), pulseReads.refetch()]);
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") setError(normalizeError(failed.reason));
  }

  async function ensureReady() {
    setError("");
    if (!contractAddress) throw new Error("Contract address is missing");
    if (!isConnected) throw new Error("Connect a wallet first");
    if (activeChainId !== chainId) await switchChainAsync({ chainId });
    if (!publicClient) throw new Error("Network client is unavailable");
  }

  async function sendAttributedCall({
    functionName,
    args,
  }:
    | { functionName: "postPulse"; args: readonly [string, number, Address] }
    | { functionName: "likePulse"; args: readonly [bigint] }
    | { functionName: "confirmPulse"; args: readonly [bigint] }
    | { functionName: "archivePulse"; args: readonly [bigint, boolean] }) {
    const callData = encodeFunctionData({
      abi: basePulseAbi,
      functionName,
      args,
    });
    const data = concatHex([callData, attributionDataSuffix]);
    return sendTransactionAsync({
      to: configuredAddress(),
      data,
      value: 0n,
    });
  }

  async function runWrite(action: () => Promise<`0x${string}`>, success: string) {
    try {
      setBusy(true);
      setNotice("");
      await ensureReady();
      const hash = await action();
      await publicClient!.waitForTransactionReceipt({ hash });
      setNotice(success);
      await refresh();
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setBusy(false);
    }
  }

  async function postPulse() {
    if (!text.trim()) {
      setError("Status text cannot be empty");
      return;
    }
    if (text.trim().length > 180) {
      setError("Status text must be 180 characters or fewer");
      return;
    }
    await runWrite(
      () =>
        sendAttributedCall({
          functionName: "postPulse",
          args: [text.trim(), statusType, referrer],
        }),
      "Pulse broadcasted"
    );
    setPostedOnce(true);
    setText("");
  }

  function likePulse(id: bigint) {
    void runWrite(
      () =>
        sendAttributedCall({
          functionName: "likePulse",
          args: [id],
        }),
      "Like signal sent"
    );
  }

  function confirmPulse(id: bigint) {
    void runWrite(
      () =>
        sendAttributedCall({
          functionName: "confirmPulse",
          args: [id],
        }),
      "Confirm signal sent"
    );
  }

  function archivePulse(id: bigint, archived: boolean) {
    void runWrite(
      () =>
        sendAttributedCall({
          functionName: "archivePulse",
          args: [id, archived],
        }),
      archived ? "Pulse archived" : "Pulse restored"
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden pb-24">
      <div className="wave-line pointer-events-none absolute inset-x-0 top-0 h-80 opacity-60" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-4 sm:px-6 lg:px-8">
        <header className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-md border border-cyan-300/20 bg-cyan-300/10">
              <Signal size={19} className="text-cyan-200" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">BasePulse</h1>
              <p className="text-xs text-cyan-200/65">Broadcast status on Base.</p>
            </div>
          </div>
          <WalletButtons onError={setError} />
        </header>

        <section id="post" className="mb-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="signal-card rounded-md p-4">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-normal text-emerald-200/70">Live broadcast</p>
                <h2 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Broadcast your status on Base.</h2>
                <p className="mt-2 text-sm text-slate-300">Share what you are building now.</p>
              </div>
              <span className="flex items-center gap-1 rounded-md border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-xs text-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                live
              </span>
            </div>

            <textarea
              className="min-h-28 w-full resize-none rounded-md border border-cyan-200/15 bg-black/20 p-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-200/45"
              maxLength={180}
              placeholder="Transmit a short status..."
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-3">
              <select
                className="rounded-md border border-cyan-200/15 bg-slate-950 px-3 py-3 text-sm text-cyan-50 outline-none"
                value={statusType}
                onChange={(event) => setStatusType(Number(event.target.value))}
              >
                {statuses.map((status, index) => (
                  <option key={status} value={index}>
                    {status}
                  </option>
                ))}
              </select>
              <span className="self-center text-xs text-slate-400">{text.length}/180</span>
            </div>
            <button
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-cyan-300 px-4 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              disabled={!isConnected || busy || !text.trim() || Boolean(contractProblem)}
              onClick={postPulse}
            >
              <Send size={17} />
              {primaryLabel}
            </button>
          </div>

          <aside id="signals" className="grid gap-3">
            <div className="signal-card rounded-md p-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles size={16} className="text-emerald-200" />
                My Signals
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["My Pulses", userStats.posts.toString()],
                  ["Likes", userStats.likes.toString()],
                  ["Confirms", userStats.confirms.toString()],
                  ["Reward Points", userStats.points.toString()],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-white/10 bg-white/[0.04] p-3">
                    <div className="text-xl font-bold text-white">{value}</div>
                    <div className="text-xs text-slate-400">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="signal-card rounded-md p-4 text-sm">
              <h2 className="mb-3 font-semibold text-white">Contract Info</h2>
              <dl className="space-y-2 text-xs text-slate-300">
                <div className="flex justify-between gap-3">
                  <dt>Contract address</dt>
                  <dd className="truncate text-cyan-100">{contractAddress ?? "Not configured"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Network</dt>
                  <dd>Base</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Chain ID</dt>
                  <dd>{chainId}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Attribution status</dt>
                  <dd className={dataSuffix === "0x" ? "text-amber-200" : "text-emerald-200"}>
                    {dataSuffix === "0x" ? "Pending" : `suffix enabled · ${attributionVersion}`}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>dataSuffix tail</dt>
                  <dd className="truncate text-cyan-100">{dataSuffix === "0x" ? "Not set" : dataSuffix.slice(-12)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Builder Code</dt>
                  <dd className="truncate text-cyan-100">{builderCode}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </section>

        {(error || notice || contractProblem || networkProblem || totalRead.error || pulseReads.error) && (
          <section className="mb-4 rounded-md border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-50">
            {error || notice || contractProblem || networkProblem || totalRead.error?.message || pulseReads.error?.message}
          </section>
        )}

        <section id="feed" className="flex-1">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Radio size={17} className="text-cyan-200" />
              Pulse Feed
            </h2>
            <span className="rounded-md border border-cyan-200/15 bg-cyan-200/10 px-2 py-1 text-xs text-cyan-100">{total.toString()} total</span>
          </div>
          <div className="grid gap-3">
            {pulses.length ? (
              pulses.map(({ id, pulse }) => (
                <PulseCard
                  key={id.toString()}
                  id={id}
                  pulse={pulse}
                  connected={isConnected}
                  current={address}
                  busy={busy}
                  onLike={likePulse}
                  onConfirm={confirmPulse}
                  onArchive={archivePulse}
                />
              ))
            ) : (
              <div className="signal-card rounded-md p-6 text-center text-sm text-slate-300">
                No pulses received yet. The channel is open.
              </div>
            )}
          </div>
        </section>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-white/10 bg-slate-950/90 px-3 py-2 backdrop-blur">
        <div className="mx-auto grid max-w-5xl grid-cols-4 gap-2 text-xs text-cyan-100">
          {[
            ["Post", "#post"],
            ["Feed", "#feed"],
            ["Signals", "#signals"],
            ["Invite", address ? `?ref=${address}` : "#"],
          ].map(([label, href]) => (
            <a key={label} className="rounded-md px-3 py-2 text-center transition hover:bg-white/10" href={href}>
              {label}
            </a>
          ))}
        </div>
      </nav>
    </main>
  );
}
