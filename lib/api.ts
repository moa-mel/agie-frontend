export const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
export type UserRole = 'merchant'|'lender';
export type AnchorStatus = 'awaiting_signature'|'awaiting_payment'|'ineligible'|'queued'|'pending'|'committed'|'needs_attention';
export type Sale = {id:string;merchant:string;amount:number;description:string;method:'cash'|'fiber';created:string;commitment:string;signature?:string;anchor?:string;anchor_pending?:string;anchor_status?:AnchorStatus;anchor_tx?:string|null;anchor_commitment?:string|null;invoice?:string;payment_hash?:string;paid?:boolean;payout_hash?:string;payout_status?:string;payment_status?:string;payment_verification?:string;receiver_pubkey?:string};
export type Loan = {id:string;merchant:string;amount:number;purpose:string;status:string;rate:number;repaid:number;allocations:{sale:string;due:number;status:string}[];mandate?:boolean;deposit_invoice?:string;disbursement_hash?:string;borrower_invoice?:string;lender?:string};
export type Merchant = {id:string;name:string;score:number;count:number;volume:number;borrowing_limit?:number;settled_fiber_volume?:number};
export type Dashboard = {user:{name:string;role:UserRole};sales:Sale[];loans:Loan[];merchants:Merchant[];credit:{score:number;count:number;volume:number}};
export async function api<T>(action:string,payload:Record<string,unknown>={},token?:string):Promise<T>{
 const r=await fetch(`${base}/${action}/`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(payload),cache:'no-store'});
 const j=await r.json().catch(()=>({error:'Invalid API response'}));if(!r.ok)throw new Error(j.error||`Request failed (${r.status})`);return j as T;
}
export const displayAmount=(n:number)=>Number(n).toLocaleString('en-US')+' shannons';
export const truncate=(s:string,n=10)=>s.length>n?s.slice(0,n)+'…':s;
export const b64=(b:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(b)));