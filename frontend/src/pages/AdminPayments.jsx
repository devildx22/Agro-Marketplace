import { useEffect, useState } from 'react'
import { approvePayment, getPendingPayments, rejectPayment } from '../services/manualPaymentApi'

function AdminPayments() {
  const [payments, setPayments] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = () =>
    getPendingPayments()
      .then(({ data }) => setPayments(data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load payments.'))

  useEffect(() => { load() }, [])

  async function act(id, kind) {
    setBusyId(id)
    setError('')
    try {
      if (kind === 'approve') await approvePayment(id)
      else await rejectPayment(id, window.prompt('Reason for rejecting (optional):') || '')
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.')
    } finally {
      setBusyId('')
    }
  }

  if (!payments && error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!payments) return <p className="text-center text-slate-500">Loading payments…</p>

  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-bold text-emerald-900">Payments to review</h1>
      <p className="mt-1 text-slate-600">Compare each TrxID with your bKash, Nagad or bank statement before approving.</p>

      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {payments.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-emerald-100 bg-white p-8 text-center text-slate-600 shadow-sm">
          Nothing waiting for review.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {payments.map((p) => (
            <div key={p._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="text-sm text-slate-700">
                  <p className="text-lg font-bold text-slate-900">
                    ৳{p.amount.toFixed(2)} · {p.purpose === 'subscription' ? `Subscription (${p.plan})` : 'Order payment'}
                  </p>
                  <p>{p.user?.name} ({p.user?.role}) · {p.user?.phone}</p>
                  <p>
                    {p.manualMethod?.toUpperCase()} from <b>{p.senderNumber}</b>
                  </p>
                  <p>TrxID: <span className="font-mono font-bold">{p.manualTrxId}</span></p>
                  <p className="text-xs text-slate-500">{new Date(p.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === p._id}
                    onClick={() => act(p._id, 'approve')}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p._id}
                    onClick={() => act(p._id, 'reject')}
                    className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminPayments
