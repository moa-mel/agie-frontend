import Link from 'next/link';
import type { Loan } from '../lib/api';
import { formatActivityDate, formatCkb, formatShannons, getLoanProgress, summarizeLoans } from '../lib/finance-display';

function Amount({label, value}: {label: string; value: bigint}) {
  return <div className="min-w-0">
    <p className="text-xs font-semibold text-[#607767]">{label}</p>
    <p className="mt-2 break-words text-lg font-bold tabular-nums">{formatCkb(value)}</p>
    <p className="mt-1 break-words text-[11px] muted">{formatShannons(value)}</p>
  </div>;
}

export function LoanPortfolioSummary({loans}: {loans: Loan[]}) {
  const totals = summarizeLoans(loans);
  return <section className="surface p-5 sm:p-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold">Loan repayment overview</h2>
        {totals && <p className="mt-1 text-xs muted">{totals.active} active or awaiting closure · {totals.completed} fully repaid</p>}
      </div>
      <Link className="text-sm font-bold text-[#3a7751]" href="/dashboard/funds#withdrawal-history">Withdrawal history ↗</Link>
    </div>
    {totals ? <div className="grid gap-4 sm:grid-cols-3">
      <Amount label="Total funded principal" value={totals.principal}/>
      <Amount label="Total amount repaid" value={totals.repaid}/>
      <Amount label="Outstanding principal" value={totals.remaining}/>
    </div> : <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Some funded loan amounts need verification. Totals are unavailable; check the loan records.</p>}
    <p className="text-xs leading-5 muted">Only activated and fully repaid loans are included. Repayments retained from sales are separate from lender withdrawals.</p>
  </section>;
}

export default function LoanRepaymentProgress({loan, history = false}: {loan: Loan; history?: boolean}) {
  const progress = getLoanProgress(loan);
  if (progress.kind === 'not-funded') return null;
  if (progress.kind === 'invalid') return <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Repayment figures require verification. An exact outstanding amount cannot be displayed from this record.</p>;
  return <section className="rounded-2xl border border-[#dbe8d7] bg-[#f7faf4] p-4 sm:p-5 space-y-4" aria-label="Loan repayment progress">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-bold">Repayment progress</h3>
      <span className="text-sm font-bold tabular-nums text-[#35734b]">{progress.percent}% repaid</span>
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      <Amount label="Loan amount" value={progress.principal}/>
      <Amount label="Amount repaid" value={progress.repaid}/>
      <Amount label="Amount remaining" value={progress.remaining}/>
    </div>
    <div className="h-2.5 rounded-full bg-[#dfead9] overflow-hidden" role="progressbar" aria-label="Principal repaid" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
      <div className="h-full rounded-full bg-[#39764c] transition-[width] duration-300" style={{width: progress.percent + '%'}}/>
    </div>
    {progress.complete ? <p className="rounded-xl bg-[#e1f1d8] p-3 text-sm font-bold text-[#21533a]">✓ Fully repaid — no outstanding principal.</p>
      : progress.remaining === 0n ? <p className="text-xs text-amber-900">Principal is zero; waiting for the recorded loan status to confirm closure.</p>
      : <p className="text-xs muted">Repayments are deducted from verified Fiber sales according to the authorized repayment mandate.</p>}
    {history && <div className="border-t border-[#dce8d8] pt-4 space-y-3">
      <h4 className="text-sm font-bold">Repayment history</h4>
      {!loan.allocations?.length && <p className="text-xs muted">No retained repayments yet.</p>}
      {[...(loan.allocations || [])].reverse().map((allocation, index) => <div key={allocation.sale + '-' + index} className="flex flex-wrap justify-between gap-3 border-b border-[#e5ede1] pb-3 text-xs last:border-0 last:pb-0">
        <div><p className="font-semibold">Sale {allocation.sale.slice(0, 8)}</p><p className="mt-1 muted">{formatActivityDate(allocation.at)}</p></div>
        <div className="text-right"><p className="font-bold">{formatCkb(allocation.due)}</p><p className="mt-1 muted">{allocation.status === 'retained' ? 'Retained from sale' : allocation.status}</p></div>
      </div>)}
      <p className="text-[11px] muted">Retained repayments are ledger credits, not evidence of a lender's external withdrawal.</p>
    </div>}
  </section>;
}
