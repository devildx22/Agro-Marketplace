import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DeliveryTimeline from '../components/DeliveryTimeline'
import FarmerReviews from '../components/FarmerReviews'
import ListingModal from '../components/ListingModal'
import PriceTrends from '../components/PriceTrends'
import WeatherForecast from '../components/WeatherForecast'
import SubscriptionGate from '../components/SubscriptionGate'
import api from '../services/api'

const RouteMapModal = lazy(() => import('../components/RouteMapModal'))

// Member-1, Rifat (Module 3B - Farmer Incoming Orders & Delivery Status Controls)
const deliverySteps = {
  Pending: { next: 'Processing', label: 'Start Processing' },
  Processing: { next: 'Dispatched', label: 'Dispatch Order' },
  Dispatched: { next: 'Delivered', label: 'Mark Delivered' },
}

function FarmerDashboard() {
  const [profile, setProfile] = useState(null)
  const [listings, setListings] = useState([])
  const [orders, setOrders] = useState([])
  const [activeTab, setActiveTab] = useState('listings')
  const [editingListing, setEditingListing] = useState(null)
  const [showListingModal, setShowListingModal] = useState(false)
  const [routeOrder, setRouteOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingOrderId, setUpdatingOrderId] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    api.get('/auth/me')
      .then(async ({ data }) => {
        if (!active) return
        setProfile(data)
        const [listingResponse, orderResponse] = await Promise.all([
          api.get('/listings', { params: { farmerId: data._id } }),
          api.get('/orders/my-orders'),
        ])
        if (active) {
          setListings(listingResponse.data.data)
          setOrders(orderResponse.data)
        }
      })
      .catch((requestError) => {
        if (!active) return
        setError(requestError.response?.data?.message || 'Unable to load your farmer workspace.')
        if (requestError.response?.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          navigate('/login', { replace: true })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [navigate])

  const inventory = useMemo(() => ({
    stock: listings.reduce((sum, listing) => sum + listing.quantityKg, 0),
    value: listings.reduce((sum, listing) => sum + listing.quantityKg * listing.pricePerKg, 0),
  }), [listings])

  // Member-1, Rifat (Module 1 - Farmer Listing CRUD & KPI Cards)
  function handleListingSaved(savedListing) {
    setListings((current) => {
      const exists = current.some((listing) => listing._id === savedListing._id)
      return exists
        ? current.map((listing) => listing._id === savedListing._id ? savedListing : listing)
        : [savedListing, ...current]
    })
  }

  // Member-1, Rifat (Module 1 - Farmer Listing CRUD & KPI Cards)
  async function deleteListing(listing) {
    if (!window.confirm(`Delete the ${listing.cropType} listing?`)) return
    setError('')
    try {
      await api.delete(`/listings/${listing._id}`)
      setListings((current) => current.filter((item) => item._id !== listing._id))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete this listing.')
    }
  }

  // Module 2 (Member 2 - Daud): approve / reject incoming bulk orders
  async function decideOrder(order, status) {
    setUpdatingOrderId(order._id)
    setError('')
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status })
      setOrders((current) => current.map((item) => item._id === order._id ? data.data : item))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to update order status.')
    } finally {
      setUpdatingOrderId('')
    }
  }

  // Member-1, Rifat (Module 3B - Farmer Incoming Orders & Delivery Status Controls)
  async function advanceOrder(order) {
    const nextStep = deliverySteps[order.deliveryStatus]
    if (!nextStep) return
    setUpdatingOrderId(order._id)
    setError('')
    try {
      const { data } = await api.put(`/orders/${order._id}/status`, { deliveryStatus: nextStep.next })
      setOrders((current) => current.map((item) => item._id === data._id ? data : item))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update delivery status.')
    } finally {
      setUpdatingOrderId('')
    }
  }

  if (loading) return <p className="py-16 text-center text-slate-500">Loading your farmer workspace…</p>
  if (!profile) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error || 'Unable to load your profile.'}</p>

  const coordinates = profile.location?.coordinates || [90.4125, 23.8103]

  const statusStyles = {
    Pending: 'bg-amber-100 text-amber-800',
    Approved: 'bg-emerald-100 text-emerald-800',
    Rejected: 'bg-rose-100 text-rose-800',
    Canceled: 'bg-slate-200 text-slate-700',
  }

  return (
    <section>
      <div className="rounded-3xl bg-gradient-to-r from-emerald-900 to-emerald-700 p-6 text-white shadow-sm sm:p-9">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-emerald-200">Farmer workspace</span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{profile.name}</h1>
            <p className="mt-2 text-emerald-100">{profile.farmName || 'Your farm'} · {profile.district || 'District not set'}</p>
          </div>
          <p className="rounded-xl bg-white/10 px-4 py-3 text-sm text-emerald-50">
            Farm coordinates <span className="font-semibold">[{coordinates[0]}, {coordinates[1]}]</span>
          </p>
        </div>
      </div>

      <WeatherForecast coordinates={coordinates} />

      <div className="mt-6 flex gap-2 border-b border-emerald-100">
        {[
          ['listings', 'Product Listings'],
          ['orders', `Incoming Orders${orders.length ? ` (${orders.length})` : ''}`],
          ['trends', 'Price Trends'],
          ['reviews', 'My Reviews'],
        ].map(([tab, title]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${
              activeTab === tab ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {activeTab === 'reviews' ? (
        <FarmerReviews farmerId={profile._id} />
      ) : activeTab === 'trends' ? (
        <SubscriptionGate><PriceTrends /></SubscriptionGate>
      ) : activeTab === 'listings' ? (
        <div className="pt-6">
          {/* Member-1, Rifat (Module 1 - Farmer Listing CRUD & KPI Cards) */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ['Active listings', listings.length.toLocaleString()],
              ['Available stock', `${inventory.stock.toLocaleString()} kg`],
              ['Inventory value', `৳${inventory.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-emerald-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Your crops</h2>
              <p className="mt-1 text-sm text-slate-500">Manage available produce and pricing.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingListing(null)
                setShowListingModal(true)
              }}
              className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              + Add New Crop
            </button>
          </div>

          {listings.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-800">No crop listings yet</p>
              <p className="mt-1 text-sm text-slate-500">Add your first crop to make it visible to nearby buyers.</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {listings.map((listing) => (
                <article key={listing._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{listing.cropType}</h3>
                      <p className="mt-1 text-sm text-slate-500">{listing.district}</p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">Available</span>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-xs text-slate-500">Stock</p>
                      <p className="mt-1 font-bold text-slate-900">{listing.quantityKg} kg</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-xs text-slate-500">Price</p>
                      <p className="mt-1 font-bold text-slate-900">৳{listing.pricePerKg}/kg</p>
                    </div>
                  </div>
                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingListing(listing)
                        setShowListingModal(true)
                      }}
                      className="flex-1 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteListing(listing)}
                      className="flex-1 rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 pt-6">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-800">No incoming orders</p>
              <p className="mt-1 text-sm text-slate-500">Orders placed for your listings will appear here.</p>
            </div>
          ) : orders.map((order) => {
            const nextStep = deliverySteps[order.deliveryStatus]
            const route = {
              farmCoordinates: order.farmCoordinates,
              buyerCoordinates: order.buyerCoordinates,
              farmName: order.farmerName,
              farmDistrict: order.farmDistrict,
              buyerName: order.buyerName,
              buyerShopName: order.buyerShopName,
              buyerAddress: order.buyerAddress,
              distanceKm: order.distanceKm,
            }
            return (
              <article key={order._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                {/* Member-1, Rifat (Module 3B - Farmer Incoming Orders & Delivery Status Controls) */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{order.cropType}</h3>
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">{order.deliveryStatus}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[order.status || 'Pending']}`}>Approval: {order.status || 'Pending'}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{order.quantityKg} kg · Total ৳{order.totalPrice.toLocaleString()}</p>
                    <p className="mt-1 text-sm text-slate-600">Buyer: <span className="font-semibold text-slate-800">{order.buyerName}</span>{order.buyerShopName ? ` · ${order.buyerShopName}` : ''}</p>
                    <p className="mt-1 text-sm text-slate-500">{order.buyerAddress || 'Address not provided'} · {order.distanceKm.toFixed(1)} km</p>
                  </div>
                  <button type="button" onClick={() => setRouteOrder(route)} className="h-fit rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                    View Route Map
                  </button>
                </div>
                <div className="mt-5">
                  {/* Member-1, Rifat (Module 3B - Farmer Incoming Orders & Delivery Status Controls) */}
                  <DeliveryTimeline status={order.deliveryStatus} updatedAt={order.updatedAt} />
                </div>
                {(order.status || 'Pending') === 'Pending' && (
                  <div className="mt-4 flex gap-2">
                    <button type="button" disabled={updatingOrderId === order._id} onClick={() => decideOrder(order, 'Approved')} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">Approve Order</button>
                    <button type="button" disabled={updatingOrderId === order._id} onClick={() => decideOrder(order, 'Rejected')} className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">Reject Order</button>
                  </div>
                )}
                {/* Member-1, Rifat (Module 3B - Farmer Incoming Orders & Delivery Status Controls) */}
                {order.status === 'Approved' && nextStep && (
                  <button
                    type="button"
                    disabled={updatingOrderId === order._id}
                    onClick={() => advanceOrder(order)}
                    className="mt-4 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {updatingOrderId === order._id ? 'Updating…' : nextStep.label}
                  </button>
                )}
              </article>
            )
          })}
        </div>
      )}

      {showListingModal && (
        <ListingModal
          farmer={profile}
          listing={editingListing}
          onClose={() => setShowListingModal(false)}
          onSaved={handleListingSaved}
        />
      )}
      {routeOrder && (
        <Suspense fallback={<p className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/50 text-white">Loading route map…</p>}>
          {/* Member-1, Rifat (Module 3B - Farmer Incoming Orders & Delivery Status Controls) */}
          <RouteMapModal route={routeOrder} onClose={() => setRouteOrder(null)} />
        </Suspense>
      )}
    </section>
  )
}

export default FarmerDashboard
