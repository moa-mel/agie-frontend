'use client';
import Link from 'next/link';
import {useEffect,useState,useCallback} from 'react';
import {useRouter} from 'next/navigation';
import DemoCreditClaim from "../../components/DemoCreditClaim";
import {api,b64,displayExact,type CustomerDashboard,type Sale,type ManagedPayment} from '../../lib/api';
import {getCustomerIdentity} from '../../lib/customer-key';
import ReceiptAnchorStatus from '../../components/ReceiptAnchorStatus';

const token=()=>localStorage.getItem('agie-token')||'';
const ckb=(v:string)=>{const n=BigInt(v);return (n/100000000n).toLocaleString()+'.'+(n%100000000n).toString().padStart(8,'0').replace(/0+$/,'').padEnd(2,'0')+' CKB'};
const labels:Record<ManagedPayment['state'],string>={queued:'Reserved · queued',dispatching:'Sending',pending:'Awaiting verification',unknown:'Awaiting reconciliation',settled:'Both nodes verified',failed:'Failed · released',cancelled:'Cancelled · released'};
function purchaseId(value:string){
 const v=value.trim();let id=v;
 try{const u=new URL(v);const m=u.pathname.match(/^\/receipt\/([0-9a-f-]+)\/?$/i);if(!m)throw new Error('Invalid receipt');id=m[1]}catch{if(v.includes('/')){const m=v.match(/(?:^|\/)receipt\/([0-9a-f-]+)\/?$/i);if(!m)throw new Error('Enter a receipt link or receipt ID');id=m[1]}}
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))throw new Error('Enter a valid receipt link or receipt ID');return id
}
export default function CustomerPage(){
 const router=useRouter(),[data,D]=useState<CustomerDashboard|null>(null),[input,I]=useState(''),[error,E]=useState(''),[message,M]=useState(''),[busy,B]=useState(false);
 const refresh=useCallback(async()=>{const next=await api<CustomerDashboard>('customer_dashboard',{},token());D(next);return next},[]);
 useEffect(()=>{let alive=true,working=false;const q=new URLSearchParams(window.location.search);const requested=q.get('receipt')||localStorage.getItem('agie-pending-purchase')||'';
  if(!token()){router.replace('/onboard?role=customer'+(requested?'&receipt='+encodeURIComponent(requested):''));return}
  async function start(){try{await refresh();if(requested){await api('save_purchase',{id:purchaseId(requested)},token());localStorage.removeItem('agie-pending-purchase');window.history.replaceState(null,'','/customer');await refresh()}}catch(e){if(alive)E(String(e))}}
  void start();const timer=setInterval(async()=>{if(!alive||working)return;working=true;try{await refresh()}catch(e){if(alive)E(String(e))}finally{working=false}},5000);return()=>{alive=false;clearInterval(timer)}
 },[refresh,router]);
 async function act(fn:()=>Promise<unknown>,msg:string){B(true);E('');M('');try{await fn();M(msg);await refresh()}catch(e){E(String(e))}finally{B(false)}}
 async function add(e:React.FormEvent){e.preventDefault();await act(async()=>{await api('save_purchase',{id:purchaseId(input)},token());I('')},'Purchase added. Review its amount and description before paying.')}
 async function pay(s:Sale){if(!s.payment_hash||!Number.isSafeInteger(s.amount))return;if(!window.confirm('Reserve '+ckb(String(s.amount))+' of your managed testnet balance for this purchase?'))return;
  await act(()=>api('managed_pay',{id:s.id,amount:String(s.amount),payment_hash:s.payment_hash},token()),'Payment reserved. Agie will independently verify settlement.')}
 async function confirm(s:Sale){await act(async()=>{const k=await getCustomerIdentity();const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k.privateKey,new TextEncoder().encode(s.commitment));await api('confirm',{id:s.id,key:b64(await crypto.subtle.exportKey('spki',k.publicKey)),signature:b64(sig)},token())},'Receipt confirmed. CKB anchoring is automatic.')}
 return <main className="dash-bg min-h-screen"><header className="bg-white border-b border-[#e5eee0]"><div className="container-a flex flex-wrap items-center justify-between gap-4 py-5"><Link href="/" className="text-3xl font-black tracking-[-.08em]">agie<span className="text-[#78aa70]">.</span></Link><div className="flex flex-wrap gap-4 items-center"><Link href="/dashboard/account" className="text-sm font-semibold">Account recovery</Link><button className="text-sm font-bold" onClick={()=>{localStorage.removeItem('agie-token');router.push('/onboard')}}>Sign out</button></div></div></header>
 <div className="container-a max-w-5xl py-10 space-y-6"><header><p className="eyebrow">Customer · Fiber testnet</p><h1 className="heading mt-4">Your purchases<span className="text-[#78aa70]">.</span></h1><p className="muted mt-3">{data?.user.name||'Customer workspace'}</p></header>
 {error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 break-words">{error}</p>}{message&&<p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{message}</p>}
 {!data&&<div className="surface p-6"><p>Open this page from a customer workspace. Use a separate browser profile from your merchant or lender.</p><Link href="/onboard?role=customer" className="btn-a mt-4 inline-flex">Register customer</Link></div>}
 {data&&<><div className="grid gap-4 sm:grid-cols-3"><div className="rounded-[26px] bg-[#24583f] text-white p-6"><p className="text-sm text-[#c4e1ca]">Managed testnet spending</p><p className="mt-4 text-3xl font-bold break-words">{ckb(data.available_shannons)}</p><p className="mt-2 text-xs text-[#c4e1ca]">Operator-provisioned · not withdrawable</p></div><div className="surface p-6"><p className="eyebrow">Reserved payments</p><p className="mt-4 text-2xl font-bold">{ckb(data.reserved_shannons)}</p></div><div className="surface p-6"><p className="eyebrow">Confirmed receipts</p><p className="mt-4 text-2xl font-bold">{data.purchases.filter(s=>s.signature).length}</p></div></div>
 {!data.enabled&&<p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Managed payments are unavailable until the operator configures the funded payer node. You may still confirm cash receipts.</p>}
 <form onSubmit={add} className="surface p-6 space-y-3"><h2 className="text-xl font-bold">Add a purchase</h2><label className="label-a">Merchant receipt URL or receipt ID<input className="input-a mt-3" required value={input} onChange={e=>I(e.target.value)} placeholder="Paste the merchant's receipt link"/></label><button className="btn-a" disabled={busy}>Add purchase</button></form>
 <section className="space-y-4"><h2 className="text-xl font-bold">Purchase history</h2>{!data.purchases.length&&<p className="surface p-6 muted text-sm">Add a receipt link from your merchant to get started.</p>}
 {data.purchases.map(s=>{const j=data.payments.find(p=>p.kind==='purchase'&&p.target_id===s.id);const payable=s.method==='fiber'&&!s.paid&&!!s.invoice&&!!s.payment_hash&&!j&&Number.isSafeInteger(s.amount);const confirmable=!s.signature&&(s.method==='cash'||s.paid)&&(!j||['settled','failed','cancelled'].includes(j.state));
  return <article key={s.id} className="surface p-6 space-y-4"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold text-lg">{s.description}</h3><p className="text-sm muted">{s.method==='fiber'?'Fiber':'Cash'}</p></div><div className="text-right"><p className="font-bold">{displayExact(String(s.amount))}</p><span className="chip">{s.method==='cash'?'Cash attestation':s.paid?'Receiver verified':'Awaiting payment'}</span></div></div>
  {payable&&<button className="btn-a" disabled={busy||!data.enabled||BigInt(data.available_shannons)<BigInt(s.amount)} onClick={()=>pay(s)}>Pay {ckb(String(s.amount))}</button>}
  {s.method==='fiber'&&!s.paid&&!s.invoice&&<p className="text-sm muted">Ask the merchant to create the secure Fiber invoice.</p>}
  <DemoCreditClaim onClaim={refresh} />
  {payable&&data.enabled&&BigInt(data.available_shannons)<BigInt(s.amount)&&<p className="text-sm text-amber-800">Insufficient managed balance. Ask the operator to provision backed testnet credit.</p>}
  {j&&<div className="rounded-xl border p-4 text-sm space-y-2"><strong>{labels[j.state]}</strong><p className="muted">{j.note||'Waiting for background worker.'}</p><p className="text-xs break-all">{j.payment_hash}</p>{j.state==='queued'&&<button className="btn-a btn-soft" disabled={busy} onClick={()=>act(()=>api('cancel_managed',{id:j.id},token()),'Unsent payment cancelled')}>Cancel unsent payment</button>}{['failed','cancelled'].includes(j.state)&&!s.paid&&<p className="text-amber-800">If you want another managed attempt, ask the merchant for a new sale and invoice. Do not retry an uncertain payment.</p>}</div>}
  {confirmable&&<button className="btn-a btn-soft" disabled={busy} onClick={()=>confirm(s)}>Confirm receipt ✓</button>}{s.signature&&<p className="font-semibold text-green-800">✓ Receipt signature recorded</p>}
  <Link href={'/receipt/'+s.id} className="block text-sm font-semibold underline">Open receipt / external payment option</Link><ReceiptAnchorStatus sale={s}/></article>
 })}
 </section></>}
 <p className="text-xs muted">Testnet custody demo. Real Fiber settlement is independently checked, but the operator controls the payment node. The spending allotment is not a real bank balance or a personal wallet.</p></div></main>
}
