"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {QRCodeSVG} from "qrcode.react";
import {api,type Sale} from "../lib/api";

/** Receiver invoices come from the Agie testnet operator node, NOT from a client claim. */
export default function OperatorCheckout({initial}:{initial:Sale}) {
 const [sale,S]=useState(initial),[busy,B]=useState(false),[error,E]=useState("");
 useEffect(()=>{S(initial)},[initial]);
 const token=()=>localStorage.getItem("agie-token")||"";
 async function call(action:string){B(true);E("");try{
  if(action==="checkout") S(await api<Sale>(action,{id:sale.id},token()));
  else {const result=await api<{sale?:Sale;verified?:boolean;status?:string}>("payment",{id:sale.id},token());S(result.sale || await api<Sale>("receipt",{id:sale.id}));}
 }catch(err){E(String(err))}finally{B(false)}}
 return <section className="mt-6 rounded-3xl border border-[#dfe9dc] bg-[#f1f7ee] p-5 space-y-4 min-w-0">
  <h3 className="font-bold text-lg">Fiber sale checkout</h3>
  <p className="text-sm text-[#647a69]">A receiver-verified invoice for sale <code className="break-all">{sale.id.slice(0,10)}</code>. Amount: {sale.amount.toLocaleString()} shannons.</p>
  {!sale.invoice?<><button disabled={busy} onClick={()=>call("checkout")} className="btn-a w-full">{busy?"Creating…":"Create secure Fiber invoice"}</button><p className="text-xs text-[#728476]">This requires an operator Fiber node in Django configuration. It does not expose RPC credentials to customers.</p></>:<>
   <div className="w-fit mx-auto rounded-2xl bg-white p-4"><QRCodeSVG value={sale.invoice} size={176}/></div>
   <p className="rounded-xl bg-white p-3 text-xs break-all">{sale.invoice}</p>
   <button className="btn-a btn-soft w-full" onClick={()=>navigator.clipboard.writeText(sale.invoice||"")}>Copy invoice</button>
   <Link className="block text-center underline text-sm" href={`/receipt/${sale.id}`}>Open customer checkout</Link>
   <div className="flex justify-between text-sm"><span>Status</span><b>{sale.paid?"Verified paid":sale.payment_status||"Awaiting payment"}</b></div>
   <button disabled={busy||sale.paid} className="btn-a w-full" onClick={()=>call("payment")}>Verify receiver settlement</button>
  </>}
  {error&&<p role="alert" className="text-sm text-red-700 break-words">{error}</p>}
 </section>
}

