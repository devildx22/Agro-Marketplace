import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { addToCart, getListings } from '../services/api'

function BrowseProduce() {
  const [listings, setListings] = useState([])
  const [quantities, setQuantities] = useState({})
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null) // { type: 'success' | 'error', text }
  const [addingId, setAddingId] = useState(null)

  useEffect(() => {
    getListings()
      .then(({ data }) => setListings(data.data))
      .catch((err) => setLoadError(err.response?.data?.error || 'Unable to load produce.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleAdd(item) {
    const qty = parseFloat(quantities[item._id] ?? 1)
    if (!Number.isFinite(qty) || qty <= 0) {
      setNotice({ type: 'error', text: 'Enter a quantity greater than 0.' })
      return
    }

    setAddingId(item._id)
    setNotice(null)
    try {
      await addToCart(item._id, qty)
      setNotice({ type: 'success', text: `Added ${qty} kg of ${item.cropType} to your cart.` })
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Could not add to cart.' })
    } finally {
      setAddingId(null)
    }
  }

  const visible = listings.filter((item) =>
    item.cropType.toLowerCase().includes(search.trim().toLowerCase())
  )

  if (loading) return <p className="text-center text-slate-500">Loading produce…</p>
  if (loadError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{loadError}</p>

  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-emerald-900">Fresh produce</h1>
          <p className="mt-1 text-slate-600">Add produce from any farmer to one cart.</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crop…"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <Link to="/buyer/cart" className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
            View cart
          </Link>
        </div>
      </div>

      {notice && (
        <p
          role="alert"
          className={`mt-4 rounded-xl p-3 text-sm ${
            notice.type === 'success' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {notice.text}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="mt-8 text-center text-slate-500">No produce found.</p>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <div key={item._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">{item.cropType}</h2>
              <p className="text-sm text-slate-500">by {item.farmerName} · {item.district}</p>
              <p className="mt-3 text-2xl font-bold text-emerald-800">
                ৳{item.pricePerKg}
                <span className="text-sm font-medium text-slate-500"> / kg</span>
              </p>
              <p className="text-sm text-slate-600">{item.quantityKg} kg available</p>

              <div className="mt-4 flex items-center gap-2">
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  max={item.quantityKg}
                  value={quantities[item._id] ?? 1}
                  onChange={(e) => setQuantities({ ...quantities, [item._id]: e.target.value })}
                  disabled={item.quantityKg <= 0}
                  className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-sm"
                  aria-label={`Quantity in kg for ${item.cropType}`}
                />
                <span className="text-sm text-slate-500">kg</span>
                <button
                  type="button"
                  onClick={() => handleAdd(item)}
                  disabled={item.quantityKg <= 0 || addingId === item._id}
                  className="ml-auto rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {item.quantityKg <= 0 ? 'Out of stock' : addingId === item._id ? 'Adding…' : 'Add to cart'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default BrowseProduce
