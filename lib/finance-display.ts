import type { FiberTransfer, Loan } from './api';

const SHANNONS_PER_CKB = 100_000_000n;

export function parseShannons(value: unknown): bigint | null {
  if (typeof value === 'bigint') return value >= 0n ? value : null;
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) return BigInt(value);
  return null;
}

/** Exact display. The loan API currently supplies numeric JSON amounts;
 * unsafe integers are deliberately not displayed as exact financial balances. */
export function formatCkb(value: unknown): string {
  const amount = parseShannons(value);
  if (amount === null) return 'Unavailable';
  const whole = (amount / SHANNONS_PER_CKB).toLocaleString('en-US');
  const fraction = (amount % SHANNONS_PER_CKB).toString().padStart(8, '0')
    .replace(/0+$/, '').padEnd(2, '0');
  return `${whole}.${fraction} CKB`;
}

export function formatShannons(value: unknown): string {
  const amount = parseShannons(value);
  return amount === null ? 'Unavailable' : `${amount.toLocaleString('en-US')} shannons`;
}

export function formatActivityDate(value?: string): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

type LoanValues = Pick<Loan, 'status' | 'amount' | 'repaid'>;
type LoanProgress =
  | { kind: 'not-funded' }
  | { kind: 'invalid' }
  | { kind: 'funded'; principal: bigint; repaid: bigint; remaining: bigint; percent: number; complete: boolean };

export function getLoanProgress(loan: LoanValues): LoanProgress {
  // Requested/approved deposits are NOT outstanding disbursed loans.
  if (loan.status !== 'active' && loan.status !== 'repaid') return { kind: 'not-funded' };
  const principal = parseShannons(loan.amount);
  const repaid = parseShannons(loan.repaid);
  if (principal === null || principal === 0n || repaid === null || repaid > principal ||
      (loan.status === 'repaid' && repaid !== principal)) return { kind: 'invalid' };
  const remaining = principal - repaid;
  // Floor to two decimals so a tiny outstanding balance is never visually rounded up to 100%.
  const percent = Number(repaid * 10_000n / principal) / 100;
  return { kind: 'funded', principal, repaid, remaining, percent,
    complete: loan.status === 'repaid' && remaining === 0n };
}

export function loanStatusLabel(loan: LoanValues): string {
  const progress = getLoanProgress(loan);
  if (progress.kind === 'invalid') return 'Check repayment data';
  if (progress.kind === 'funded' && progress.complete) return 'Fully repaid';
  if (progress.kind === 'funded' && progress.remaining === 0n) return 'Awaiting loan closure';
  const labels: Record<string, string> = {
    requested: 'Requested', approved: 'Approved', deposit_pending: 'Deposit pending',
    deposit_verified: 'Deposit verified', disbursement_queued: 'Disbursement queued',
    disbursement_pending: 'Disbursement pending', active: 'Active',
    refund_queued: 'Refund queued', refunded: 'Refunded', cancelled: 'Cancelled', rejected: 'Rejected',
  };
  return labels[loan.status] || loan.status.replace(/_/g, ' ');
}

export function summarizeLoans(loans: LoanValues[]) {
  let principal = 0n, repaid = 0n, remaining = 0n, active = 0, completed = 0;
  for (const loan of loans) {
    const progress = getLoanProgress(loan);
    if (progress.kind === 'invalid') return null;
    if (progress.kind !== 'funded') continue;
    principal += progress.principal;
    repaid += progress.repaid;
    remaining += progress.remaining;
    if (progress.complete) completed++;
    else active++;
  }
  return { principal, repaid, remaining, active, completed };
}

export function isWithdrawal(transfer: FiberTransfer): boolean {
  return transfer.kind === 'merchant_withdrawal' || transfer.kind === 'lender_repayment';
}

export function summarizeRecentWithdrawals(transfers: FiberTransfer[]) {
  let amount = 0n, count = 0;
  for (const transfer of transfers) {
    if (!isWithdrawal(transfer) || transfer.state !== 'settled') continue;
    const exact = parseShannons(transfer.amount_shannons);
    if (exact === null) return null;
    amount += exact;
    count++;
  }
  return { amount, count };
}
