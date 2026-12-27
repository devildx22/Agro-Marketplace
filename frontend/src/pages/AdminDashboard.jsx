import { useEffect, useState } from 'react'
import api from '../services/api'

const filters = ['all', 'pending', 'approved', 'rejected']
const statusStyles = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800',
}

// Member-1, Rifat (Shared Admin - User Approval/Rejection Dashboard & updatingId Lock)
function AdminDashboard() {
  const [filter, setFilter] = useState('all')
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState('')

  useEffect(() => {
    let active = true
    api.get('/admin/users', { params: filter === 'all' ? {} : { status: filter } })
      .then(({ data }) => {
        if (active) setUsers(data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load registrations.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filter])

  // Member-1, Rifat (Shared Admin - User Approval/Rejection Dashboard & updatingId Lock)
  async function updateStatus(userId, status) {
    setUpdatingId(userId)
    setError('')
    try {
      const { data: updatedUser } = await api.put(`/admin/users/${userId}/status`, { status })
      setUsers((currentUsers) => {
        if (filter !== 'all' && updatedUser.status !== filter) {
          return currentUsers.filter((user) => user._id !== userId)
        }
        return currentUsers.map((user) => user._id === userId ? updatedUser : user)
      })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update registration status.')
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <section>
      {/* Member-1, Rifat (Shared Admin - User Approval/Rejection Dashboard & updatingId Lock) */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Marketplace control</span>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Registration management</h1>
          <p className="mt-2 text-slate-600">Review and manage farmer and buyer access.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter registrations">
          {filters.map((status) => (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={filter === status}
              onClick={() => {
                setError('')
                setLoading(true)
                setFilter(status)
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
                filter === status ? 'bg-emerald-700 text-white' : 'bg-white text-slate-600 hover:bg-emerald-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      <div className="mt-6 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading registrations…</p>
        ) : users.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No registrations found for this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead className="bg-emerald-50 text-xs uppercase tracking-wide text-emerald-900">
                <tr>
                  <th className="px-5 py-4 font-semibold">Applicant</th>
                  <th className="px-5 py-4 font-semibold">Role / Business</th>
                  <th className="px-5 py-4 font-semibold">Contact</th>
                  <th className="px-5 py-4 font-semibold">District</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const businessName = user.role === 'farmer' ? user.farmName : user.retailShopName
                  return (
                    <tr key={user._id} className="align-top hover:bg-emerald-50/40">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{user.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold capitalize text-sky-800">{user.role}</span>
                        <p className="mt-2 text-slate-700">{businessName || '—'}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{user.phone}</td>
                      <td className="px-5 py-4 text-slate-600">{user.district || '—'}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyles[user.status]}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={updatingId === user._id || user.status === 'approved'}
                            onClick={() => updateStatus(user._id, 'approved')}
                            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === user._id || user.status === 'rejected'}
                            onClick={() => updateStatus(user._id, 'rejected')}
                            className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-3 text-right text-xs text-slate-500">{users.length} registration{users.length === 1 ? '' : 's'}</p>
    </section>
  )
}

export default AdminDashboard
