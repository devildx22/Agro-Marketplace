import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getEarningsSummary, getEarningsTransactions } from '../services/api'

const money = (n) => `৳${Number(n || 0).toFixed(2)}`

function FarmerEarnings() {
  const [summary, setSummary] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([getEarningsSummary(), getEarningsTransactions()])
      .then(([summaryRes, txRes]) => {
        setSummary(summaryRes.data)
        setTransactions(txRes.data)
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load your earnings.')
        if (err.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          navigate('/login', { replace: true })
        }
      })
  }, [navigate])

  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-bold text-emerald-900">Earnings &amp; transactions</h1>

      {/* ===== Payments & Subscriptions (Member 3) ===== */}
      <Link to="/farmer/subscription" className="mt-2 inline-block text-sm font-semibold text-emerald-800 hover:underline">
        Premium subscription (unlock Price Trends) →
      </Link>
      {/* ===== end Payments & Subscriptions ===== */}

      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {summary && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Total gross revenue', summary.totalGross, 'text-slate-900'],
            ['Platform commission', summary.totalCommission, 'text-rose-700'],
            ['Net pending payout', summary.netPending, 'text-emerald-800'],
            ['Net already paid', summary.netPaid, 'text-slate-900'],
          ].map(([label, value, color]) => (
            <div key={label} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <p className={`mt-2 text-2xl font-bold ${color}`}>{money(value)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 overflow-x-auto rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-emerald-50 text-xs uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Buyer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3 text-right">Gross</th>
              <th className="px-4 py-3 text-right">Commission</th>
              <th className="px-4 py-3 text-right">Net</th>
              <th className="px-4 py-3">Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-4 py-8 text-center text-slate-500">
                  No transactions yet. Sales will appear here after a buyer checks out.
                </td>
              </tr>
            ) : (
              transactions.map((t) => (
                <tr key={t._id}>
                  <td className="px-4 py-3">{new Date(t.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-mono text-xs">#{String(t.order).slice(-6)}</td>
                  <td className="px-4 py-3">{t.buyerName}</td>
                  <td className="px-4 py-3">
                    {t.items.map((i) => `${i.cropType} (${i.quantityKg} kg)`).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-right">{money(t.grossAmount)}</td>
                  <td className="px-4 py-3 text-right text-rose-700">
                    -{money(t.commissionAmount)} ({Math.round(t.commissionRate * 100)}%)
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{money(t.netAmount)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        t.payoutStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {t.payoutStatus}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default FarmerEarnings
