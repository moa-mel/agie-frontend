"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
const FiberCheckout = dynamic(() => import("../../components/FiberCheckout"), { ssr: false });
export default function FiberPage() {
  const [open, setOpen] = useState(false);
  return <main className="min-h-screen bg-[#f8faf5]">
    <header className="container-a flex h-24 items-center justify-between"><Link href="/" className="text-3xl font-black tracking-[-.08em]">agie.</Link><Link href="/dashboard" className="btn-a btn-soft">Back to dashboard</Link></header>
    <div className="container-a max-w-5xl py-12"><p className="eyebrow">Fiber testnet checkout</p><h1 className="heading mt-4">Pay through Fiber<span className="text-[#72a86c]">.</span></h1>
      <p className="mt-5 max-w-2xl text-[#728779] leading-7">This page uses the community-maintained Fiber Pay React SDK in the browser, without requiring a Django-side FIBER_RPC URL. Start a browser node, connect channels and test invoices using the widget.</p>
      <div className="surface mt-8 p-6"><button className="btn-a" onClick={() => setOpen(x => !x)}>{open ? "Hide Fiber wallet" : "Launch Fiber testnet wallet"}</button>
        {open && <div className="mt-6"><FiberCheckout /></div>}
      </div>
      <div className="surface mt-6 p-6"><h2 className="text-lg font-bold">Important: sales verification</h2><p className="mt-3 text-sm leading-7 text-[#728779]">The standalone wallet widget does not automatically verify payment to an Agie merchant receipt. Fiber sales remain pending in Django. A trusted merchant receiver, invoice ownership binding, and server-side settlement verification must be connected before Fiber payments count toward credit or customer-confirmed sales.</p></div>
    </div>
  </main>;
}
