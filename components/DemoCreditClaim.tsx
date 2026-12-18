"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../lib/api";

type DemoCreditStatus = {
  enabled: boolean;
  claimed: boolean;
  claim_amount_shannons: string;
  claimed_amount_shannons: string;
  available_shannons: string;
  workspace_id: string;
};

function formatCkb(value: string) {
  const amount = BigInt(value);
  const whole = amount / 100000000n;
  const fraction = (amount % 100000000n)
    .toString()
    .padStart(8, "0")
    .replace(/0+$/, "")
    .padEnd(2, "0");

  return `${whole.toLocaleString()}.${fraction} CKB`;
}

export default function DemoCreditClaim({
  onClaim,
}: {
  onClaim?: () => Promise<unknown>;
}) {
  const [data, setData] =
    useState<DemoCreditStatus | null>(null);

  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  const token = () =>
    localStorage.getItem("agie-token") || "";

  useEffect(() => {
    if (busy) return;

    let active = true;
    let pending = false;

    async function load() {
      if (pending) return;
      pending = true;

      try {
        const result = await api<DemoCreditStatus>(
          "demo_credit_status",
          {},
          token()
        );

        if (active) {
          setData(result);
          setLoadError("");
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Unable to load testnet credit."
          );
        }
      } finally {
        pending = false;
      }
    }

    void load();

    const interval = setInterval(load, 10000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [busy]);

  async function claimCredit(event: FormEvent) {
    event.preventDefault();

    if (
      !data?.enabled ||
      data.claimed ||
      busy ||
      !code.trim()
    ) {
      return;
    }

    try {
      setBusy(true);
      setError("");

      const result = await api<DemoCreditStatus>(
        "claim_demo_credit",
        { code: code.trim() },
        token()
      );

      setData(result);
      setCode("");

      // The grant is already committed.
      // A dashboard refresh failure must not be treated
      // as a failed grant.
      if (onClaim) {
        await onClaim().catch(() => {
          setLoadError(
            "Credit claimed. Refresh your dashboard."
          );
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to claim testnet credit."
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyWorkspace() {
    if (!data) return;

    try {
      await navigator.clipboard.writeText(
        data.workspace_id
      );

      setCopied(true);
    } catch {
      setError("Copy unavailable. Select the ID manually.");
    }
  }

  if (!data) {
    return (
      <section className="surface p-6">
        <p className="text-sm muted">
          {loadError || "Loading testnet credit..."}
        </p>
      </section>
    );
  }

  return (
    <section className="surface p-6 md:p-8 space-y-6">

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">
            Testnet credit
          </h2>
          <p className="muted text-sm mt-2">
            Fund purchases and loans using CKB backed
            by Agie's Fiber testnet infrastructure.
          </p>
        </div>

        {data.claimed && (
          <span className="chip">
            Credit claimed
          </span>
        )}
      </div>

      <div className="rounded-[24px] bg-[#24583f] p-6 text-white">
        <p className="text-sm text-[#c4e1ca]">
          Available spending balance
        </p>

        <p className="mt-3 text-3xl font-bold">
          {formatCkb(data.available_shannons)}
        </p>

        <p className="mt-3 text-xs text-[#c4e1ca]">
          Managed testnet credit · Not directly withdrawable
        </p>
      </div>

      <div className="rounded-xl border border-[#dbe7d7] p-4">
        <p className="text-xs font-bold muted mb-2">
          Workspace ID
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <code className="text-xs break-all">
            {data.workspace_id}
          </code>

          <button
            type="button"
            className="btn-a btn-soft"
            onClick={copyWorkspace}
          >
            {copied ? "Copied" : "Copy ID"}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {loadError && (
        <p
          role="status"
          className="text-sm text-amber-800"
        >
          {loadError}
        </p>
      )}

      {data.claimed ? (
        <div className="rounded-xl bg-[#eff7e9] p-4">
          <p className="font-bold text-[#24583f]">
            {formatCkb(data.claimed_amount_shannons)}
            {" successfully claimed"}
          </p>

          <p className="text-sm muted mt-2">
            Your demonstration credit is available
            for eligible Fiber payments.
          </p>
        </div>
      ) : data.enabled ? (
        <form
          onSubmit={claimCredit}
          className="space-y-4"
        >
          <p className="font-semibold">
            Claim {formatCkb(data.claim_amount_shannons)}
            {" in testnet spending credit"}
          </p>

          <label className="label-a">
            Demo access code
            <input
              type="password"
              autoComplete="off"
              maxLength={128}
              required
              className="input-a mt-2"
              placeholder="Enter your demo access code"
              value={code}
              onChange={(event) =>
                setCode(event.target.value)
              }
            />
          </label>

          <button
            type="submit"
            className="btn-a w-full"
            disabled={busy || !code.trim()}
          >
            {busy
              ? "Provisioning credit..."
              : `Claim ${formatCkb(
                  data.claim_amount_shannons
                )}`}
          </button>

          <p className="text-xs muted">
            One claim per workspace. Subject to
            available testnet channel liquidity.
          </p>
        </form>
      ) : (
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Testnet credit is currently unavailable.
        </p>
      )}
    </section>
  );
}