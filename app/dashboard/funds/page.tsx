'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, type Funds, type FiberTransfer } from '../../../lib/api';
import { formatActivityDate, formatCkb, formatShannons, isWithdrawal, summarizeRecentWithdrawals } from '../../../lib/finance-display';

const labels: Record<FiberTransfer['state'], string> = { queued: 'Reserved · queued', dispatching: 'Sending · unverified', pending: 'Fiber pending', unknown: 'Awaiting reconciliation', settled: 'Verified paid', failed: 'Failed · released', cancelled: 'Cancelled · released' };
const kinds: Record<FiberTransfer['kind'], string> = { merchant_withdrawal: 'Merchant withdrawal', lender_repayment: 'Lender repayment withdrawal', loan_disbursement: 'Loan disbursement', loan_refund: 'Unused deposit refund' };
export default function FundsPage() {
    const [data, setData] = useState<Funds | null>(null), [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
    const [amount, setAmount] = useState(''), [invoice, setInvoice] = useState('');
    const [history, setHistory] = useState<'withdrawals' | 'all'>('withdrawals');
    const [statusFilter, setStatusFilter] = useState<'all' | 'settled' | 'pending' | 'released'>('all');
    const token = () => localStorage.getItem('agie-token') || '';
    async function refresh() { setData(await api<Funds>('transfers', {}, token())); }
    useEffect(() => { let alive = true, working = false; async function poll() { if (!alive || working) return; working = true; try { const next = await api<Funds>('transfers', {}, token()); if (alive) setData(next) } catch (e) { if (alive) setError(String(e)) } finally { working = false } } void poll(); const id = setInterval(poll, 5000); return () => { alive = false; clearInterval(id) } }, []);
    async function withdraw(e: React.FormEvent) {
        e.preventDefault(); setError(''); setMessage(''); setBusy(true); try {
            const result = await api<FiberTransfer>('withdraw', { amount, invoice: invoice.trim() }, token());
            setMessage(`Request ${result.id.slice(0, 8)}: ${labels[result.state]}. Only network-verified payments are marked paid.`);
            setInvoice(''); setAmount(''); await refresh();
        } catch (e) { setError(String(e)) } finally { setBusy(false) }
    }
    async function cancel(id: string) { setBusy(true); setError(''); try { await api('cancel_transfer', { id }, token()); await refresh() } catch (e) { setError(String(e)) } finally { setBusy(false) } }
    const merchant = data?.role === 'merchant';
    const recentTransfers = data?.transfers || [];
    const recentWithdrawals = summarizeRecentWithdrawals(recentTransfers);
    const visibleTransfers = recentTransfers.filter(t => {
        if (history === 'withdrawals' && !isWithdrawal(t)) return false;
        if (statusFilter === 'settled') return t.state === 'settled';
        if (statusFilter === 'pending') return ['queued', 'dispatching', 'pending', 'unknown'].includes(t.state);
        if (statusFilter === 'released') return ['failed', 'cancelled'].includes(t.state);
        return true;
    });

    return <main className="dash-bg min-h-screen"><div className="container-a max-w-5xl py-12 space-y-7">
        <div className="flex flex-wrap gap-4 items-center"><Link href="/dashboard" className="eyebrow">← Dashboard</Link><Link href="/dashboard/capital" className="text-sm font-bold text-[#608d6b]">Loan repayment progress ↗</Link><Link href="/dashboard/account" className="text-sm font-bold text-[#608d6b]">Account recovery ↗</Link></div>
        <header><p className="eyebrow">Fiber testnet</p><h1 className="heading mt-4">{merchant ? 'Business funds' : 'Funds and repayments'}<span className="text-[#78aa70]">.</span></h1><p className="muted mt-3 max-w-2xl">Withdraw verified internal balances to an exact-amount invoice belonging to your receiving Fiber node. Agie never requests your wallet key.</p></header>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 break-words">{error}</p>}{message && <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{message}</p>}
        {data && <>
            <div className="grid gap-4 sm:grid-cols-3">
                {[[merchant ? 'Available balance' : 'Available retained repayments', data.available_shannons], ['Reserved outgoing requests', data.reserved_shannons], ['Verified outgoing payments (all types)', data.sent_shannons]].map(([label, value]) => <div key={label} className="surface p-6"><p className="eyebrow">{label}</p><p className="mt-4 text-2xl font-bold break-words">{formatCkb(value)}</p><p className="text-xs mt-1 muted break-words">{formatShannons(value)}</p></div>)}
            </div>
            {!data.enabled && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">New testnet transfers are disabled or blocked by the operator. Existing requests remain visible.</p>}
            <form className="surface p-6 space-y-4" onSubmit={withdraw}>
                <h2 className="text-xl font-bold">{merchant ? 'Withdraw funds' : 'Withdraw retained repayments'}</h2>
                <label className="label-a">Amount (shannons)<input className="input-a mt-2" inputMode="numeric" pattern="[0-9]+" required value={amount} onChange={e => setAmount(e.target.value)} placeholder="100000000" /></label>
                <label className="label-a">Fresh Fiber testnet receiving invoice<textarea className="input-a min-h-24 mt-2 break-all" required value={invoice} maxLength={8192} onChange={e => setInvoice(e.target.value)} placeholder="fibt…" /></label>
                <p className="text-xs leading-6 muted">Create the invoice in a separate receiving node or wallet. Amount must match exactly. Routing fees are capped and paid by the operator. A pending request reserves the amount and cannot be sent twice. Verify the destination before submitting.</p>
                <button className="btn-a" disabled={busy || !data.enabled || BigInt(data.available_shannons) <= 0n} type="submit">{busy ? 'Submitting…' : 'Reserve and queue transfer'}</button>
            </form>
            <section id="withdrawal-history" className="surface p-6 space-y-4 scroll-mt-6">
                <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="text-xl font-bold">Withdrawal & transfer history</h2><button className="btn-a btn-soft" disabled={busy} onClick={() => refresh().catch(e => setError(String(e)))}>Refresh</button></div>
                <div className="rounded-2xl bg-[#eef5e9] p-5">
                    <p className="text-xs font-semibold text-[#567664]">Verified withdrawals (recent records)</p>
                    <p className="mt-2 text-2xl font-bold tabular-nums break-words">{recentWithdrawals ? formatCkb(recentWithdrawals.amount) : 'Unavailable'}</p>
                    {recentWithdrawals && <p className="mt-1 text-xs muted">{recentWithdrawals.count} verified withdrawal{recentWithdrawals.count !== 1 ? 's' : ''}</p>}
                    <p className="mt-2 text-xs leading-5 muted">Includes only network-settled merchant or lender withdrawals from the latest 100 outgoing requests returned by the API. Excludes refunds, loan disbursements, pending and failed requests.</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2" aria-label="Transfer history type">
                        <button type="button" aria-pressed={history === 'withdrawals'} className={'rounded-full px-4 py-2 text-xs font-bold ' + (history === 'withdrawals' ? 'bg-[#245c42] text-white' : 'bg-[#edf5e7] text-[#245c42]')} onClick={() => setHistory('withdrawals')}>Withdrawals</button>
                        <button type="button" aria-pressed={history === 'all'} className={'rounded-full px-4 py-2 text-xs font-bold ' + (history === 'all' ? 'bg-[#245c42] text-white' : 'bg-[#edf5e7] text-[#245c42]')} onClick={() => setHistory('all')}>All outgoing transfers</button>
                    </div>
                    <label className="text-xs font-semibold">Status <select className="ml-2 rounded-xl border border-[#dce5d9] bg-white p-2" value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}><option value="all">All statuses</option><option value="settled">Verified paid</option><option value="pending">Pending / queued</option><option value="released">Failed / cancelled</option></select></label>
                </div>
                <p className="text-xs muted">{visibleTransfers.length} matching recent records</p>
                {!visibleTransfers.length && <p className="text-sm muted">No matching {history === 'withdrawals' ? 'withdrawals' : 'outgoing transfers'}.</p>}
                {visibleTransfers.map(t => <article key={t.id} className="border rounded-2xl border-[#e1eadc] p-4 space-y-3">
                    <div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold">{kinds[t.kind]}</h3><p className="mt-2 text-xl font-bold tabular-nums">{formatCkb(t.amount_shannons)}</p><p className="text-xs muted">{formatShannons(t.amount_shannons)}</p></div><span className={'chip h-fit ' + (t.state === 'settled' ? '!bg-[#dff0d7] !text-[#245c42]' : ['failed','cancelled'].includes(t.state) ? '!bg-gray-100 !text-gray-700' : '!bg-amber-50 !text-amber-800')}>{labels[t.state]}</span></div>
                    <p className="text-xs muted">Requested: {formatActivityDate(t.created_at)} · ID {t.id.slice(0, 8)}</p>
                    {t.loan_id && <p className="text-xs muted">Loan reference: {t.loan_id.slice(0, 8)}</p>}
                    <p className="text-xs break-all">Payment hash: {t.payment_hash}</p><p className="text-xs break-all muted">Recipient: {t.payee}</p><p className="text-xs muted">{t.note || 'Waiting for the outgoing payment worker.'}</p>
                    {t.fee_shannons !== null && <p className="text-xs muted">Network fee: {formatShannons(t.fee_shannons)}</p>}
                    {t.state === 'queued' && <button disabled={busy} className="btn-a btn-soft" onClick={() => cancel(t.id)}>Cancel unsent request</button>}
                    {t.state === 'unknown' && <p className="text-sm text-amber-800">Do not create another request to replace this payment. Contact the operator; the reservation is held until the node confirms an outcome.</p>}
                </article>)}
            </section>
        </>}
        <p className="text-xs muted">Testnet custody prototype. Internal balances are not independently held wallets or guarantees of channel liquidity.</p>
    </div></main>
}
