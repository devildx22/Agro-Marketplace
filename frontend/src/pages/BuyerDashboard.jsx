import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import DeliveryTimeline from '../components/DeliveryTimeline'
import ReviewModal from '../components/ReviewModal'
import CropRecommendations from '../components/CropRecommendations'
import api from '../services/api'
import {
  buyerPin,
  calculateDistanceKm,
  estimateDeliveryMinutes,
  farmPin,
  toLeafletPosition,
} from '../utils/mapHelpers'

const RouteMapModal = lazy(() => import('../components/RouteMapModal'))
const initialFilters = { cropType: '', district: '', maxPrice: '', radiusKm: 50 }

// Member-1, Rifat (Module 3A - Live Leaflet Map & Route Polyline)
function SelectedRouteBounds({ farmPosition, buyerPosition }) {
  const map = useMap()
  const farmLatitude = farmPosition?.[0]
  const farmLongitude = farmPosition?.[1]
  const buyerLatitude = buyerPosition[0]
  const buyerLongitude = buyerPosition[1]

  useEffect(() => {
    if (farmLatitude !== undefined && farmLongitude !== undefined) {
      map.fitBounds(
        [[farmLatitude, farmLongitude], [buyerLatitude, buyerLongitude]],
        { padding: [40, 40], maxZoom: 11 },
      )
    }
  }, [map, farmLatitude, farmLongitude, buyerLatitude, buyerLongitude])

  return null
}

// Member-1, Rifat (Module 2 - Geo-Spatial Radius Search & Order Placement)
function makeSearchParams(profile, filters) {
  const coordinates = profile?.location?.coordinates || [90.4125, 23.8103]
  const params = {
    lng: coordinates[0],
    lat: coordinates[1],
    radiusKm: filters.radiusKm,
  }
  if (filters.cropType.trim()) params.cropType = filters.cropType.trim()
  if (filters.district.trim()) params.district = filters.district.trim()
  if (filters.maxPrice !== '') params.maxPrice = filters.maxPrice
  return params
}

