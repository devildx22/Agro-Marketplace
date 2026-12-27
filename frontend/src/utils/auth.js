const dashboardPaths = {
  admin: '/admin',
  farmer: '/farmer',
  buyer: '/buyer',
}

// Member-1, Rifat (Shared Auth - localStorage Session Helper)
export function getAuthenticatedUser() {
  try {
    const token = localStorage.getItem('token')
    const user = JSON.parse(localStorage.getItem('user'))
    if (!token || !user || !dashboardPaths[user.role]) return null
    return user
  } catch {
    return null
  }
}

// Member-1, Rifat (Shared Auth - localStorage Session Helper)
export function getDashboardPath(role) {
  return dashboardPaths[role] || '/login'
}
