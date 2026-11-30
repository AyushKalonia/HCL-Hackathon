import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardSkeleton,
} from '../../components/ui';
import { getAdminDashboard } from '../../services/adminService';
import { ISSUE_TYPE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

const STATUS_BARS = [
  { key: 'submitted', label: 'Submitted', color: 'bg-blue-500' },
  { key: 'under_review', label: 'Under Review', color: 'bg-indigo-500' },
  { key: 'action_required', label: 'Action Required', color: 'bg-amber-500' },
  { key: 'verified', label: 'Verified', color: 'bg-emerald-500' },
  { key: 'rejected', label: 'Rejected', color: 'bg-rose-500' },
];

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
          <CardSkeleton lines={2} />
        </div>
        <CardSkeleton lines={5} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadDashboard} />;
  }

  const total = data?.totalApplications || 0;
  const counts = data?.statusCounts || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admissions Operations Dashboard"
        subtitle="Monitor application volume, open verification issues, and review queue priorities."
        actions={
          <Link to="/admin/applications">
            <Button size="sm">
              Open Review Queue
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        }
      />

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Applications</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{total}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <ClipboardList className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Pending Review</p>
              <p className="mt-1 text-2xl font-bold text-blue-700">{data?.pendingReview ?? 0}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Open Issues</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{data?.openIssues ?? 0}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Verified</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{data?.verified ?? 0}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Status Distribution & Issue Breakdown */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status Distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {STATUS_BARS.map((item) => {
                const val = counts[item.key] || 0;
                const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{item.label}</span>
                      <span className="text-slate-500">
                        {val} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Open Issues by Category</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {Object.keys(data?.issueTypeCounts || {}).length === 0 ? (
                <p className="text-xs text-slate-500">No open issues across applications.</p>
              ) : (
                Object.entries(data.issueTypeCounts).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {ISSUE_TYPE_LABELS[type] || type}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                      {count}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent / Priority Applications */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Applications Needing Attention</CardTitle>
            <Link to="/admin/applications" className="text-xs font-medium text-blue-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {(data?.recentApplications || []).map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{app.applicantName}</span>
                    <span className="text-xs font-mono text-slate-500">{app.applicationNumber}</span>
                    <StatusBadge status={app.status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {app.programName} ({app.intake}) • Completion: {app.completionPercentage}% •{' '}
                    {app.openIssueCount} open issue(s) • Updated {formatDateTime(app.submittedAt)}
                  </p>
                </div>
                <Link to={`/admin/applications/${app.id}`} className="shrink-0">
                  <Button variant="outline" size="sm">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    Review
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