function BuyerDashboard() {
  const [profile, setProfile] = useState(null)
  const [listings, setListings] = useState([])
  const [orders, setOrders] = useState([])
  const [activeTab, setActiveTab] = useState('search')
  const [filters, setFilters] = useState(initialFilters)
  const [selectedListingId, setSelectedListingId] = useState('')
  const [quantities, setQuantities] = useState({})
  const [routeOrder, setRouteOrder] = useState(null)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [refreshingOrders, setRefreshingOrders] = useState(false)
  const [orderingListingId, setOrderingListingId] = useState('')
  const [reviewInfo, setReviewInfo] = useState({})
  const [reviewTarget, setReviewTarget] = useState(null)

  useEffect(() => {
    api.get('/reviews/my-orders')
      .then(({ data }) => setReviewInfo(Object.fromEntries(data.orders.map((item) => [item.id, item]))))
      .catch(() => {})
  }, [orders])

  async function openReview(order, info) {
    let existing = null
    if (info?.reviewAction === 'REVIEWED') {
      try {
        existing = (await api.get(`/reviews/order/${order._id}`)).data
      } catch {
        existing = null
      }
    }
    setReviewTarget({ order, existing })
  }
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    api.get('/auth/me')
      .then(async ({ data }) => {
        if (!active) return
        setProfile(data)
        const [listingResult, orderResult] = await Promise.allSettled([
          api.get('/listings/search/nearby', { params: makeSearchParams(data, initialFilters) }),
          api.get('/orders/my-orders'),
        ])
        if (!active) return
        if (listingResult.status === 'fulfilled') {
          setListings(listingResult.value.data.data)
          setSelectedListingId(listingResult.value.data.data[0]?._id || '')
        } else {
          setError(listingResult.reason.response?.data?.message || 'Unable to search nearby produce.')
        }
        if (orderResult.status === 'fulfilled') {
          setOrders(orderResult.value.data)
        } else {
          setError((current) => current || orderResult.reason.response?.data?.message || 'Unable to load your orders.')
        }
      })
      .catch((requestError) => {
        if (!active) return
        setError(requestError.response?.data?.message || 'Unable to load your buyer workspace.')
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

  const coordinates = profile?.location?.coordinates || [90.4125, 23.8103]
  const buyerPosition = toLeafletPosition(coordinates)
  const selectedListing = useMemo(
    () => listings.find((listing) => listing._id === selectedListingId),
    [listings, selectedListingId],
  )
  const selectedFarmPosition = selectedListing
    ? toLeafletPosition(selectedListing.location.coordinates)
    : null
  const selectedDistance = selectedListing
    ? calculateDistanceKm(selectedListing.location.coordinates, coordinates)
    : null
  const estimatedMinutes = selectedDistance === null ? null : estimateDeliveryMinutes(selectedDistance)

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  // Member-1, Rifat (Module 2 - Geo-Spatial Radius Search & Order Placement)
  async function searchProduce(event) {
    event.preventDefault()
    setSearching(true)
    setError('')
    try {
      const { data } = await api.get('/listings/search/nearby', {
        params: makeSearchParams(profile, filters),
      })
      setListings(data.data)
      setSelectedListingId((current) => (
        data.data.some((listing) => listing._id === current)
          ? current
          : data.data[0]?._id || ''
      ))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to search nearby produce.')
    } finally {
      setSearching(false)
    }
  }

  // Member-1, Rifat (Module 2 - Geo-Spatial Radius Search & Order Placement)
  async function resetFilters() {
    setFilters(initialFilters)
    setSearching(true)
    setError('')
    try {
      const { data } = await api.get('/listings/search/nearby', {
        params: makeSearchParams(profile, initialFilters),
      })
      setListings(data.data)
      setSelectedListingId(data.data[0]?._id || '')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load nearby produce.')
    } finally {
      setSearching(false)
    }
  }

  // Member-1, Rifat (Module 3B - Buyer Order Tracking & Delivery Timeline)
  async function refreshOrders() {
    setRefreshingOrders(true)
    setError('')
    try {
      const { data } = await api.get('/orders/my-orders')
      setOrders(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to refresh your orders.')
    } finally {
      setRefreshingOrders(false)
    }
  }

  async function downloadInvoice(order) {
    try {
      const { data } = await api.get(`/orders/${order._id}/invoice`, { responseType: 'text' })
      const win = window.open('', '_blank')
      if (win) { win.document.write(data); win.document.close() }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Invoice is available only for Approved orders.')
    }
  }

  // Member-1, Rifat (Module 2 - Geo-Spatial Radius Search & Order Placement)
  async function placeOrder(listing) {
    const quantityKg = Number(quantities[listing._id] || 1)
    if (!Number.isFinite(quantityKg) || quantityKg <= 0 || quantityKg > listing.quantityKg) {
      setError(`Enter a quantity from 0.1 to ${listing.quantityKg} kg.`)
      return
    }

    setOrderingListingId(listing._id)
    setError('')
    setToast('')
    try {
      const { data } = await api.post('/orders', {
        listingId: listing._id,
        quantityKg,
        buyerCoordinates: coordinates,
      })
      setListings((current) => current
        .map((item) => item._id === listing._id
          ? { ...item, quantityKg: item.quantityKg - quantityKg }
          : item)
        .filter((item) => item.quantityKg > 0))
      setToast(`${data.cropType} bulk order placed. Waiting for farmer approval (status: ${data.status}).`)
      setOrders((current) => [data, ...current])
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to place this order.')
    } finally {
      setOrderingListingId('')
    }
  }

  // Member-1, Rifat (Module 3A - Live Leaflet Map & Route Polyline)
  function listingRoute(listing) {
    return {
      farmCoordinates: listing.location.coordinates,
      buyerCoordinates: coordinates,
      farmName: listing.farmerName,
      farmDistrict: listing.district,
      buyerName: profile.name,
      buyerShopName: profile.retailShopName,
      buyerAddress: profile.retailAddress,
      distanceKm: calculateDistanceKm(listing.location.coordinates, coordinates),
    }
  }

  if (loading) return <p className="py-16 text-center text-slate-500">Loading your buyer workspace…</p>
  if (!profile) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{error || 'Unable to load your profile.'}</p>

  return (
    <section>
      <div className="rounded-3xl bg-gradient-to-r from-emerald-900 to-emerald-700 p-6 text-white shadow-sm sm:p-9">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-emerald-200">Buyer workspace</span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{profile.name}</h1>
            <p className="mt-2 text-emerald-100">{profile.retailShopName || 'Local buyer'} · {profile.district || 'District not set'}</p>
          </div>
          <p className="rounded-xl bg-white/10 px-4 py-3 text-sm text-emerald-50">
            Buyer coordinates <span className="font-semibold">[{coordinates[0]}, {coordinates[1]}]</span>
          </p>
        </div>
      </div>

      <div className="mt-6 flex gap-2 border-b border-emerald-100">
        {[
          ['search', 'Find Produce'],
          ['orders', `My Orders${orders.length ? ` (${orders.length})` : ''}`],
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

      {toast && (
        <div role="status" className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
          {toast}
          <button type="button" onClick={() => setToast('')} className="px-2 text-lg leading-none" aria-label="Dismiss confirmation">×</button>
        </div>
      )}
      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {activeTab === 'search' ? (
        <div className="pt-6">
          <CropRecommendations
            onPick={(cropType) => {
              setFilters((current) => ({ ...current, cropType }))
              setToast(`Crop set to ${cropType}. Press Search nearby to see listings.`)
            }}
          />
          {/* Member-1, Rifat (Module 2 - Geo-Spatial Radius Search & Order Placement) */}
          <form onSubmit={searchProduce} className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="text-xs font-semibold text-slate-600">
                Crop Type
                <input name="cropType" value={filters.cropType} onChange={updateFilter} placeholder="Potato, Rice…" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                District
                <input name="district" value={filters.district} onChange={updateFilter} placeholder="Any district" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Max Price (৳/kg)
                <input name="maxPrice" type="number" min="0" step="any" value={filters.maxPrice} onChange={updateFilter} placeholder="No limit" className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600" />
              </label>
              <label className="text-xs font-semibold text-slate-600 lg:col-span-2">
                Search Radius <span className="text-emerald-800">{filters.radiusKm} km</span>
                <input name="radiusKm" type="range" min="5" max="200" step="5" value={filters.radiusKm} onChange={updateFilter} className="mt-3 w-full accent-emerald-700" />
                <span className="flex justify-between text-[10px] font-normal text-slate-400"><span>5 km</span><span>200 km</span></span>
              </label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={resetFilters} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Reset</button>
              <button type="submit" disabled={searching} className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{searching ? 'Searching…' : 'Search nearby'}</button>
            </div>
          </form>

          <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(350px,0.9fr)_minmax(480px,1.1fr)]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">Available nearby</h2>
                <span className="text-xs text-slate-500">{listings.length} result{listings.length === 1 ? '' : 's'}</span>
              </div>
              {listings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-8 text-center">
                  <p className="font-semibold text-slate-800">No produce matched</p>
                  <p className="mt-1 text-sm text-slate-500">Try a wider radius or different filters.</p>
                </div>
              ) : listings.map((listing) => {
                const distance = calculateDistanceKm(listing.location.coordinates, coordinates)
                const isSelected = selectedListingId === listing._id
                return (
                  <article key={listing._id} className={`rounded-2xl border bg-white p-4 shadow-sm transition ${isSelected ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-emerald-100'}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">{listing.cropType}</h3>
                        <p className="mt-1 text-xs text-slate-500">{listing.farmerName} · {listing.district}</p>
                      </div>
                      <span className="whitespace-nowrap rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">{distance.toFixed(1)} km</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <span className="text-slate-600">Stock <strong className="text-slate-900">{listing.quantityKg} kg</strong></span>
                      <span className="text-slate-600">Price <strong className="text-slate-900">৳{listing.pricePerKg}/kg</strong></span>
                    </div>
                    {/* Member-1, Rifat (Module 2 - Geo-Spatial Radius Search & Order Placement) */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <button type="button" onClick={() => setSelectedListingId(listing._id)} className="text-xs font-semibold text-emerald-800 hover:underline">
                        Show Route on Map
                      </button>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          aria-label={`Quantity in kilograms for ${listing.cropType}`}
                          min="0.1"
                          max={listing.quantityKg}
                          step="any"
                          value={quantities[listing._id] ?? '1'}
                          onChange={(event) => setQuantities((current) => ({ ...current, [listing._id]: event.target.value }))}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-sm"
                        />
                        <button
                          type="button"
                          disabled={orderingListingId === listing._id}
                          onClick={() => placeOrder(listing)}
                          className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                          {orderingListingId === listing._id ? 'Ordering…' : 'Place Order'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Member-1, Rifat (Module 3A - Live Leaflet Map & Route Polyline) */}
            <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm xl:sticky xl:top-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">Produce map</p>
                  <p className="text-xs text-slate-500">
                    {selectedListing && selectedDistance !== null
                      ? `${selectedDistance.toFixed(1)} km · ~${estimatedMinutes} min to ${selectedListing.farmerName}`
                      : 'Nearby farms and your search radius'}
                  </p>
                </div>
                {selectedListing && <button type="button" onClick={() => setRouteOrder(listingRoute(selectedListing))} className="text-xs font-semibold text-emerald-800 hover:underline">Open route</button>}
              </div>
              <div className="h-[520px] w-full">
                <MapContainer center={buyerPosition} zoom={8} scrollWheelZoom className="h-full w-full">
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Circle
                    center={buyerPosition}
                    radius={Number(filters.radiusKm) * 1000}
                    pathOptions={{ color: '#2563eb', fillColor: '#34d399', fillOpacity: 0.1, weight: 2 }}
                  />
                  <Marker position={buyerPosition} icon={buyerPin}>
                    <Popup>{profile.retailShopName || 'Buyer'} · {profile.name}</Popup>
                  </Marker>
                  <SelectedRouteBounds farmPosition={selectedFarmPosition} buyerPosition={buyerPosition} />
                  {listings.map((listing) => {
                    const position = toLeafletPosition(listing.location.coordinates)
                    return (
                      <Marker key={listing._id} position={position} icon={farmPin} eventHandlers={{ click: () => setSelectedListingId(listing._id) }}>
                        <Popup>
                          <strong>{listing.cropType}</strong>
                          <br />{listing.farmerName} · {listing.district}
                          <br />{listing.quantityKg} kg at ৳{listing.pricePerKg}/kg
                        </Popup>
                      </Marker>
                    )
                  })}
                  {selectedFarmPosition && <Polyline positions={[selectedFarmPosition, buyerPosition]} pathOptions={{ color: '#059669', weight: 4, dashArray: '9 8' }} />}
                </MapContainer>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="pt-6">
          {/* Member-1, Rifat (Module 3B - Buyer Order Tracking & Delivery Timeline) */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Your orders</h2>
              <p className="mt-1 text-sm text-slate-500">Follow each delivery from confirmation to arrival.</p>
            </div>
            <button type="button" onClick={refreshOrders} disabled={refreshingOrders} className="rounded-lg border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60">
              {refreshingOrders ? 'Refreshing…' : 'Refresh Status'}
            </button>
          </div>
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center">
              <p className="font-semibold text-slate-800">No orders yet</p>
              <p className="mt-1 text-sm text-slate-500">Search nearby produce and place your first order.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const route = {
                  farmCoordinates: order.farmCoordinates,
                  buyerCoordinates: order.buyerCoordinates,
                  farmName: order.farmerName,
                  farmDistrict: order.farmDistrict,
                  buyerName: profile.name,
                  buyerShopName: profile.retailShopName,
                  buyerAddress: profile.retailAddress,
                  distanceKm: order.distanceKm,
                }
                return (
                  <article key={order._id} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-900">{order.cropType}</h3>
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">{order.deliveryStatus}</span>
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Approval: {order.status || 'Pending'}</span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{order.quantityKg} kg · Total ৳{order.totalPrice.toLocaleString()}</p>
                        <p className="mt-1 text-sm text-slate-600">Farmer: <span className="font-semibold text-slate-800">{order.farmerName}</span></p>
                        <p className="mt-1 text-sm text-slate-500">{order.distanceKm.toFixed(1)} km delivery distance</p>
                      </div>
                      <div className="flex h-fit flex-col items-stretch gap-2">
                        <button type="button" onClick={() => setRouteOrder(route)} className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                          View Route Map
                        </button>
                        {order.status === 'Approved' && (
                          <button type="button" onClick={() => downloadInvoice(order)} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                            Download Invoice
                          </button>
                        )}
                        {(() => {
                          const info = reviewInfo[order._id]
                          if (order.deliveryStatus !== 'Delivered') {
                            return (
                              <>
                                <button type="button" disabled className="cursor-not-allowed rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-400">Rate this order</button>
                                <p className="text-center text-xs text-slate-500">Available after delivery</p>
                              </>
                            )
                          }
                          if (info?.reviewAction === 'REVIEWED') {
                            return (
                              <button type="button" onClick={() => openReview(order, info)} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">
                                {'★'.repeat(info.yourRating)}{'☆'.repeat(5 - info.yourRating)} Edit review
                              </button>
                            )
                          }
                          return (
                            <button type="button" onClick={() => openReview(order, info)} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Rate this order</button>
                          )
                        })()}
                      </div>
                    </div>
                    <div className="mt-5">
                      {/* Member-1, Rifat (Module 3B - Buyer Order Tracking & Delivery Timeline) */}
                      <DeliveryTimeline status={order.deliveryStatus} updatedAt={order.updatedAt} />
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      )}

      {reviewTarget && (
        <ReviewModal
          order={reviewTarget.order}
          existing={reviewTarget.existing}
          onClose={() => setReviewTarget(null)}
          onSaved={() => { setReviewTarget(null); refreshOrders() }}
        />
      )}

      {routeOrder && (
        <Suspense fallback={<p className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/50 text-white">Loading route map…</p>}>
          <RouteMapModal route={routeOrder} onClose={() => setRouteOrder(null)} />
        </Suspense>
      )}
    </section>
  )
}

export default BuyerDashboard
