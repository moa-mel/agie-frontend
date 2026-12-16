'use client';
import { useEffect, useState } from 'react';
import { api, displayExact, type ManagedBalance, type Loan } from '../lib/api';
export default function ManagedLoanFunding({ loan, onChange }: { loan: Loan; onChange: () => Promise<void> }) {
    const [data, D] = useState<ManagedBalance | null>(null), [error, E] = useState(''), [busy, B] = useState(false);
    const token = () => localStorage.getItem('agie-token') || '';
    async function refresh() { D(await api<ManagedBalance>('managed_balance', {}, token())) }
    useEffect(() => { let working = false; async function poll() { if (working) return; working = true; try { await refresh() } catch (e) { E(String(e)) } finally { working = false } } void poll(); const t = setInterval(poll, 5000); return () => clearInterval(t) }, []);
    const job = data?.payments.find(j => j.kind === 'loan_deposit' && j.target_id === loan.id);
    async function act(action: string, payload: Record<string, unknown>) { B(true); E(''); try { await api(action, payload, token()); await refresh(); await onChange() } catch (e) { E(String(e)) } finally { B(false) } }
    return <div className="rounded-xl bg-[#eff7e9] p-4 space-y-3"><h3 className="font-bold">Managed testnet funding</h3>
        {data && <p className="text-sm">Spending balance: {displayExact(data.available_shannons)}</p>}{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        {job ? <><p className="text-sm">Payment: {job.state} — {job.note || 'Waiting for worker'}</p>{job.state === 'queued' && <button className="btn-a btn-soft" disabled={busy} onClick={() => act('cancel_managed', { id: job.id })}>Cancel unsent funding</button>}</> : <button className="btn-a" disabled={busy || !data?.enabled || !loan.deposit_payment_hash || !Number.isSafeInteger(loan.amount) || BigInt(data?.available_shannons || '0') < BigInt(loan.amount)} onClick={() => { if (window.confirm('Fund this loan with your managed testnet spending balance?')) void act('managed_fund', { id: loan.id, amount: String(loan.amount), payment_hash: loan.deposit_payment_hash }) }}>Fund from managed balance</button>}
        <p className="text-xs muted">Separate from retained repayments. Funding is verified by both nodes; an operator must first grant the backed spending allotment. External invoice payment remains available.</p></div>
}
