"use client";
import Link from "next/link";
import {useState,useEffect} from "react";
import {api,type Dashboard} from "../../../lib/api";
export default function Statements(){
 const [data,D]=useState<Dashboard|null>(null),[error,E]=useState("");
 useEffect(()=>{const token=localStorage.getItem("agie-token")||"";if(token)api<Dashboard>("dashboard",{},token).then(D).catch(x=>E(String(x)));else E("Please register a workspace first")},[]);
 function download(){if(!data)return;
  const rows=[['Receipt ID','Date','Description','Amount (shannons)','Payment method','Fiber paid','Customer signed','CKB anchored','Payout settled'],
  ...data.sales.map(s=>[s.id,s.created,s.description,String(s.amount),s.method,String(Boolean(s.paid)),String(Boolean(s.signature)),String(Boolean(s.anchor)),String(s.payout_status==='settled')])];
  const csv=rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='agie-sales-statement.csv';a.click();URL.revokeObjectURL(url);
 }
 return <main className="dash-bg"><div className="container-a py-12"><Link href="/dashboard" className="eyebrow">← Dashboard</Link><h1 className="heading mt-5">Business statements<span className="text-[#78a970]">.</span></h1><p className="muted mt-4 max-w-xl leading-7">Export receipts, verified Fiber settlements, signatures, on-chain anchors and payout status. Payment evidence categories remain separate.</p>{error&&<p className="mt-5 text-red-700">{error}</p>}{data&&<div className="surface mt-8 p-8 max-w-xl"><h2 className="font-bold text-2xl">{data.sales.length} receipts</h2><button className="btn-a mt-6" onClick={download}>Download CSV ↓</button></div>}</div></main>
}
