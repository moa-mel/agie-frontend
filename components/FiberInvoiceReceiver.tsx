"use client";

import { useState } from "react";

/** External receiver invoice entry; no wallet SDK or authentication. */
type Props = {
  amount: number;
  label: string;
  onInvoice: (value: string) => Promise<void>;
  walletId?: string;
};

export default function FiberInvoiceReceiver({ amount, label, onInvoice }: Props) {
  const [invoice, setInvoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const value = invoice.trim();
      if (!value.startsWith("fibt")) throw new Error("Provide a Fiber testnet invoice (fibt…).");
      await onInvoice(value);
      setDone(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="min-w-0 space-y-3 rounded-2xl border border-[#e1eadc] bg-[#f5faf2] p-5">
      <p className="font-bold">{label}</p>
      <p className="text-xs text-[#627865]">{amount.toLocaleString()} shannons · Fiber testnet</p>
      <p className="text-sm leading-6 text-[#627865]">
        Create a fresh invoice for the exact amount in a separate receiving Fiber node or wallet and paste it here. Agie queues the payment without accessing your private key.
      </p>
      <label className="label-a" htmlFor="receiving-invoice">External receiving invoice</label>
      <textarea
        id="receiving-invoice"
        className="input-a min-h-24 w-full break-all"
        required
        value={invoice}
        onChange={(event) => setInvoice(event.target.value)}
        placeholder="fibt…"
      />
      <button disabled={busy || done} className="btn-a w-full" type="submit">
        {busy ? "Submitting…" : done ? "Transfer queued" : "Submit receiving invoice"}
      </button>
      {error && <p role="alert" className="break-all text-sm text-red-700">{error}</p>}
    </form>
  );
}

