const dashboardPaths = {
  admin: '/admin',
  farmer: '/farmer',
  buyer: '/buyer',
}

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

export function getDashboardPath(role) {
  return dashboardPaths[role] || '/login'
}
