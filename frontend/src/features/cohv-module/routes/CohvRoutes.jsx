import { lazy } from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute.jsx";

const NotificationsPage = lazy(() => import("@/pages/NotificationsPage.jsx"));
const SupervisorDashboard = lazy(() => import("@/features/cohv-module/Supervisor/pages/SupervisorDashboardPage.jsx"));
const SupervisorApprovals = lazy(() => import("@/features/cohv-module/pages/SupervisorApprovals.jsx"));
const ReportPage = lazy(() => import("@/features/cohv-module/Report/pages/ReportPage.jsx"));
const ResourcePage = lazy(() => import("@/features/cohv-module/Resource/pages/ResourcePage.jsx"));
const cohvRoutes = (
    <>
      <Route element={<ProtectedRoute requiredRole="supervisor" />}>
        <Route path="/supervisor-dashboard" element={<SupervisorDashboard />} />
        <Route path="/supervisor-approvals" element={<SupervisorApprovals />} />
        <Route path="/supervisor-reports" element={<ReportPage />} />
        <Route path="/supervisor-resources" element={<ResourcePage />} />
        <Route path="/supervisor-notifications" element={<NotificationsPage mode="supervisor" />} />
      </Route>

      <Route path="/resources" element={<ResourcePage />} />
    </>
);

export default cohvRoutes;
