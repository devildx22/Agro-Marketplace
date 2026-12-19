import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMySubscription } from '../services/paymentApi'

function SubscriptionGate({ children }) {
  const [status, setStatus] = useState(null)

  useEffect(() => {
    getMySubscription()
      .then(({ data }) => setStatus(data))
      .catch(() => setStatus({ active: false }))
  }, [])

  if (!status) return <p className="pt-6 text-center text-slate-500">Checking your subscription…</p>
  if (!status.active) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-emerald-300 bg-white p-10 text-center">
        <p className="text-lg font-bold text-slate-900">Price Trends is a premium feature</p>
        <p className="mt-1 text-sm text-slate-500">Subscribe monthly or yearly to unlock the Price-Trend dashboard.</p>
        <Link to="/farmer/subscription" className="mt-4 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
          View plans
        </Link>
      </div>
    )
  }
  return children
}

export default SubscriptionGate
