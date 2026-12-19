import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import OtpVerify from '../components/OtpVerify'
import { getMySubscription, getPlans, startSubscription } from '../services/paymentApi'

const money = (n) => `৳${Number(n || 0).toFixed(0)}`

function Subscription() {
  const [plans, setPlans] = useState([])
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [busyPlan, setBusyPlan] = useState('')
  const [otp, setOtp] = useState(null)

  useEffect(() => {
    Promise.all([getPlans(), getMySubscription()])
      .then(([plansRes, statusRes]) => {
        setPlans(plansRes.data)
        setStatus(statusRes.data)
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load subscription details.'))
  }, [])

  async function subscribe(plan) {
    if (!otp) {
      setError('Verify your phone number with the OTP box first.')
      return
    }
    setBusyPlan(plan)
    setError('')
    try {
      const { data } = await startSubscription(plan, otp)
      window.location.href = data.gatewayUrl
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the payment.')
      setBusyPlan('')
    }
  }

  if (!status && error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!status) return <p className="text-center text-slate-500">Loading subscription…</p>

  return (
    <section className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-emerald-900">Premium subscription</h1>
        <Link to="/farmer/earnings" className="text-sm font-semibold text-emerald-800 hover:underline">← Earnings</Link>
      </div>
      <p className="mt-1 text-slate-600">Unlocks the Price Trends dashboard.</p>

      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      <div className={`mt-5 rounded-2xl p-6 text-white ${status.active ? 'bg-emerald-800' : 'bg-slate-700'}`}>
        {status.active ? (
          <>
            <p className="text-sm text-emerald-200">Active · {status.plan} plan</p>
            <p className="mt-1 text-2xl font-bold">{status.daysLeft} day(s) left</p>
            <p className="text-sm text-emerald-100">Expires {new Date(status.expiresAt).toLocaleDateString()}</p>
          </>
        ) : (
          <>
            <p className="text-lg font-bold">No active subscription</p>
            <p className="text-sm text-slate-200">
              {status.expiresAt ? `Expired on ${new Date(status.expiresAt).toLocaleDateString()}` : 'Choose a plan below.'}
            </p>
          </>
        )}
      </div>

      <div className="mt-5">
        <OtpVerify purpose="checkout" onVerified={setOtp} />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {plans.map((plan) => (
          <div key={plan.key} className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">{plan.label}</h2>
            <p className="mt-2 text-3xl font-bold text-emerald-800">{money(plan.price)}</p>
            <p className="text-sm text-slate-500">for {plan.days} days</p>
            <button
              type="button"
              disabled={busyPlan === plan.key || !otp}
              onClick={() => subscribe(plan.key)}
              className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {busyPlan === plan.key ? 'Redirecting…' : !otp ? 'Verify phone to subscribe' : status.active ? 'Renew / extend' : 'Subscribe'}
            </button>
            {/* ===== Manual Payments (Member 3) ===== */}
            <Link
              to={`/pay/manual?purpose=subscription&plan=${plan.key}&amount=${plan.price}`}
              className="mt-2 block w-full rounded-lg border border-emerald-300 px-4 py-2.5 text-center text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              Pay by bKash / bank
            </Link>
            {/* ===== end Manual Payments ===== */}
          </div>
        ))}
      </div>
    </section>
  )
}

export default Subscription
