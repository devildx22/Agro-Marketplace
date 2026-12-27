import L from 'leaflet'

// Member-1, Rifat (Module 3A - Leaflet SVG Markers, Coordinate Swap, Haversine & ETA Helpers)
function createPin(color) {
  return L.divIcon({
    className: 'agro-map-pin',
    html: `<svg viewBox="0 0 36 44" width="36" height="44" aria-hidden="true"><path fill="${color}" d="M18 1C8.6 1 1 8.6 1 18c0 12 17 25 17 25s17-13 17-25C35 8.6 27.4 1 18 1Z"/><circle cx="18" cy="18" r="6" fill="white"/></svg>`,
    iconSize: [36, 44],
    iconAnchor: [18, 43],
    popupAnchor: [0, -39],
  })
}

export const farmPin = createPin('#15803d')
export const buyerPin = createPin('#2563eb')

// Member-1, Rifat (Module 3A - Leaflet SVG Markers, Coordinate Swap, Haversine & ETA Helpers)
export function toLeafletPosition(coordinates) {
  return [coordinates[1], coordinates[0]]
}

// Member-1, Rifat (Module 3A - Leaflet SVG Markers, Coordinate Swap, Haversine & ETA Helpers)
export function calculateDistanceKm([lng1, lat1], [lng2, lat2]) {
  const toRadians = (degrees) => degrees * Math.PI / 180
  const latitudeDifference = toRadians(lat2 - lat1)
  const longitudeDifference = toRadians(lng2 - lng1)
  const haversine = Math.min(1, Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(toRadians(lat1))
    * Math.cos(toRadians(lat2))
    * Math.sin(longitudeDifference / 2) ** 2)
  const distance = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  return Math.round(distance * 10) / 10
}

// Member-1, Rifat (Module 3A - Leaflet SVG Markers, Coordinate Swap, Haversine & ETA Helpers)
export function estimateDeliveryMinutes(distanceKm) {
  return Math.ceil((distanceKm / 35) * 60) + 20
}
