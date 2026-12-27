import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api from '../services/api'
import { getAuthenticatedUser, getDashboardPath } from '../utils/auth'

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100'

// Member-1, Rifat (Shared Auth - Registration Page & Auth Redirect)
function Register() {
  const storedUser = getAuthenticatedUser()
  const [role, setRole] = useState('farmer')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    district: '',
    farmName: '',
    farmAddress: '',
    retailShopName: '',
    retailAddress: '',
    longitude: '90.4125',
    latitude: '23.8103',
  })
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function submitRegistration(event) {
    event.preventDefault()
    setSuccess('')
    setError('')
    setSubmitting(true)

    try {
      const { data } = await api.post('/auth/register', {
        ...form,
        role,
        coordinates: [Number(form.longitude), Number(form.latitude)],
      })
      setSuccess(data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const businessName = role === 'farmer' ? 'Farm Name' : 'Retail Shop Name'
  const businessAddress = role === 'farmer' ? 'Farm Address' : 'Retail Address'
  const businessNameField = role === 'farmer' ? 'farmName' : 'retailShopName'
  const businessAddressField = role === 'farmer' ? 'farmAddress' : 'retailAddress'

  if (storedUser) {
    return <Navigate to={getDashboardPath(storedUser.role)} replace />
  }

  return (
    <section className="mx-auto max-w-3xl">
      {/* Member-1, Rifat (Shared Auth - Registration Page & Auth Redirect) */}
      <div className="mb-7 text-center">
        <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
          Join the community
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Create your account</h1>
        <p className="mt-2 text-slate-600">Connect with a trusted network of growers and local buyers.</p>
      </div>

      <form onSubmit={submitRegistration} className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-7 grid grid-cols-2 gap-3">
          {[
            { value: 'farmer', title: 'Farmer', subtitle: 'I grow and sell produce' },
            { value: 'buyer', title: 'Buyer / Retailer', subtitle: 'I source fresh produce' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRole(option.value)}
              className={`rounded-xl border p-4 text-left transition ${
                role === option.value
                  ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-100'
                  : 'border-slate-200 hover:border-emerald-300'
              }`}
            >
              <span className="block font-semibold text-slate-900">{option.title}</span>
              <span className="mt-1 block text-xs text-slate-500">{option.subtitle}</span>
            </button>
          ))}
        </div>

        {success && (
          <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold">{success}</p>
            <Link to="/login" className="mt-1 inline-block font-semibold underline underline-offset-2">Continue to login</Link>
          </div>
        )}
        {error && <p role="alert" className="mb-5 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-800">{error}</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Full Name
            <input className={inputClass} name="name" value={form.name} onChange={updateField} autoComplete="name" required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Email
            <input className={inputClass} name="email" type="email" value={form.email} onChange={updateField} autoComplete="email" required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Phone Number
            <input className={inputClass} name="phone" type="tel" value={form.phone} onChange={updateField} autoComplete="tel" required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Password
            <input className={inputClass} name="password" type="password" value={form.password} onChange={updateField} autoComplete="new-password" minLength="6" required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            District
            <input className={inputClass} name="district" value={form.district} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            {businessName}
            <input className={inputClass} name={businessNameField} value={form[businessNameField]} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            {businessAddress}
            <input className={inputClass} name={businessAddressField} value={form[businessAddressField]} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Longitude
            <input className={inputClass} name="longitude" type="number" step="any" value={form.longitude} onChange={updateField} required />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Latitude
            <input className={inputClass} name="latitude" type="number" step="any" value={form.latitude} onChange={updateField} required />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-7 w-full rounded-xl bg-emerald-700 px-4 py-3.5 font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Submitting registration…' : `Register as ${role === 'farmer' ? 'Farmer' : 'Buyer'}`}
        </button>
        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered? <Link to="/login" className="font-semibold text-emerald-800 hover:underline">Log in</Link>
        </p>
      </form>
    </section>
  )
}

export default Register
