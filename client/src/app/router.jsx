import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { ApplicationFormPage } from '../pages/student/ApplicationFormPage';
import { ApplicationReviewPage } from '../pages/student/ApplicationReviewPage';
import { DocumentsPage } from '../pages/student/DocumentsPage';
import { DocumentDetailPage } from '../pages/student/DocumentDetailPage';
import { IssuesPage } from '../pages/student/IssuesPage';
import { IssueDetailPage } from '../pages/student/IssueDetailPage';
import { TimelinePage } from '../pages/student/TimelinePage';
import { VectorAIPage } from '../pages/student/VectorAIPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminApplicationsPage } from '../pages/admin/AdminApplicationsPage';
import { AdminReviewWorkspacePage } from '../pages/admin/AdminReviewWorkspacePage';
import { AdminIssuesPage } from '../pages/admin/AdminIssuesPage';
import { CardSkeleton } from '../components/ui';

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <CardSkeleton lines={3} />
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <AuthLoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />;
  return children;
}

function RoleGuard({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoadingScreen />;
  if (!user) return <Navigate to="/auth/login" replace />;
  if (!allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'admin' || user.role === 'reviewer'
        ? '/admin/dashboard'
        : '/student/dashboard';
    return <Navigate to={fallback} replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <AuthLoadingScreen />;
  if (isAuthenticated) {
    const dest =
      user?.role === 'admin' || user?.role === 'reviewer'
        ? '/admin/dashboard'
        : '/student/dashboard';
    return <Navigate to={dest} replace />;
  }
  return children;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/auth/login" replace />,
  },
  {
    path: '/auth',
    element: (
      <PublicOnlyRoute>
        <AuthLayout />
      </PublicOnlyRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/auth/login" replace /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
    ],
  },
  {
    path: '/student',
    element: (
      <ProtectedRoute>
        <RoleGuard allowedRoles={['student']}>
          <StudentLayout />
        </RoleGuard>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/student/dashboard" replace /> },
      { path: 'dashboard', element: <StudentDashboardPage /> },
      { path: 'application', element: <ApplicationFormPage /> },
      { path: 'application/review', element: <ApplicationReviewPage /> },
      { path: 'documents', element: <DocumentsPage /> },
      { path: 'documents/:documentId', element: <DocumentDetailPage /> },
      { path: 'issues', element: <IssuesPage /> },
      { path: 'issues/:issueId', element: <IssueDetailPage /> },
      { path: 'timeline', element: <TimelinePage /> },
      { path: 'vector-ai', element: <VectorAIPage /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute>
        <RoleGuard allowedRoles={['admin', 'reviewer']}>
          <AdminLayout />
        </RoleGuard>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'applications', element: <AdminApplicationsPage /> },
      { path: 'applications/:applicationId', element: <AdminReviewWorkspacePage /> },
      { path: 'issues', element: <AdminIssuesPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/auth/login" replace />,
  },
]);
