import { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import HomePage from './pages/HomePage'
import SeriesPage from './pages/SeriesPage'
import Login from './pages/Login'
import Register from './pages/Register'
// עמודי הניהול נטענים רק כשנכנסים אליהם
const AdminExcelUpload = lazy(() => import('./pages/AdminExcelUpload'))
const AddNewSeries = lazy(() => import('./pages/AddNewSeries'))
const AiTocUpload = lazy(() => import('./pages/AiTocUpload'))

import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <Suspense fallback={<p style={{ textAlign: 'center', padding: 40, color: '#755303' }}>טוען...</p>}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/series" element={<SeriesPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* הוספת סדרה חדשה לגמרי (עם כרך ראשון ונושאים) */}
      <Route
        path="/add-series"
        element={
          <ProtectedRoute>
            <AddNewSeries />
          </ProtectedRoute>
        }
      />

      {/* ייבוא מאקסל - רק למנהלים */}
      <Route
        path="/admin/import"
        element={
          <ProtectedRoute adminOnly={true}>
            <AdminExcelUpload />
          </ProtectedRoute>
        }
      />

      {/* חילוץ תוכן עניינים בעזרת AI - רק למנהלים */}
      <Route
        path="/admin/ai-toc"
        element={
          <ProtectedRoute adminOnly={true}>
            <AiTocUpload />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  )
}

export default App