import { Routes, Route, Navigate, Outlet, useLocation, useMatch } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import { ROLES } from '../utils/constants';
import { getRoleLandingRoute } from '../utils/navigation';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ScrollToTop from '../components/common/ScrollToTop';

// Public & Common Pages
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import UnauthorizedPage from '../pages/UnauthorizedPage';
import NotFoundPage from '../pages/NotFoundPage';
import MapPage from '../pages/MapPage';
import PublicTreeProfilePage from '../pages/PublicTreeProfilePage';

// Contributor & Authenticated Pages
import PlantationPage from '../pages/PlantationPage';
import DashboardPage from '../pages/DashboardPage';
import RewardsPage from '../pages/RewardsPage';

// Caretaker Pages
import MonitorPage from '../pages/MonitorPage';

// Admin / Coordinator Pages
import AdminVerificationsPage from '../pages/AdminVerificationsPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';

// AI Assistant Pages (V2-M2)
import EcoGuidePage from '../pages/EcoGuidePage';

/**
 * RootRoute:
 * - If auth state is hydrating from storage, displays LoadingSpinner.
 * - If user is authenticated, redirects to the role-specific default workspace.
 * - If user is unauthenticated, renders public HomePage.
 */
export function RootRoute() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullScreen message="Checking authentication session..." />;
  }

  if (isAuthenticated && user?.role) {
    return <Navigate to={getRoleLandingRoute(user.role)} replace />;
  }

  return <HomePage />;
}

/**
 * DashboardRoute:
 * - Contributor: renders DashboardPage (Contributor Workspace).
 * - Admin: redirects to /admin/dashboard.
 * - Caretaker: redirects to /monitor.
 */
export function DashboardRoute() {
  const { user } = useAuth();

  if (user?.role === ROLES.ADMIN) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (user?.role === ROLES.CARETAKER) {
    return <Navigate to="/monitor" replace />;
  }

  return <DashboardPage />;
}

function AdminQueueRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/admin/verifications', search, hash }} replace />;
}

function WorkspaceRouteLayout() {
  const { isAuthenticated, user, loading } = useAuth();
  const isMap = useMatch('/map');
  const isTreeProfile = useMatch('/tree/:treeId');

  if (loading) {
    return <LoadingSpinner fullScreen message="Checking authentication session..." />;
  }

  if (isAuthenticated && Object.values(ROLES).includes(user?.role)) {
    return <WorkspaceLayout />;
  }

  return isMap || isTreeProfile ? <MainLayout /> : <Outlet />;
}

function WorkspaceResource({ Page, adminPath }) {
  const { isAuthenticated, user } = useAuth();
  const { search, hash } = useLocation();
  const role = isAuthenticated ? user?.role : undefined;

  if (role === ROLES.ADMIN && adminPath) {
    return <Navigate to={{ pathname: adminPath, search, hash }} replace />;
  }

  return <Page workspaceRole={role} />;
}

export default function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AuthLayout />}>
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<WorkspaceRouteLayout />}>
        <Route path="/map" element={<WorkspaceResource Page={MapPage} adminPath="/admin/map" />} />
        <Route path="/tree/:treeId" element={<WorkspaceResource Page={PublicTreeProfilePage} />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={[ROLES.CONTRIBUTOR, ROLES.CARETAKER, ROLES.ADMIN]} />}>
            <Route path="/dashboard" element={<DashboardRoute />} />
            <Route path="/rewards" element={<WorkspaceResource Page={RewardsPage} />} />
            <Route path="/ecoguide" element={<WorkspaceResource Page={EcoGuidePage} adminPath="/admin/ecoguide" />} />
          </Route>
          <Route element={<RoleRoute allowedRoles={[ROLES.CONTRIBUTOR, ROLES.ADMIN]} />}>
            <Route path="/trees" element={<WorkspaceResource Page={PlantationPage} adminPath="/admin/verifications" />} />
          </Route>
          <Route element={<RoleRoute allowedRoles={[ROLES.CARETAKER, ROLES.ADMIN]} />}>
            <Route path="/monitor" element={<WorkspaceResource Page={MonitorPage} />} />
          </Route>
          <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin">
              <Route index element={<AdminQueueRedirect />} />
              <Route path="verifications" element={<AdminVerificationsPage />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="map" element={<MapPage workspaceRole={ROLES.ADMIN} />} />
              <Route path="ecoguide" element={<EcoGuidePage workspaceRole={ROLES.ADMIN} />} />
            </Route>
          </Route>
        </Route>
      </Route>

      {/* Main Application Layout */}
      <Route element={<MainLayout />}>
        {/* Public Routes */}
        <Route path="/" element={<RootRoute />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* 404 Catch-All Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </>
  );
}
