"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

import ManagedLoanFunding from "./ManagedLoanFunding";
import DemoCreditClaim from "./DemoCreditClaim";

import LoanRepaymentProgress, {
  LoanPortfolioSummary,
} from "./LoanRepaymentProgress";

import {
  formatCkb,
  formatShannons,
  loanStatusLabel,
} from "../lib/finance-display";

import {
  api,
  type Dashboard,
  type Loan,
} from "../lib/api";

const FiberInvoiceReceiver = dynamic(
  () => import("./FiberInvoiceReceiver"),
  { ssr: false }
);

const CustomerFiberPay = dynamic(
  () => import("./CustomerFiberPay"),
  { ssr: false }
);

type LoanResponse = {
  loan: Loan;
  paid?: boolean;
  settled?: boolean;
  status?: string;
};

type PendingAction = {
  action: string;
  id?: string;
};

export default function FinanceWorkspace() {
  const [data, D] = useState<Dashboard | null>(null);

  const [error, E] = useState("");
  const [message, M] = useState("");

  const [pending, setPending] =
    useState<PendingAction | null>(null);

  const [amount, A] = useState("100000000");
  const [purpose, P] = useState("Restock inventory");
  const [rate, R] = useState("10");

  const busy = pending !== null;

  const token = () =>
    localStorage.getItem("agie-token") || "";

  const refresh = useCallback(async () => {
    const result = await api<Dashboard>(
      "dashboard",
      {},
      token()
    );

    D(result);
  }, []);

  useEffect(() => {
    refresh().catch((error) => E(String(error)));

    const interval = setInterval(() => {
      refresh().catch((error) => E(String(error)));
    }, 5000);

    return () => clearInterval(interval);
  }, [refresh]);

  async function act(
    action: string,
    payload: Record<string, unknown>
  ) {
    setPending({
      action,
      id:
        typeof payload.id === "string"
          ? payload.id
          : undefined,
    });

    E("");
    M("");

    try {
      const result = await api<Loan | LoanResponse>(
        action,
        payload,
        token()
      );

      const messages: Record<string, string> = {
        loan: "Loan application submitted successfully.",
        mandate:
          "Automatic repayment authorized successfully.",
        approve: "Loan application approved successfully.",
        funding_invoice: "Lender deposit invoice created.",
        verify_deposit: "Lender deposit status checked.",
        loan_credit:
          "Loan credited to your internal Agie balance.",
        borrower_invoice:
          "Loan disbursement request queued for processing.",
        loan_refund:
          "Loan refund request queued for processing.",
        verify_disbursement:
          "Loan disbursement status checked.",
      };

      M(
        messages[action] ||
          "Action completed. Check the payment status."
      );

      await refresh();

      return result;
    } catch (error) {
      E(
        error instanceof Error
          ? error.message
          : String(error)
      );

      throw error;
    } finally {
      setPending(null);
    }
  }

  function isPending(action: string, id?: string) {
    return (
      pending?.action === action &&
      (id === undefined || pending?.id === id)
    );
  }

  async function requestLoan(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    if (
      !/^[0-9]+$/.test(amount) ||
      BigInt(amount) <= 0n
    ) {
      E("Enter a valid positive amount in shannons.");
      return;
    }

    if (!purpose.trim()) {
      E("Enter the purpose of your loan.");
      return;
    }

    await act("loan", {
      amount,
      purpose: purpose.trim(),
    }).catch(() => {});
  }

  async function authorizeRepayment(
    event: React.MouseEvent<HTMLButtonElement>,
    loanId: string
  ) {
    event.preventDefault();
    event.stopPropagation();

    if (busy) return;

    const repaymentRate = Number(rate);

    if (
      !Number.isInteger(repaymentRate) ||
      repaymentRate < 1 ||
      repaymentRate > 30
    ) {
      E("Repayment rate must be between 1% and 30%.");
      return;
    }

    await act("mandate", {
      id: loanId,
      rate: repaymentRate,
    }).catch(() => {});
  }

  const role = data?.user.role;
  const loans = data?.loans || [];

  return (
    <main className="dash-bg min-h-screen">
      <div className="container-a max-w-5xl py-12 space-y-7">

        {/* Navigation */}

        <div className="flex flex-wrap gap-4">
          <Link
            href="/dashboard"
            className="eyebrow"
          >
            ← Dashboard
          </Link>

          <Link
            href="/dashboard/funds"
            className="text-sm font-bold text-[#608d6b]"
          >
            Funds & repayments ↗
          </Link>
        </div>

        {/* Page heading */}

        <div>
          <p className="eyebrow">
            Working capital
          </p>

          <h1 className="heading mt-4">
            Make business growth{" "}
            <span className="text-[#78aa70]">
              possible.
            </span>
          </h1>

          <p className="muted mt-3 leading-7 max-w-2xl">
            Only settled Fiber transactions increase
            borrowing limits. Deposits and disbursements
            are recorded in a testnet clearing ledger.
            Walletless internal credit and external
            Fiber payments are separate options.
          </p>
        </div>

        {/* Feedback messages */}

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 break-words"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="rounded-2xl border border-[#dbe7d7] bg-[#eff7e9] p-4 text-sm text-[#2d6d41]"
          >
            {message}
          </div>
        )}

        {/* Dashboard summary */}

        {data && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="surface p-6">
              <p className="eyebrow">Role</p>

              <h3 className="mt-4 text-2xl font-bold capitalize">
                {role}
              </h3>
            </div>

            <div className="surface p-6">
              <p className="eyebrow">
                Trust indicator
              </p>

              <h3 className="mt-4 text-2xl font-bold">
                {data.credit.score}
              </h3>
            </div>

            <div className="surface p-6">
              <p className="eyebrow">
                Verified sales
              </p>

              <h3 className="mt-4 text-2xl font-bold">
                {data.credit.count}
              </h3>
            </div>
          </div>
        )}

        {/* Loan portfolio summary */}

        {data && (
          <LoanPortfolioSummary loans={loans} />
        )}

        {/* Lender testnet credit */}

        {role === "lender" && (
          <DemoCreditClaim onClaim={refresh} />
        )}

        {/* Merchant loan request form */}

        {role === "merchant" && (
          <form
            className="surface p-6 space-y-4"
            onSubmit={requestLoan}
          >
            <h2 className="text-xl font-bold">
              Request financing
            </h2>

            <label className="label-a">
              Amount (shannons)

              <input
                className="input-a mt-2"
                type="number"
                value={amount}
                onChange={(event) =>
                  A(event.target.value)
                }
                min="1"
                step="1"
                required
              />
            </label>

            <label className="label-a">
              Business purpose

              <input
                className="input-a mt-2"
                type="text"
                value={purpose}
                onChange={(event) =>
                  P(event.target.value)
                }
                required
              />
            </label>

            <p className="text-xs muted">
              Only eligible when you have settled Fiber
              sale volume. Cash receipts cannot increase
              your borrowing limit.
            </p>

            <button
              type="submit"
              disabled={busy}
              className="btn-a"
            >
              {isPending("loan")
                ? "Requesting loan..."
                : "Request a loan"}
            </button>
          </form>
        )}

        {/* Loan records */}

        <div className="space-y-5">

          {loans.map((loan) => (
            <article
              className="surface p-6 space-y-5"
              key={loan.id}
            >

              {/* Loan header */}

              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="eyebrow">
                    Loan {loan.id.slice(0, 8)}
                  </p>

                  <h2 className="text-xl font-bold mt-2">
                    {loan.purpose}
                  </h2>

                  <p className="muted text-sm">
                    {formatCkb(loan.amount)}
                    {" · "}
                    {formatShannons(loan.amount)}
                  </p>
                </div>

                <span className="chip">
                  {loanStatusLabel(loan)}
                </span>
              </div>

              {/* Loan repayment progress */}

              <LoanRepaymentProgress
                loan={loan}
                history
              />

              {/* Lender approves requested loan */}

              {role === "lender" &&
                loan.status === "requested" && (
                  <button
                    type="button"
                    disabled={busy}
                    className="btn-a"
                    onClick={() => {
                      void act("approve", {
                        id: loan.id,
                      }).catch(() => {});
                    }}
                  >
                    {isPending("approve", loan.id)
                      ? "Approving application..."
                      : "Approve application"}
                  </button>
                )}

              {/* Merchant repayment authorization */}

              {role === "merchant" &&
                [
                  "approved",
                  "deposit_pending",
                  "deposit_verified",
                ].includes(loan.status) &&
                !loan.mandate && (
                  <div className="rounded-xl bg-[#f4f8f0] p-5 space-y-4">

                    <h3 className="font-bold">
                      Authorize automatic repayment
                    </h3>

                    <p className="text-sm muted">
                      Choose the percentage that will
                      be deducted from future verified
                      Fiber sales to repay this loan.
                    </p>

                    <label className="label-a">
                      Automatic repayment rate (%)

                      <input
                        className="input-a mt-2"
                        type="number"
                        min="1"
                        max="30"
                        step="1"
                        value={rate}
                        onChange={(event) =>
                          R(event.target.value)
                        }
                      />
                    </label>

                    <button
                      type="button"
                      disabled={busy}
                      className="btn-a"
                      onClick={(event) => {
                        void authorizeRepayment(
                          event,
                          loan.id
                        );
                      }}
                    >
                      {isPending("mandate", loan.id)
                        ? "Authorizing repayment..."
                        : "Authorize deductions from future Fiber sales"}
                    </button>

                    <p className="text-xs muted">
                      Repayment authorization must be
                      completed before the lender can
                      fund the loan.
                    </p>
                  </div>
                )}

              {/* Repayment authorization confirmation */}

              {loan.mandate && (
                <div className="rounded-xl bg-[#eff7e9] p-4 space-y-2">
                  <p className="font-bold text-[#24583f]">
                    ✓ Automatic repayment authorized
                  </p>

                  <p className="text-sm muted">
                    Repayment rate:{" "}
                    <span className="font-bold">
                      {loan.rate}%
                    </span>{" "}
                    of future verified Fiber sales.
                  </p>
                </div>
              )}

              {/* Merchant has authorized but lender
                  has not deposited yet */}

              {role === "merchant" &&
                loan.mandate &&
                loan.status === "approved" && (
                  <div className="rounded-xl bg-amber-50 p-4">
                    <p className="font-semibold text-amber-900">
                      Awaiting lender funding
                    </p>

                    <p className="mt-2 text-sm text-amber-800">
                      Your repayment authorization is
                      complete. The lender can now
                      deposit funds.
                    </p>
                  </div>
                )}

              {/* Lender creates a deposit invoice */}

              {role === "lender" &&
                [
                  "approved",
                  "deposit_pending",
                ].includes(loan.status) &&
                loan.mandate && (
                  <div className="space-y-4">

                    {!loan.deposit_invoice && (
                      <button
                        type="button"
                        disabled={busy}
                        className="btn-a"
                        onClick={() => {
                          void act("funding_invoice", {
                            id: loan.id,
                          }).catch(() => {});
                        }}
                      >
                        {isPending(
                          "funding_invoice",
                          loan.id
                        )
                          ? "Creating deposit request..."
                          : "Create lender deposit request"}
                      </button>
                    )}

                    {loan.deposit_invoice && (
                      <>
                        <p className="text-sm font-semibold">
                          Fund this loan using your
                          managed testnet balance or a
                          separate Fiber wallet.
                        </p>

                        <ManagedLoanFunding
                          loan={loan}
                          onChange={refresh}
                        />

                        <CustomerFiberPay
                          invoice={loan.deposit_invoice}
                        />

                        <button
                          type="button"
                          disabled={busy}
                          className="btn-a btn-soft"
                          onClick={() => {
                            void act("verify_deposit", {
                              id: loan.id,
                            }).catch(() => {});
                          }}
                        >
                          {isPending(
                            "verify_deposit",
                            loan.id
                          )
                            ? "Verifying deposit..."
                            : "Verify lender deposit"}
                        </button>
                      </>
                    )}
                  </div>
                )}

              {/* Waiting for repayment mandate */}

              {role === "lender" &&
                loan.status === "approved" &&
                !loan.mandate && (
                  <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                    Waiting for the merchant to authorize
                    automatic repayment before funding.
                  </div>
                )}

              {/* Pending lender deposit notification */}

              {role === "merchant" &&
                loan.status === "deposit_pending" && (
                  <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                    The lender deposit is awaiting
                    independent Fiber settlement
                    verification.
                  </div>
                )}

              {/* Merchant receives verified loan funds */}

              {role === "merchant" &&
                loan.status === "deposit_verified" &&
                loan.mandate && (
                  <>

                    <div className="rounded-xl bg-[#f4f8f0] p-5 space-y-4">

                      <h3 className="font-bold">
                        Loan funding verified
                      </h3>

                      <p className="text-sm">
                        The lender deposit has been
                        verified. Choose how you want
                        to receive your loan.
                      </p>

                      <button
                        type="button"
                        disabled={busy}
                        className="btn-a"
                        onClick={() => {
                          const confirmed = window.confirm(
                            "Credit this loan to your internal Agie balance? This activates the repayment mandate."
                          );

                          if (!confirmed) return;

                          void act("loan_credit", {
                            id: loan.id,
                          }).catch(() => {});
                        }}
                      >
                        {isPending(
                          "loan_credit",
                          loan.id
                        )
                          ? "Crediting loan..."
                          : "Receive walletless Agie credit"}
                      </button>

                      <p className="text-xs muted">
                        Internal credit is not an
                        external payment. You can
                        request a withdrawal later.
                      </p>
                    </div>

                    <FiberInvoiceReceiver
                      key={`${loan.id}-disburse`}
                      amount={loan.amount}
                      label="Or receive a Fiber payment automatically"
                      onInvoice={async (invoice) => {
                        await act("borrower_invoice", {
                          id: loan.id,
                          invoice,
                        });
                      }}
                    />
                  </>
                )}

              {/* Lender deposit is verified */}

              {role === "lender" &&
                loan.status === "deposit_verified" && (
                  <div className="space-y-4">

                    <div className="rounded-xl bg-[#eff7e9] p-4">
                      <p className="font-semibold text-[#24583f]">
                        ✓ Lender deposit verified
                      </p>

                      <p className="mt-2 text-sm muted">
                        The merchant can now receive the
                        loan as internal Agie credit or
                        request an external Fiber payment.
                      </p>
                    </div>

                    <FiberInvoiceReceiver
                      key={`${loan.id}-refund`}
                      amount={loan.amount}
                      label="Refund unused deposit (optional)"
                      onInvoice={async (invoice) => {
                        await act("loan_refund", {
                          id: loan.id,
                          invoice,
                        });
                      }}
                    />

                  </div>
                )}

              {/* Outgoing transfers awaiting verification */}

              {[
                "disbursement_queued",
                "refund_queued",
                "disbursement_pending",
              ].includes(loan.status) && (
                <div className="rounded-xl bg-amber-50 p-4">
                  <p className="font-semibold text-amber-900">
                    Awaiting transfer verification
                  </p>

                  <p className="mt-2 text-sm text-amber-800">
                    The background worker independently
                    verifies outgoing payments. Duplicate
                    sends are prevented.
                  </p>

                  <Link
                    href="/dashboard/funds#withdrawal-history"
                    className="mt-3 inline-block text-sm font-bold text-[#608d6b]"
                  >
                    View transfer history ↗
                  </Link>
                </div>
              )}

              {/* Legacy disbursement verification */}

              {loan.status === "disbursement_pending" && (
                <button
                  type="button"
                  disabled={busy}
                  className="btn-a btn-soft"
                  onClick={() => {
                    void act("verify_disbursement", {
                      id: loan.id,
                    }).catch(() => {});
                  }}
                >
                  {isPending(
                    "verify_disbursement",
                    loan.id
                  )
                    ? "Checking disbursement..."
                    : "Check legacy disbursement"}
                </button>
              )}

              {/* Active loan notification */}

              {loan.status === "active" && (
                <div className="rounded-xl bg-[#eff7e9] p-5 space-y-3">

                  <h3 className="font-bold text-[#24583f]">
                    Loan active
                  </h3>

                  <p className="text-sm text-[#58705f]">
                    {loan.disbursement_mode === "internal"
                      ? "Loan credited to the merchant's internal Agie balance."
                      : "Loan activated after verified Fiber funding."}
                  </p>

                  <p className="text-sm muted">
                    Authorized deductions of {loan.rate}%
                    are retained automatically from future
                    verified Fiber sales.
                  </p>

                  {role === "lender" && (
                    <Link
                      href="/dashboard/funds"
                      className="btn-a btn-soft inline-flex"
                    >
                      View retained repayments ↗
                    </Link>
                  )}

                  {role === "merchant" && (
                    <Link
                      href="/dashboard/funds"
                      className="btn-a btn-soft inline-flex"
                    >
                      View available funds ↗
                    </Link>
                  )}
                </div>
              )}

              {/* Fully repaid loan notification */}

              {loan.status === "repaid" && (
                <div className="rounded-xl border border-[#c8e0c3] bg-[#eff7e9] p-5 space-y-4">

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold text-[#24583f]">
                      ✓ Loan fully repaid
                    </h3>

                    <span className="chip">
                      100% repaid
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">

                    <div>
                      <p className="text-xs muted">
                        Funded principal
                      </p>

                      <p className="font-bold mt-1">
                        {formatCkb(loan.amount)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs muted">
                        Total repaid
                      </p>

                      <p className="font-bold mt-1 text-[#24583f]">
                        {formatCkb(loan.repaid)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs muted">
                        Outstanding
                      </p>

                      <p className="font-bold mt-1">
                        {formatCkb(
                          Math.max(
                            0,
                            loan.amount - loan.repaid
                          )
                        )}
                      </p>
                    </div>

                  </div>

                  {role === "lender" && (
                    <Link
                      href="/dashboard/funds"
                      className="btn-a"
                    >
                      Withdraw retained repayments ↗
                    </Link>
                  )}

                  {role === "merchant" && (
                    <p className="text-sm muted">
                      Your outstanding loan balance is
                      zero. Eligible settled Fiber sales
                      can support future financing
                      requests.
                    </p>
                  )}

                </div>
              )}

            </article>
          ))}

          {/* Empty state */}

          {!loans.length && (
            <div className="surface p-8 text-sm muted">
              No loan records yet.
            </div>
          )}
        </div>

        {/* Testnet disclosure */}

        <div className="rounded-2xl bg-[#e9f2e3] p-6 text-xs leading-6 text-[#607767]">
          Testnet clearing custody is a development
          design, not audited lending infrastructure.
          A real launch requires a custody model,
          regulatory review, independent custody
          security review, identity verification
          and operational controls against loss
          of funds.
        </div>

      </div>
    </main>
  );
}