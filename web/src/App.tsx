import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { type RootState, store } from './store';
import { Button, Card, ErrorBoundary, Skeleton, ToastProvider } from './components/customs';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/LoginPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const DeliveriesAndTrackingPage = lazy(() =>
  import('./pages/DeliveriesAndTrackingPage').then((m) => ({ default: m.DeliveriesAndTrackingPage }))
);
const FleetPage = lazy(() => import('./pages/FleetPage').then((m) => ({ default: m.FleetPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));
const PublicTrackingPage = lazy(() => import('./pages/PublicTrackingPage').then((m) => ({ default: m.PublicTrackingPage })));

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

function NotFoundPage() {
  return (
    <Card style={{ maxWidth: '480px', margin: '3rem auto', textAlign: 'center', padding: '2rem' }}>
      <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.5rem' }}>404 — Page Not Found</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
        The route you requested does not exist in DeliveryPro.
      </p>
      <Link to="/" style={{ textDecoration: 'none' }}>
        <Button>Return to Dashboard</Button>
      </Link>
    </Card>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<Card><Skeleton rows={6} /></Card>}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/track" element={<PublicTrackingPage />} />
        <Route path="/track/:trackingNumber" element={<PublicTrackingPage />} />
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
          <Route
            path="audit-logs"
            element={
              <ProtectedRoute allowedRoles={['SuperAdmin', 'Admin']}>
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <ToastProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ToastProvider>
      </ErrorBoundary>
    </Provider>
  );
}
