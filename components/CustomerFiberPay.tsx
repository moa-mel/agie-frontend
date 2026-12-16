"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

/** Displays a real operator-issued invoice without requiring a browser-node SDK. */
export default function CustomerFiberPay({ invoice }: { invoice: string }) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(invoice);
      setMessage("Invoice copied. Open a funded Fiber testnet wallet to pay it.");
    } catch {
      setMessage("Copy is unavailable; select the invoice text instead.");
    }
  }

  return (
    <section className="mt-6 min-w-0 space-y-4 rounded-2xl border border-[#dde9d8] bg-[#f4f8ee] p-5">
      <h3 className="text-lg font-bold">Pay this Fiber invoice</h3>
      <p className="text-sm text-[#647d69]">
        Scan the QR code with a separately funded Fiber testnet wallet. The merchant
        does not need to run a browser node or connect KeyWay.
      </p>
      <div className="mx-auto w-fit rounded-2xl bg-white p-4">
        <QRCodeSVG value={invoice} size={180} />
      </div>
      <p className="break-all rounded-xl bg-white p-3 text-xs">{invoice}</p>
      <button type="button" onClick={copy} className="btn-a w-full">
        Copy Fiber invoice
      </button>
      {message && <p role="status" className="text-xs text-green-800">{message}</p>}
      <p className="text-xs text-amber-900">
        Payment is not confirmed by this page. The merchant must use Agie’s
        “Verify receiver settlement” action; only server-verified payments count.
      </p>
    </section>
  );
}
