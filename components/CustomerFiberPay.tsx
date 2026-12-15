"use client";
import { useState } from "react";
import {ConnectButton,useFiberNode,useFiberPayment} from "@fiber-pay/react";

export default function CustomerFiberPay({invoice}:{invoice:string}){
  const [password,setPassword] = useState("");
  const [result,setResult] = useState("");
  const [busy,setBusy] = useState(false);
  const fiber=useFiberNode({network:"testnet",walletId:"agie-customer-payer"});
  const payment=useFiberPayment(fiber.node,{network:"testnet"});
  async function pay(){
    setResult("");setBusy(true);
    try{
      const parsed=await payment.parseInvoice(invoice);
      if(!parsed?.invoice) throw Error("Invalid Fiber invoice");
      const outcome=await payment.payInvoice(invoice);
      setResult(`Wallet payment result: ${JSON.stringify(outcome)}. The merchant server must still independently verify settlement.`);
    }catch(e){setResult(e instanceof Error?e.message:String(e))}
    finally{setBusy(false)}
  }
  return <div className="mt-6 space-y-4 rounded-2xl border border-[#dde9d8] bg-[#f4f8ee] p-5 min-w-0">
    <h3 className="text-lg font-bold">Pay merchant via Fiber</h3>
    <p className="text-sm text-[#647d69]">Use a DIFFERENT funded Fiber wallet and payment channel. Never pay an invoice from its receiving wallet.</p>
    <label className="label-a">Customer wallet password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="input-a mt-2" autoComplete="off" placeholder="Customer wallet password"/></label>
    {password&&<ConnectButton fiber={fiber} strategy="password" password={password}/>}
    <button className="btn-a w-full" disabled={!fiber.node||busy} onClick={pay}>{busy?"Paying…":"Pay merchant invoice"}</button>
    {result&&<p role="status" className="text-xs break-all rounded-lg bg-white p-3">{result}</p>}
    <p className="text-xs text-amber-800">A wallet-reported success is not trusted server-side settlement evidence and does not immediately increase credit.</p>
  </div>
}
