import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

function FarmerDashboard() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  // Module 2 (Member 2 - Daud): Order Management Dashboard
  const [orders, setOrders] = useState([])
  const [orderMessage, setOrderMessage] = useState('')
  const [orderError, setOrderError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => setProfile(data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Unable to load your profile.')
        if (requestError.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          navigate('/login', { replace: true })
        }
      })
  }, [navigate])

  async function loadOrders() {
    const { data } = await api.get('/orders/farmer-orders')
    setOrders(data.data || [])
  }

  useEffect(() => {
    loadOrders().catch((requestError) => {
      setOrderError(requestError.response?.data?.message || 'Unable to load incoming orders.')
    })
  }, [])

  async function updateOrderStatus(order, status) {
    setOrderMessage('')
    setOrderError('')
    setUpdatingId(order._id)

    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status })
      setOrderMessage(data.message)
      await loadOrders()
    } catch (requestError) {
      setOrderError(requestError.response?.data?.message || 'Failed to update order status.')
    } finally {
      setUpdatingId(null)
    }
  }

  if (error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!profile) return <p className="text-center text-slate-500">Loading your profile…</p>

  const statusStyles = {
    Pending: 'bg-amber-100 text-amber-800',
    Approved: 'bg-emerald-100 text-emerald-800',
    Rejected: 'bg-rose-100 text-rose-800',
    Canceled: 'bg-slate-200 text-slate-700',
  }

  return (
    <section className="mx-auto max-w-5xl">
      <div className="rounded-3xl bg-emerald-800 p-7 text-white sm:p-10">
        <span className="text-sm font-semibold uppercase tracking-wider text-emerald-200">Farmer workspace</span>
        <h1 className="mt-2 text-3xl font-bold">Welcome, {profile.name}</h1>
        <p className="mt-2 text-emerald-100">Your marketplace profile is ready for the next growing season.</p>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {[
          ['Name', profile.name],
          ['Farm', profile.farmName || 'Not provided'],
          ['District', profile.district || 'Not provided'],
          ['Account status', profile.status],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-2 text-lg font-semibold capitalize text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-2xl font-bold text-slate-900">Incoming Bulk Orders</h2>
      {orderMessage && (
        <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          {orderMessage}
        </p>
      )}
      {orderError && (
        <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {orderError}
        </p>
      )}

      {orders.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-emerald-100 bg-white p-5 text-slate-500 shadow-sm">
          No incoming orders yet. Orders placed by buyers for your listings will appear here.
        </p>
      ) : (
        <div className="mt-5 grid gap-4">
          {orders.map((order) => (
            <article key={order._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold capitalize text-slate-900">
                    {order.quantityKg} kg {order.cropType}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Buyer: {order.buyerName} · Total: ৳{order.totalPrice} ·{' '}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${statusStyles[order.status] || statusStyles.Canceled}`}
                >
                  {order.status}
                </span>
              </div>

              {order.status === 'Pending' && (
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(order, 'Approved')}
                    disabled={updatingId === order._id}
                    className="flex-1 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updatingId === order._id ? 'Updating…' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateOrderStatus(order, 'Rejected')}
                    disabled={updatingId === order._id}
                    className="flex-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default FarmerDashboard
