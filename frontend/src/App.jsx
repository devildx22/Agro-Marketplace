import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import AdminDashboard from './pages/AdminDashboard'
import BuyerDashboard from './pages/BuyerDashboard'
import FarmerDashboard from './pages/FarmerDashboard'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import LandingPage from './pages/LandingPage'
import BrowseProduce from './pages/BrowseProduce'
import Cart from './pages/Cart'
import FarmerEarnings from './pages/FarmerEarnings'

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

function ProtectedRoute({ user, role, children }) {
  if (!user || (role && user.role !== role)) {
    return <Navigate to="/login" replace />
  }
  return children
}

function App() {
  const [user, setUser] = useState(getStoredUser)

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-emerald-50/60 text-slate-800">
        <Navbar user={user} onLogout={() => setUser(null)} />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login onLogin={setUser} />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute user={user} role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/farmer"
              element={
                <ProtectedRoute user={user} role="farmer">
                  <FarmerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/farmer/earnings"
              element={
                <ProtectedRoute user={user} role="farmer">
                  <FarmerEarnings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer"
              element={
                <ProtectedRoute user={user} role="buyer">
                  <BuyerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/browse"
              element={
                <ProtectedRoute user={user} role="buyer">
                  <BrowseProduce />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/cart"
              element={
                <ProtectedRoute user={user} role="buyer">
                  <Cart />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
