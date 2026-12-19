import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import OtpVerify from '../components/OtpVerify'
import { getPayableOrders, startOrderPayment } from '../services/paymentApi'

const money = (n) => `৳${Number(n || 0).toFixed(2)}`

function Payments() {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [payingId, setPayingId] = useState('')
  const [otp, setOtp] = useState(null)

  useEffect(() => {
    getPayableOrders()
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load your orders.'))
  }, [])

  async function pay(order) {
    if (!otp) {
      setError('Verify your phone number with the OTP box first.')
      return
    }
    setPayingId(order._id)
    setError('')
    try {
      const { data } = await startOrderPayment(order._id, otp)
      window.location.href = data.gatewayUrl
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the payment.')
      setPayingId('')
    }
  }

  if (!orders && error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!orders) return <p className="text-center text-slate-500">Loading your orders…</p>

  return (
    <section className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-emerald-900">Payments</h1>
        <Link to="/buyer/cart" className="text-sm font-semibold text-emerald-800 hover:underline">← Back to cart</Link>
      </div>

      <div className="mt-5">
        <OtpVerify purpose="checkout" onVerified={setOtp} />
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {orders.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-emerald-100 bg-white p-8 text-center text-slate-600 shadow-sm">
          No orders yet. Check out your cart first.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    Order #{String(order._id).slice(-6)} · {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {order.items.map((i) => `${i.cropType} (${i.quantityKg} kg)`).join(', ')}
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{money(order.totalAmount)}</p>
                </div>
                {order.paid ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">Paid</span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {/* ===== Manual Payments (Member 3) ===== */}
                    <Link
                      to={`/pay/manual?purpose=order&orderId=${order._id}&amount=${order.totalAmount}`}
                      className="rounded-lg border border-emerald-300 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                    >
                      Pay by bKash / bank
                    </Link>
                    {/* ===== end Manual Payments ===== */}
                    <button
                      type="button"
                      disabled={payingId === order._id || !otp}
                      onClick={() => pay(order)}
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {payingId === order._id ? 'Redirecting…' : otp ? 'Pay now' : 'Verify phone to pay'}
                    </button>
                  </div>
                )}
              </div>
              {order.paid && order.payment && (
                <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-slate-600">
                  Platform fee deducted: <b>{money(order.payment.platformFee)}</b> · Farmers receive:{' '}
                  <b>{money(order.payment.farmerPayout)}</b> · Ref {order.payment.tranId}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default Payments
