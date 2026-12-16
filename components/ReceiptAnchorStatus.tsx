import type { Sale } from '../lib/api';

type AnchorFields = Pick<Sale,'anchor'|'anchor_pending'|'anchor_status'|'anchor_tx'|'anchor_commitment'|'signature'|'method'|'paid'>;
export function receiptAnchorLabel(sale: AnchorFields) {
  switch (sale.anchor_status) {
    case 'committed': return 'CKB anchored';
    case 'pending': return 'CKB pending';
    case 'queued': return 'Queued for CKB';
    case 'needs_attention': return 'Anchor needs attention';
    case 'awaiting_payment': return 'Awaiting Fiber settlement';
    case 'ineligible': return 'Not eligible for anchoring';
    case 'awaiting_signature': return 'Awaiting signature';
    default: return sale.anchor ? 'CKB anchored' : sale.anchor_pending ? 'CKB pending' :
      sale.signature ? 'Signed · anchor not yet verified' : 'Awaiting signature';
  }
}
export default function ReceiptAnchorStatus({sale}:{sale:AnchorFields}) {
  const tx = sale.anchor_tx || sale.anchor || sale.anchor_pending;
  const committed = sale.anchor_status === 'committed' || (!sale.anchor_status && !!sale.anchor);
  return <section className="mt-5 rounded-2xl border border-[#dfe9dc] bg-[#f1f7ee] p-5 text-sm space-y-3" aria-live="polite">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">CKB testnet receipt</h3><span className="chip">{receiptAnchorLabel(sale)}</span>
    </div>
    <p className="text-[#607765]">{committed ? 'Agie verified the receipt commitment in a committed testnet transaction.' :
      sale.anchor_status === 'needs_attention' ? 'The operator must investigate this transaction. No confirmed proof is recorded.' :
      'The receipt is anchored automatically after customer confirmation and, for Fiber, verified receiver settlement. No merchant CKB wallet is required.'}</p>
    {sale.anchor_commitment && <div><b>On-chain commitment</b><p className="break-all font-mono text-xs">{sale.anchor_commitment}</p></div>}
    {tx && <div><b>Transaction hash</b><p className="break-all font-mono text-xs">{tx}</p>
      {/^0x[0-9a-fA-F]{64}$/.test(tx) && <a className="mt-2 inline-block underline font-semibold" href={'https://pudge.explorer.nervos.org/transaction/'+tx} target="_blank" rel="noreferrer">View on CKB testnet explorer ↗</a>}</div>}
    {!committed && tx && <p className="text-xs text-amber-800">A transaction hash alone is not proof of commitment.</p>}
  </section>;
}
