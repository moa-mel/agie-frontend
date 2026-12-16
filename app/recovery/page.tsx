'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, type WorkspaceAccess } from '../../lib/api';
import RecoveryDetails from '../../components/RecoveryDetails';
export default function RecoverPage() {
    const [id, I] = useState(''), [code, C] = useState(''), [access, A] = useState<WorkspaceAccess | null>(null), [error, E] = useState(''), [busy, B] = useState(false); const router = useRouter();
    async function recover(e: React.FormEvent) { e.preventDefault(); B(true); E(''); try { const r = await api<WorkspaceAccess>('recover', { id: id.trim(), recovery_code: code.trim() }); C(''); A(r); localStorage.setItem('agie-token', r.token); localStorage.setItem('agie-user-id', r.id) } catch (e) { E(String(e)) } finally { B(false) } }
    return <main className="dash-bg min-h-screen"><div className="container-a max-w-xl py-12 space-y-6"><Link href="/onboard" className="eyebrow">← Onboarding</Link><h1 className="heading">Recover your workspace.</h1>{access ? <RecoveryDetails id={access.id} code={access.recovery_code} onContinue={() => router.push('/dashboard')} /> : <form onSubmit={recover} className="surface p-6 space-y-4"><p className="muted text-sm">Recovery revokes the previous access token and recovery code. No wallet connection is needed.</p><label className="label-a">Workspace ID<input className="input-a mt-2" required value={id} onChange={e => I(e.target.value)} autoComplete="off" /></label><label className="label-a">Recovery code<input className="input-a mt-2" required type="password" autoComplete="off" value={code} onChange={e => C(e.target.value)} /></label>{error && <p role="alert" className="text-red-700 text-sm">{error}</p>}<button className="btn-a w-full" disabled={busy}>{busy ? 'Recovering…' : 'Recover workspace'}</button></form>}</div></main>
}
