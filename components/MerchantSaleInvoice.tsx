"use client";
import { useState } from "react";
import { ConnectButton, useFiberNode } from "@fiber-pay/react";
import { api, type Sale } from "../lib/api";
import { QRCodeSVG } from "qrcode.react";

type InvoiceResult = { invoice_address: string };

export default function MerchantSaleInvoice({sale,onSaved}:{sale:Sale;onSaved:(updated:Sale)=>void}) {
  const [password,setPassword] = useState("");
  const [creating,setCreating] = useState(false);
  const [error,setError] = useState("");
  const fiber = useFiberNode({network:"testnet",walletId:"agie-merchant-receiver"});
  const invoice= sale.invoice || "";

  async function createInvoice(){
    if(!fiber.node) {setError("Connect the merchant Fiber wallet first.");return;}
    setCreating(true);setError("");
    try {
      // These are integer shannons, not whole CKB. Do not multiply by 10^8 again.
      const amount = BigInt(sale.amount);
      if(amount <= 0n) throw Error("Amount must be positive");
      const preimage = crypto.getRandomValues(new Uint8Array(32));
      const hex = "0x" + Array.from(preimage,b=>b.toString(16).padStart(2,"0")).join("");
      const result = await fiber.node.newInvoice({
        amount: "0x"+amount.toString(16), currency:"Fibt",
        description: `Agie sale ${sale.id}: ${sale.description.slice(0,75)}`,
        payment_preimage: hex as `0x${string}`,
      }) as InvoiceResult;
      if(!result.invoice_address) throw Error("Fiber returned no invoice address");
      const token = localStorage.getItem("agie-token") || "";
      const updated = await api<Sale>("invoice",{
        id:sale.id, invoice:result.invoice_address, pubkey: (await fiber.node.getNodeInfo()).pubkey,
      },token);
      onSaved(updated);
    } catch(e){setError(e instanceof Error?e.message:String(e));}
    finally {setCreating(false);}
  }
  return <section className="mt-6 space-y-4 rounded-2xl border border-[#dce8d7] bg-[#f5f9f1] p-5 min-w-0">
    <p className="text-sm font-semibold text-[#315e3c]">Fiber invoice for this sale</p>
    {!invoice?<>
      <p className="text-sm text-[#607765]">Connect the merchant receiver wallet to generate an invoice for exactly {sale.amount.toLocaleString()} shannons.</p>
      <label className="label-a">Merchant wallet password
        <input type="password" className="input-a mt-2" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="off" placeholder="Existing merchant wallet password"/>
      </label>
      {password && <ConnectButton fiber={fiber} strategy="password" password={password} />}
      <button className="btn-a w-full" disabled={!fiber.node||creating} onClick={createInvoice}>{creating?"Generating invoice…":"Create sale-specific Fiber invoice"}</button>
    </>:<>
      <div className="mx-auto w-fit max-w-full rounded-2xl bg-white p-3"><QRCodeSVG value={invoice} size={180}/></div>
      <p className="text-xs font-medium text-[#496650]">Invoice (testnet)</p>
      <p className="rounded-lg bg-white p-3 text-xs break-all whitespace-pre-wrap">{invoice}</p>
      <button className="btn-a w-full" onClick={()=>navigator.clipboard.writeText(invoice)}>Copy invoice</button>
      <p className="text-sm text-amber-800">Payment status: {sale.payment_status || "pending"}. This invoice has NOT been independently verified as paid by Django.</p>
      <a href={`/receipt/${sale.id}`} className="block text-center text-sm underline">Open customer receipt and payment page</a>
    </>}
    {error&&<p role="alert" className="text-sm text-red-700 break-words">{error}</p>}
  </section>;
}
