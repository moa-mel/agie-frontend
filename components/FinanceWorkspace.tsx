"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import ManagedLoanFunding from "./ManagedLoanFunding";
import LoanRepaymentProgress, { LoanPortfolioSummary } from "./LoanRepaymentProgress";
import { formatCkb, formatShannons, loanStatusLabel } from "../lib/finance-display";
import { api, Dashboard, Loan } from "../lib/api";
import DemoCreditClaim from "./DemoCreditClaim";

const FiberInvoiceReceiver = dynamic(() => import("./FiberInvoiceReceiver"), { ssr: false });
const CustomerFiberPay = dynamic(() => import("./CustomerFiberPay"), { ssr: false });
type LoanResponse = { loan: Loan; paid?: boolean; settled?: boolean; status?: string };
export default function FinanceWorkspace() {
  const [data, D] = useState<Dashboard | null>(null), [error, E] = useState(""), [message, M] = useState(""), [busy, B] = useState(false);
  const [amount, A] = useState("100000000"), [purpose, P] = useState("Restock inventory"), [rate, R] = useState("10");
  const token = () => localStorage.getItem("agie-token") || "";
  async function refresh() { D(await api<Dashboard>("dashboard", {}, token())) }
  useEffect(() => { refresh().catch(x => E(String(x))); const id = setInterval(() => refresh().catch(x => E(String(x))), 5000); return () => clearInterval(id) }, []);
  async function act(action: string, payload: Record<string, unknown>) {
    B(true); E(""); M(""); try {
      const result = await api<Loan | LoanResponse>(action, payload, token());
      M(action + " completed. Verify the on-chain/network status before regarding the transfer as settled."); await refresh(); return result;
    } catch (x) { E(String(x)); throw x } finally { B(false) }
  }
  const role = data?.user.role; const loans = data?.loans || [];
  return <main className="dash-bg"><div className="container-a max-w-5xl py-12 space-y-7">
    <div className="flex flex-wrap gap-4"><Link href="/dashboard" className="eyebrow">← Dashboard</Link><Link href="/dashboard/funds" className="text-sm font-bold text-[#608d6b]">Funds & repayments ↗</Link></div>
    <div><p className="eyebrow">Working capital</p><h1 className="heading mt-4">Make business growth <span className="text-[#78aa70]">possible.</span></h1><p className="muted mt-3 leading-7 max-w-2xl">Only settled Fiber transactions increase borrowing limits. Deposits and disbursements are recorded in a testnet clearing ledger. Walletless internal credit and external Fiber payments are separate options.</p></div>
    {(error || message) && <div className={'rounded-2xl border p-4 text-sm break-all ' + (error ? 'bg-red-50 text-red-800' : 'bg-[#eff7e9] text-[#2d6d41]')}>{error || message}</div>}
    {data && <div className="grid gap-4 sm:grid-cols-3">{[['Role', role], ['Trust indicator', String(data.credit.score)], ['Verified sales', String(data.credit.count)]].map(([k, v]) => <div className="surface p-6" key={k}><p className="eyebrow">{k}</p><h3 className="mt-4 text-2xl font-bold">{v}</h3></div>)}</div>}
    {data && <LoanPortfolioSummary loans={loans} />}
    {role === "lender" && (
      <DemoCreditClaim onClaim={refresh} />
    )}
    {role === 'merchant' && <form className="surface p-6 space-y-4" onSubmit={e => { e.preventDefault(); act('loan', { amount, purpose }).catch(() => { }) }}><h2 className="text-xl font-bold">Request financing</h2><label className="label-a">Amount (shannons)<input className="input-a mt-2" type="number" value={amount} onChange={e => A(e.target.value)} min="1" required /></label><label className="label-a">Business purpose<input className="input-a mt-2" value={purpose} onChange={e => P(e.target.value)} required /></label><p className="text-xs muted">Only eligible when you have settled Fiber sale volume. Cash receipts cannot increase your borrowing limit.</p><button disabled={busy} className="btn-a">Request a loan</button></form>}
    <div className="space-y-5">{loans.map(loan => <article className="surface p-6 space-y-4" key={loan.id}>
      <div className="flex flex-wrap justify-between gap-3"><div><p className="eyebrow">Loan {loan.id.slice(0, 8)}</p><h2 className="text-xl font-bold mt-2">{loan.purpose}</h2><p className="muted text-sm">{formatCkb(loan.amount)} · {formatShannons(loan.amount)}</p></div><span className="chip">{loanStatusLabel(loan)}</span></div>
      <LoanRepaymentProgress loan={loan} history />
      {role === 'lender' && loan.status === 'requested' && <button className="btn-a" onClick={() => act('approve', { id: loan.id }).catch(() => { })}>Approve application</button>}
      {role === 'merchant' && ['approved', 'deposit_pending', 'deposit_verified'].includes(loan.status) && !loan.mandate && <div className="flex flex-wrap items-end gap-3"><label className="label-a">Automatic repayment rate (%)<input className="input-a mt-2" type="number" min="1" max="30" value={rate} onChange={e => R(e.target.value)} /></label><button className="btn-a" onClick={() => act('mandate', { id: loan.id, rate }).catch(() => { })}>Authorize deductions from future Fiber sales</button></div>}
      {role === 'lender' && ['approved', 'deposit_pending'].includes(loan.status) && loan.mandate && <><button className="btn-a" onClick={() => act('funding_invoice', { id: loan.id }).catch(() => { })}>Create lender deposit request</button>{loan.deposit_invoice && <><p className="text-sm">Pay this invoice using your lender Fiber wallet:</p><ManagedLoanFunding loan={loan} onChange={refresh} /><CustomerFiberPay invoice={loan.deposit_invoice} /><button className="btn-a btn-soft" onClick={() => act('verify_deposit', { id: loan.id }).catch(() => { })}>Verify lender deposit</button></>}</>}
      {role === 'merchant' && loan.status === 'deposit_verified' && loan.mandate && <>
        <div className="rounded-xl bg-[#f4f8f0] p-4 space-y-3"><p className="text-sm">Lender deposit verified. Choose one disbursement method.</p><button disabled={busy} className="btn-a" onClick={() => { if (window.confirm('Credit this loan to your internal Agie balance? This activates the repayment mandate.')) act('loan_credit', { id: loan.id }).catch(() => { }) }}>Receive walletless Agie credit</button><p className="text-xs muted">Internal credit is not an external payment; you can request a withdrawal later.</p></div>
        <FiberInvoiceReceiver key={loan.id + '-disburse'} amount={loan.amount} label="Or receive a Fiber payment automatically" onInvoice={async (invoice) => { await act('borrower_invoice', { id: loan.id, invoice }) }} />
      </>}
      {role === 'lender' && loan.status === 'deposit_verified' && <><p className="text-sm text-[#6b866d]">Deposit verified. The borrower can activate internal credit or queue an independently checked external disbursement. You may also refund an unused deposit before a disbursement is queued.</p><FiberInvoiceReceiver key={loan.id + '-refund'} amount={loan.amount} label="Refund unused deposit (optional)" onInvoice={async (invoice) => { await act('loan_refund', { id: loan.id, invoice }) }} /></>}
      {['disbursement_queued', 'refund_queued', 'disbursement_pending'].includes(loan.status) && <p className="text-sm text-amber-800">Funds reserved or legacy payment pending. The worker verifies outgoing status; no duplicate sends. See transfer history in Funds.</p>}
      {loan.status === 'disbursement_pending' && <button className="btn-a btn-soft" onClick={() => act('verify_disbursement', { id: loan.id }).catch(() => { })}>Check legacy disbursement</button>}
      {loan.status === 'active' && <p className="text-sm text-[#58705f]">{loan.disbursement_mode === 'internal' ? 'Loan credited to internal merchant balance.' : 'Loan activated after verified Fiber funding.'} Authorized deductions are retained from future verified sales. Lenders withdraw the retained balance through Funds.</p>}

    </article>)}{!loans.length && <div className="surface p-8 text-sm muted">No loan records yet.</div>}</div>
    <div className="rounded-2xl bg-[#e9f2e3] p-6 text-xs leading-6 text-[#607767]">Testnet clearing custody is a development design, not audited lending infrastructure. A real launch requires a custody model, regulatory review, independent custody security review, identity verification and operational controls against loss of funds.</div>
  </div></main>
}

