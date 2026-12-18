"use client";

import { useState } from "react";
import { Clipboard, Wallet } from "lucide-react";
import { fetchTrades } from "@/lib/mocks/pnl-mocks";
import { useEditorStore } from "@/lib/store";
import { TradeList } from "./TradeList";
import { VerifiedBadge } from "./VerifiedBadge";
import { Button } from "./ui/Button";
import { EmptyState } from "./ui/EmptyState";
import { Input } from "./ui/Input";
import { Skeleton } from "./ui/Skeleton";

const LAST_ADDRESS_KEY = "pnlanime-last-wallet";

export function WalletLookup() {
  const [address, setAddress] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return localStorage.getItem(LAST_ADDRESS_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const walletStatus = useEditorStore((s) => s.walletStatus);
  const walletError = useEditorStore((s) => s.walletError);
  const walletTrades = useEditorStore((s) => s.walletTrades);
  const selectedTradeId = useEditorStore((s) => s.selectedTradeId);
  const verifiedMeta = useEditorStore((s) => s.verifiedMeta);

  const setWalletState = useEditorStore((s) => s.setWalletState);
  const selectWalletTrade = useEditorStore((s) => s.selectWalletTrade);

  async function handleLoad() {
    const trimmed = address.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(LAST_ADDRESS_KEY, trimmed);
    } catch {
      // ignore
    }

    setWalletState("loading", null);
    try {
      const result = await fetchTrades(trimmed);
      if (result.providerUnavailable) {
        setWalletState(
          "unavailable",
          result.unavailableReason ||
            "Wallet history isn't available right now. Use a screenshot instead.",
          []
        );
        return;
      }
      if (result.trades.length === 0) {
        setWalletState("empty", null, []);
        return;
      }
      setWalletState("success", null, result.trades);
      selectWalletTrade(result.trades[0]!, trimmed);
    } catch (err) {
      setWalletState(
        "error",
        err instanceof Error
          ? err.message
          : "Couldn't load wallet trades. Try again."
      );
    }
  }

  async function handlePasteAddress() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setAddress(text.trim());
    } catch {
      // clipboard permission denied
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            id="wallet-address-input"
            label="Wallet address (0x... or Solana)"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="0x... or base58 address"
          />
        </div>
        <Button
          variant="icon"
          size="md"
          onClick={() => void handlePasteAddress()}
          aria-label="Paste address from clipboard"
        >
          <Clipboard className="w-4 h-4" strokeWidth={1.5} />
        </Button>
      </div>

      <Button
        variant="primary"
        className="w-full"
        disabled={!address.trim()}
        loading={walletStatus === "loading"}
        onClick={() => void handleLoad()}
      >
        Load trades
      </Button>

      {walletStatus === "loading" && (
        <div className="space-y-1.5" aria-live="polite">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      )}

      {walletStatus === "unavailable" && (
        <div className="p-3 rounded-[10px] bg-[#141414] border border-[#2E2E2E] text-xs text-[#A3A3A3]">
          {walletError}
        </div>
      )}

      {walletStatus === "error" && (
        <div
          role="alert"
          className="p-3 rounded-[10px] bg-[#141414] border border-[#F87171]/60 flex items-center justify-between gap-2"
        >
          <span className="text-xs text-[#F87171]">{walletError}</span>
          <Button variant="secondary" size="sm" onClick={() => void handleLoad()}>
            Retry
          </Button>
        </div>
      )}

      {walletStatus === "empty" && (
        <EmptyState
          icon={<Wallet className="w-5 h-5" strokeWidth={1.5} />}
          title="No closed trades found"
          description="Try another wallet address or paste a PnL screenshot above."
        />
      )}

      {walletStatus === "success" && walletTrades.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.04em] text-[#A3A3A3]">
              Sorted by ROI
            </span>
            <VerifiedBadge show={Boolean(verifiedMeta)} />
          </div>
          <TradeList
            trades={walletTrades}
            selectedId={selectedTradeId}
            onSelect={(t) => selectWalletTrade(t, address.trim())}
          />
        </div>
      )}
    </div>
  );
}
