import { useEffect } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import { buyerPin, estimateDeliveryMinutes, farmPin, toLeafletPosition } from '../utils/mapHelpers'

// Member-1, Rifat (Module 3A - Interactive Leaflet Route Map Modal)
function FitRoute({ farmPosition, buyerPosition }) {
  const map = useMap()

  useEffect(() => {
    map.fitBounds([farmPosition, buyerPosition], { padding: [40, 40], maxZoom: 12 })
  }, [map, farmPosition, buyerPosition])

  return null
}

// Member-1, Rifat (Module 3A - Interactive Leaflet Route Map Modal)
function RouteMapModal({ route, onClose }) {
  const farmCoordinates = route.farmCoordinates
  const buyerCoordinates = route.buyerCoordinates
  const farmPosition = toLeafletPosition(farmCoordinates)
  const buyerPosition = toLeafletPosition(buyerCoordinates)
  const distance = route.distanceKm
  const estimatedMinutes = estimateDeliveryMinutes(distance)

  return (
    <div className="fixed inset-0 z-[1100] grid place-items-center overflow-y-auto bg-slate-950/60 p-4">
      {/* Member-1, Rifat (Module 3A - Interactive Leaflet Route Map Modal) */}
      <section role="dialog" aria-modal="true" aria-labelledby="route-map-title" className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex flex-col justify-between gap-4 bg-emerald-800 px-5 py-4 text-white sm:flex-row sm:items-center sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">Delivery route</p>
            <h2 id="route-map-title" className="mt-1 text-xl font-bold">Farm to buyer</h2>
          </div>
          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs text-emerald-200">Route distance</p>
              <p className="font-bold">{distance.toFixed(1)} km</p>
            </div>
            <div>
              <p className="text-xs text-emerald-200">Estimated delivery</p>
              <p className="font-bold">~{estimatedMinutes} min</p>
            </div>
            <button type="button" aria-label="Close route map" onClick={onClose} className="rounded-lg px-3 py-1 text-2xl leading-none hover:bg-emerald-700">×</button>
          </div>
        </div>
        <div className="h-[55vh] min-h-[340px] w-full">
          <MapContainer center={farmPosition} zoom={8} scrollWheelZoom className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitRoute farmPosition={farmPosition} buyerPosition={buyerPosition} />
            <Marker position={farmPosition} icon={farmPin}>
              <Popup>
                <strong>{route.farmName || 'Farm'}</strong>
                <br />{route.farmDistrict || 'District not provided'}
              </Popup>
            </Marker>
            <Marker position={buyerPosition} icon={buyerPin}>
              <Popup>
                <strong>{route.buyerShopName || route.buyerName || 'Buyer'}</strong>
                {route.buyerName && <><br />{route.buyerName}</>}
                {route.buyerAddress && <><br />{route.buyerAddress}</>}
              </Popup>
            </Marker>
            <Polyline positions={[farmPosition, buyerPosition]} pathOptions={{ color: '#059669', weight: 4, dashArray: '10 10' }} />
          </MapContainer>
        </div>
      </section>
    </div>
  )
}

export default RouteMapModal
