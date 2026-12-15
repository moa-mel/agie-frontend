"use client";
import {useState} from "react";
import dynamic from "next/dynamic";
import {api,type Sale,type Loan,displayAmount} from "../lib/api";
const Receiver=dynamic(()=>import("./FiberInvoiceReceiver"),{ssr:false});
export default function SalePayout({sale,loans}:{sale:Sale;loans:Loan[]}){
 const [status,S]=useState(""),[error,E]=useState("");
 const owed=loans.flatMap(l=>l.allocations||[]).filter(a=>a.sale===sale.id).reduce((n,a)=>n+a.due,0);
 const net=sale.amount-owed;
 const token=()=>localStorage.getItem("agie-token")||"";
 async function send(invoice:string){try{await api("payout",{id:sale.id,invoice},token());S("Payout submitted; check settlement shortly")}catch(e){E(String(e));throw e}}
 async function verify(){try{const r=await api<{settled:boolean;status:string}>("verify_payout",{id:sale.id},token());S(r.settled?"Payout verified settled":r.status)}catch(e){E(String(e))}}
 if(!sale.paid||sale.payment_verification!=="receiver_rpc")return null;
 return <div className="mt-4 rounded-2xl border border-[#deebd9] bg-white p-5 space-y-3">
  <h3 className="font-bold">Sale proceeds and repayment</h3>
  <div className="text-sm">Gross: {displayAmount(sale.amount)} · Retained for loan: {displayAmount(owed)} · Available payout: <b>{displayAmount(net)}</b></div>
  {net>0&&!sale.payout_hash&&<Receiver amount={net} label="Merchant proceeds payout" onInvoice={send} walletId="agie-merchant-receiver"/>}
  {sale.payout_hash&&<button className="btn-a btn-soft" onClick={verify}>Verify payout status</button>}
  <p className="text-xs text-[#68816b]">Status: {sale.payout_status||"Not sent"}. Payout must settle before being considered received.</p>
  {status&&<p className="text-sm text-[#276e42]">{status}</p>}{error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
 </div>
}
