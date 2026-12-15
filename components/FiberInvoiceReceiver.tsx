"use client";
import {useState} from "react";
import {ConnectButton,useFiberNode} from "@fiber-pay/react";
import {QRCodeSVG} from "qrcode.react";

type Props={amount:number;label:string;onInvoice:(value:string)=>Promise<void>;walletId?:string};
type Invoice={invoice_address:string};
/** Create a borrower-owned invoice to receive a disbursement or merchant net proceeds. */
export default function FiberInvoiceReceiver({amount,label,onInvoice,walletId="agie-merchant-receiver"}:Props){
 const [password,P]=useState(""),[invoice,I]=useState(""),[error,E]=useState(""),[busy,B]=useState(false);
 const fiber=useFiberNode({network:"testnet",walletId});
 async function create(){if(!fiber.node){E("Connect a receiver wallet first");return}B(true);E("");try{
  const result=await fiber.node.newInvoice({amount:"0x"+BigInt(amount).toString(16),currency:"Fibt",description:label}) as Invoice;
  if(!result.invoice_address) throw Error("No invoice returned");
  I(result.invoice_address);
  await onInvoice(result.invoice_address);
 }catch(e){E(String(e))}finally{B(false)}}
 return <div className="space-y-3 rounded-2xl border border-[#e1eadc] bg-[#f5faf2] p-5 min-w-0">
  <p className="font-bold">{label}</p><p className="text-xs text-[#627865]">{amount.toLocaleString()} shannons · Fiber testnet</p>
  <label className="label-a">Receiving wallet password<input className="input-a mt-2" type="password" value={password} onChange={e=>P(e.target.value)} autoComplete="off"/></label>
  {password&&<ConnectButton fiber={fiber} strategy="password" password={password}/>}
  <button className="btn-a w-full" disabled={!fiber.node||busy} onClick={create}>{busy?"Preparing…":"Create invoice and submit"}</button>
  {invoice&&<><div className="mx-auto w-fit rounded-xl bg-white p-3"><QRCodeSVG value={invoice} size={145}/></div><p className="text-xs break-all">{invoice}</p></>}
  {error&&<p role="alert" className="break-all text-sm text-red-700">{error}</p>}
 </div>
}
