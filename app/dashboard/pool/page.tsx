'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, type Dashboard } from '../../../lib/api';
import { formatCkb, loanStatusLabel } from '../../../lib/finance-display';
import LoanRepaymentProgress, { LoanPortfolioSummary } from '../../../components/LoanRepaymentProgress';

export default function Pool() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true, working = false;
    async function poll() {
      if (!alive || working) return;
      const token = localStorage.getItem('agie-token');
      if (!token) { setError('Register or open a workspace first.'); return; }
      working = true;
      try {
        const next = await api<Dashboard>('dashboard', {}, token);
        if (alive) { setData(next); setError(''); }
      } catch (err) { if (alive) setError(String(err)); }
      finally { working = false; }
    }
    void poll();
    const timer = setInterval(poll, 5000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  return <main className="dash-bg"><div className="container-a max-w-5xl py-12 space-y-7">
    <div className="flex flex-wrap gap-4"><Link href="/dashboard" className="eyebrow">← Back to dashboard</Link><Link href="/dashboard/funds#withdrawal-history" className="text-sm font-bold text-[#608d6b]">Withdrawal history ↗</Link></div>
    <header><h1 className="heading">Working capital <span className="text-[#77a96e]">ledger.</span></h1><p className="muted max-w-xl mt-4 leading-7">Review your testnet loan records, retained repayments and outstanding principal.</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {!data ? <p className="surface p-6 text-sm muted">Loading loan records…</p> : <>
      <LoanPortfolioSummary loans={data.loans}/>
      <div className="grid md:grid-cols-3 gap-4">
        {[['Loan requests', data.loans.filter(l => l.status === 'requested').length], ['Approved loans', data.loans.filter(l => l.status === 'approved').length], ['Funded loans', data.loans.filter(l => l.status === 'active' || l.status === 'repaid').length]].map(([label, value]) =>
          <div className="surface p-6" key={String(label)}><p className="eyebrow">{label}</p><p className="text-3xl font-bold mt-3">{value}</p></div>)}
      </div>
      <section className="surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Recorded loans</h2><Link href="/dashboard/capital" className="btn-a btn-soft">Financing portal ↗</Link></div>
        {data.loans.map(loan => <article key={loan.id} className="rounded-2xl border border-[#e5eee1] p-4 space-y-4">
          <div className="flex flex-wrap justify-between gap-3"><div><p className="font-bold">{loan.purpose}</p><p className="muted text-xs mt-1">Loan {loan.id.slice(0, 8)} · {formatCkb(loan.amount)}</p></div><span className="chip">{loanStatusLabel(loan)}</span></div>
          <LoanRepaymentProgress loan={loan}/>
        </article>)}
        {!data.loans.length && <p className="text-sm muted">No loan records yet.</p>}
      </section>
    </>}
  </div></main>;
}
