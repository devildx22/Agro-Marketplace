import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

function BuyerDashboard() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const [listings, setListings] = useState([])
  const [orders, setOrders] = useState([])
  const [quantities, setQuantities] = useState({})
  const [orderMessage, setOrderMessage] = useState('')
  const [orderError, setOrderError] = useState('')
  const [placingId, setPlacingId] = useState(null)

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

  async function loadListingsAndOrders() {
    const [listingsResponse, ordersResponse] = await Promise.all([
      api.get('/listings'),
      api.get('/orders/my-orders'),
    ])
    setListings(listingsResponse.data.data || [])
    setOrders(ordersResponse.data.data || [])
  }

  useEffect(() => {
    loadListingsAndOrders().catch((requestError) => {
      setOrderError(requestError.response?.data?.message || 'Unable to load produce listings.')
    })
  }, [])

  async function placeBulkOrder(listing) {
    const quantityKg = Number(quantities[listing._id])
    setOrderMessage('')
    setOrderError('')

    if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
      setOrderError('Please enter a quantity greater than 0 kg.')
      return
    }
    if (quantityKg > listing.quantityKg) {
      setOrderError(`Only ${listing.quantityKg} kg of ${listing.cropType} is available.`)
      return
    }

    setPlacingId(listing._id)
    try {
      const { data } = await api.post('/orders', {
        produceId: listing._id,
        quantityKg,
      })
      setOrderMessage(
        `${data.message} Order: ${quantityKg} kg ${listing.cropType}, total ৳${data.data.totalPrice}, status: ${data.data.status}.`
      )
      setQuantities((current) => ({ ...current, [listing._id]: '' }))
      await loadListingsAndOrders()
    } catch (requestError) {
      setOrderError(requestError.response?.data?.message || 'Failed to place order. Please try again.')
    } finally {
      setPlacingId(null)
    }
  }

  if (error) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!profile) return <p className="text-center text-slate-500">Loading your profile…</p>

  return (
    <section className="mx-auto max-w-5xl">
      <div className="rounded-3xl bg-emerald-800 p-7 text-white sm:p-10">
        <span className="text-sm font-semibold uppercase tracking-wider text-emerald-200">Buyer workspace</span>
        <h1 className="mt-2 text-3xl font-bold">Welcome, {profile.name}</h1>
        <p className="mt-2 text-emerald-100">Your marketplace profile is ready to find fresh local produce.</p>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {[
          ['Name', profile.name],
          ['Retail shop', profile.retailShopName || 'Not provided'],
          ['District', profile.district || 'Not provided'],
          ['Account status', profile.status],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-2 text-lg font-semibold capitalize text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-2xl font-bold text-slate-900">Available Produce — Place a Bulk Order</h2>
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

      {listings.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-emerald-100 bg-white p-5 text-slate-500 shadow-sm">
          No produce listings are available yet.
        </p>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {listings.map((listing) => {
            const quantityKg = Number(quantities[listing._id]) || 0
            const soldOut = listing.quantityKg <= 0
            return (
              <article key={listing._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h3 className="text-xl font-bold capitalize text-slate-900">{listing.cropType}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Farmer: {listing.farmerName} · District: {listing.district}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  Available: <span className="font-semibold">{listing.quantityKg} kg</span>
                  {' · '}Price: <span className="font-semibold">৳{listing.pricePerKg}/kg</span>
                </p>

                <label className="mt-4 block text-sm font-medium text-slate-700">
                  Bulk quantity (kg)
                  <input
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 disabled:bg-slate-100"
                    type="number"
                    min="0"
                    step="any"
                    max={listing.quantityKg}
                    value={quantities[listing._id] || ''}
                    onChange={(event) =>
                      setQuantities((current) => ({ ...current, [listing._id]: event.target.value }))
                    }
                    disabled={soldOut}
                    placeholder="e.g. 100"
                  />
                </label>

                {quantityKg > 0 && (
                  <p className="mt-2 text-sm font-medium text-emerald-800">
                    Total: ৳{quantityKg * listing.pricePerKg}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => placeBulkOrder(listing)}
                  disabled={soldOut || placingId === listing._id}
                  className="mt-4 w-full rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {soldOut ? 'Out of Stock' : placingId === listing._id ? 'Placing order…' : 'Place Bulk Order'}
                </button>
              </article>
            )
          })}
        </div>
      )}

      <h2 className="mt-10 text-2xl font-bold text-slate-900">My Orders</h2>
      {orders.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-emerald-100 bg-white p-5 text-slate-500 shadow-sm">
          You have not placed any orders yet.
        </p>
      ) : (
        <div className="mt-5 grid gap-4">
          {orders.map((order) => (
            <article
              key={order._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm"
            >
              <div>
                <h3 className="font-bold capitalize text-slate-900">
                  {order.quantityKg} kg {order.cropType}
                </h3>
                <p className="text-sm text-slate-600">
                  Farmer: {order.farmerName} · Total: ৳{order.totalPrice}
                </p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                {order.status}
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default BuyerDashboard
