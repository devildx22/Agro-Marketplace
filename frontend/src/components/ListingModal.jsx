import { useState } from 'react'
import api from '../services/api'

const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100'

// Member-1, Rifat (Module 1 - Add/Edit Crop Listing Modal)
function ListingModal({ farmer, listing, onClose, onSaved }) {
  const existingCoordinates = listing?.location?.coordinates
    || farmer.location?.coordinates
    || [90.4125, 23.8103]
  const [form, setForm] = useState({
    cropType: listing?.cropType || '',
    quantityKg: listing?.quantityKg ?? '',
    pricePerKg: listing?.pricePerKg ?? '',
    district: listing?.district || farmer.district || '',
    longitude: existingCoordinates[0],
    latitude: existingCoordinates[1],
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    const payload = {
      cropType: form.cropType.trim(),
      quantityKg: Number(form.quantityKg),
      pricePerKg: Number(form.pricePerKg),
      district: form.district.trim(),
      location: {
        type: 'Point',
        coordinates: [Number(form.longitude), Number(form.latitude)],
      },
    }

    try {
      const { data } = listing
        ? await api.put(`/listings/${listing._id}`, payload)
        : await api.post('/listings', payload)
      onSaved(data.data)
      onClose()
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to save this listing.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] grid place-items-center overflow-y-auto bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="listing-modal-title" className="my-auto w-full max-w-2xl rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Product listing</p>
            <h2 id="listing-modal-title" className="mt-1 text-2xl font-bold text-slate-900">
              {listing ? 'Edit crop listing' : 'Add a new crop'}
            </h2>
          </div>
          <button type="button" aria-label="Close dialog" onClick={onClose} className="rounded-lg px-3 py-1 text-2xl leading-none text-slate-500 hover:bg-slate-100">×</button>
        </div>

        <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 sm:col-span-2">{error}</p>}
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Crop Type
            <input className={fieldClass} name="cropType" list="crop-types" value={form.cropType} onChange={updateField} placeholder="Potato, Tomato, Rice…" required />
            <datalist id="crop-types">{['Potato', 'Tomato', 'Rice', 'Onion'].map((crop) => <option key={crop} value={crop} />)}</datalist>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Quantity (kg)
            <input className={fieldClass} name="quantityKg" type="number" min="0.1" step="any" value={form.quantityKg} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Price per kg (BDT ৳)
            <input className={fieldClass} name="pricePerKg" type="number" min="0.01" step="any" value={form.pricePerKg} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            District
            <input className={fieldClass} name="district" value={form.district} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Longitude
            <input className={fieldClass} name="longitude" type="number" min="-180" max="180" step="any" value={form.longitude} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Latitude
            <input className={fieldClass} name="latitude" type="number" min="-90" max="90" step="any" value={form.latitude} onChange={updateField} required />
          </label>
          <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
              {saving ? 'Saving…' : listing ? 'Save changes' : 'Publish listing'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default ListingModal
