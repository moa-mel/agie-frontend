
"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

const FiberCheckout = dynamic(
  () => import("../../components/FiberCheckout"),
  { ssr: false }
);

const AgieWallet = dynamic(
  () => import("../../components/AgieWallet"),
  { ssr: false }
);

export default function FiberPage() {
  const [wallet, setWallet] = useState<
    "keyway" | "fiber"
  >("keyway");

  return (
    <main className="min-h-screen bg-[#f8faf5]">
      <div className="mx-auto max-w-5xl px-6 py-12">

        <Link href="/dashboard">
          Back to dashboard
        </Link>

        <h1 className="mt-8 text-4xl font-bold">
          Agie Wallet
        </h1>

        <p className="mt-3 text-gray-600">
          Connect your wallet to use CKB and Fiber.
        </p>

        <div className="mt-8 flex gap-3">
          <button
            onClick={() => setWallet("keyway")}
            className="rounded-xl bg-green-700 px-5 py-3 text-white"
          >
            CKB KeyWay
          </button>

          <button
            onClick={() => setWallet("fiber")}
            className="rounded-xl bg-gray-800 px-5 py-3 text-white"
          >
            Fiber Pay
          </button>
        </div>

        <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          {wallet === "keyway"
            ? <AgieWallet />
            : <FiberCheckout />}
        </div>

      </div>
    </main>
  );
}
