import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { type RootState, store } from './store';
import { ToastProvider } from './components/customs';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { DeliveriesAndTrackingPage } from './pages/DeliveriesAndTrackingPage';
import { FleetPage } from './pages/FleetPage';
import { ReportsPage } from './pages/ReportsPage';

if (typeof document !== 'undefined' && localStorage.getItem('dp_theme') === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
}

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { isAuthenticated, user } = useSelector((s: RootState) => s.auth);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !user?.roles.some((r) => allowedRoles.includes(r))) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route
          path="orders"
          element={
            <ProtectedRoute allowedRoles={['SuperAdmin', 'Admin', 'Dispatcher', 'Customer']}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="deliveries"
          element={
            <ProtectedRoute allowedRoles={['SuperAdmin', 'Admin', 'Dispatcher', 'DeliveryDriver']}>
              <DeliveriesAndTrackingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="fleet"
          element={
            <ProtectedRoute allowedRoles={['SuperAdmin', 'Admin', 'Dispatcher']}>
              <FleetPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute allowedRoles={['SuperAdmin', 'Admin', 'Dispatcher']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </Provider>
  );
}
