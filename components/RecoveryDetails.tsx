'use client';
import { useState } from 'react';
export default function RecoveryDetails({ id, code, onContinue }: { id: string; code: string; onContinue?: () => void }) {
    const [copied, C] = useState(false), [saved, S] = useState(false), [error, E] = useState('');
    async function copy() { try { await navigator.clipboard.writeText('Agie workspace ID: ' + id + '\nRecovery code: ' + code); C(true) } catch { E('Copy unavailable. Select and save the details manually.') } }
    return <section className="rounded-2xl border border-[#dbe7d7] bg-[#f6faf3] p-5 space-y-4">
        <h2 className="font-bold text-lg">Save your recovery credentials</h2><p className="text-sm muted">Keep these offline or in a password manager. Anyone with this code can take over your workspace. It is shown once and is not saved in your browser.</p>
        <div><p className="eyebrow">Workspace ID</p><code className="text-sm break-all">{id}</code></div>
        <div><p className="eyebrow">Recovery code</p><code className="text-sm break-all">{code}</code></div>
        <button type="button" className="btn-a btn-soft w-full" onClick={copy}>{copied ? 'Copied' : 'Copy recovery details'}</button>
        {error && <p className="text-sm text-red-700">{error}</p>}
        {onContinue && <><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={saved} onChange={e => S(e.target.checked)} />I saved the credentials securely</label><button type="button" disabled={!saved} onClick={onContinue} className="btn-a w-full">Continue to dashboard →</button></>}
    </section>
}
