'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, displayExact, type Funds, type FiberTransfer } from '../../../lib/api';

const labels: Record<FiberTransfer['state'], string> = { queued: 'Reserved · queued', dispatching: 'Sending · unverified', pending: 'Fiber pending', unknown: 'Awaiting reconciliation', settled: 'Verified paid', failed: 'Failed · released', cancelled: 'Cancelled · released' };
const kinds: Record<FiberTransfer['kind'], string> = { merchant_withdrawal: 'Merchant withdrawal', lender_repayment: 'Lender repayment withdrawal', loan_disbursement: 'Loan disbursement', loan_refund: 'Unused deposit refund' };
export default function FundsPage() {
    const [data, setData] = useState<Funds | null>(null), [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
    const [amount, setAmount] = useState(''), [invoice, setInvoice] = useState('');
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
    return <main className="dash-bg min-h-screen"><div className="container-a max-w-5xl py-12 space-y-7">
        <div className="flex flex-wrap gap-4 items-center"><Link href="/dashboard" className="eyebrow">← Dashboard</Link><Link href="/dashboard/capital" className="text-sm font-bold text-[#608d6b]">Working capital ↗</Link><Link href="/dashboard/account" className="text-sm font-bold text-[#608d6b]">Account recovery ↗</Link></div>
        <header><p className="eyebrow">Fiber testnet</p><h1 className="heading mt-4">{merchant ? 'Business funds' : 'Funds and repayments'}<span className="text-[#78aa70]">.</span></h1><p className="muted mt-3 max-w-2xl">Withdraw verified internal balances to an exact-amount invoice belonging to your receiving Fiber node. Agie never requests your wallet key.</p></header>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800 break-words">{error}</p>}{message && <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{message}</p>}
        {data && <>
            <div className="grid gap-4 sm:grid-cols-3">
                {[[merchant ? 'Available balance' : 'Available retained repayments', data.available_shannons], ['Reserved outgoing requests', data.reserved_shannons], ['Verified outgoing payments', data.sent_shannons]].map(([label, value]) => <div key={label} className="surface p-6"><p className="eyebrow">{label}</p><p className="mt-4 text-2xl font-bold break-words">{displayExact(value)}</p></div>)}
            </div>
            {!data.enabled && <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">New testnet transfers are disabled or blocked by the operator. Existing requests remain visible.</p>}
            <form className="surface p-6 space-y-4" onSubmit={withdraw}>
                <h2 className="text-xl font-bold">{merchant ? 'Withdraw funds' : 'Withdraw retained repayments'}</h2>
                <label className="label-a">Amount (shannons)<input className="input-a mt-2" inputMode="numeric" pattern="[0-9]+" required value={amount} onChange={e => setAmount(e.target.value)} placeholder="100000000" /></label>
                <label className="label-a">Fresh Fiber testnet receiving invoice<textarea className="input-a min-h-24 mt-2 break-all" required value={invoice} maxLength={8192} onChange={e => setInvoice(e.target.value)} placeholder="fibt…" /></label>
                <p className="text-xs leading-6 muted">Create the invoice in a separate receiving node or wallet. Amount must match exactly. Routing fees are capped and paid by the operator. A pending request reserves the amount and cannot be sent twice. Verify the destination before submitting.</p>
                <button className="btn-a" disabled={busy || !data.enabled || BigInt(data.available_shannons) <= 0n} type="submit">{busy ? 'Submitting…' : 'Reserve and queue transfer'}</button>
            </form>
            <section className="surface p-6 space-y-4">
                <div className="flex justify-between items-center"><h2 className="text-xl font-bold">Outgoing transfer history</h2><button className="btn-a btn-soft" disabled={busy} onClick={() => refresh().catch(e => setError(String(e)))}>Refresh</button></div>
                {!data.transfers.length && <p className="text-sm muted">No outgoing transfers yet.</p>}
                {data.transfers.map(t => <article key={t.id} className="border rounded-2xl border-[#e1eadc] p-4 space-y-3">
                    <div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold">{kinds[t.kind]}</h3><p className="text-sm muted">{displayExact(t.amount_shannons)}</p></div><span className="chip">{labels[t.state]}</span></div>
                    <p className="text-xs break-all">Payment hash: {t.payment_hash}</p><p className="text-xs break-all muted">Recipient: {t.payee}</p><p className="text-xs muted">{t.note || 'Waiting for the outgoing payment worker.'}</p>
                    {t.fee_shannons !== null && <p className="text-xs muted">Network fee: {displayExact(t.fee_shannons)}</p>}
                    {t.state === 'queued' && <button disabled={busy} className="btn-a btn-soft" onClick={() => cancel(t.id)}>Cancel unsent request</button>}
                    {t.state === 'unknown' && <p className="text-sm text-amber-800">Do not create another request to replace this payment. Contact the operator; the reservation is held until the node confirms an outcome.</p>}
                </article>)}
            </section>
        </>}
        <p className="text-xs muted">Testnet custody prototype. Internal balances are not independently held wallets or guarantees of channel liquidity.</p>
    </div></main>
}
