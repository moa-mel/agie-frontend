
import Link from "next/link";

export default function FiberPage() {
  return (
    <main className="min-h-screen bg-[#f8faf5]">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <Link href="/dashboard">
          ← Back to dashboard
        </Link>

        <h1 className="mt-8 text-4xl font-bold">
          Agie Payments
        </h1>

        <p className="mt-4 text-gray-600">
          Merchants do not need FiberPay or CKB KeyWay.
          Agie generates payment invoices through its
          backend Fiber Network Node.
        </p>

        <div className="mt-8 flex gap-4">
          <Link
            href="/dashboard/sell"
            className="rounded-xl bg-green-800 px-5 py-3 text-white"
          >
            Create a sale
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl border px-5 py-3"
          >
            View transactions
          </Link>
        </div>
      </div>
    </main>
  );
}
