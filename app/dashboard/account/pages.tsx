'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '../../../lib/api';
import RecoveryDetails from '../../../components/RecoveryDetails';
export default function AccountPage() {
    const [credentials, C] = useState<{ id: string; recovery_code: string } | null>(null), [busy, B] = useState(false), [error, E] = useState('');
    async function generate() { if (!window.confirm('Generate a new recovery code? Any previous recovery code will stop working.')) return; B(true); E(''); try { C(await api('recovery_setup', {}, localStorage.getItem('agie-token') || '')) } catch (e) { E(String(e)) } finally { B(false) } }
    return <main className="dash-bg min-h-screen"><div className="container-a max-w-xl py-12 space-y-6"><Link href="/dashboard" className="eyebrow">← Dashboard</Link><h1 className="heading">Workspace recovery.</h1><p className="muted">Set up or rotate your walletless Agie recovery code. This cannot recover the Fiber node or a separate wallet's keys.</p>{error && <p role="alert" className="text-red-700">{error}</p>}{credentials ? <RecoveryDetails id={credentials.id} code={credentials.recovery_code} /> : <button type="button" className="btn-a" disabled={busy} onClick={generate}>Generate recovery code</button>}<Link className="block text-sm font-bold text-[#608d6b]" href="/recover">Recover a different workspace ↗</Link></div></main>
}
