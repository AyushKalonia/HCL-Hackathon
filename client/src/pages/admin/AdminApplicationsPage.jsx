import { ChevronLeft, ChevronRight, FileCheck2, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/shared/EmptyState';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import {
  Button,
  Card,
  CardContent,
  CardSkeleton,
  Input,
  Select,
} from '../../components/ui';
import { getAdminApplications } from '../../services/adminService';
import { APPLICATION_STATUS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

function formatQueueAge(dateStr) {
  if (!dateStr) return '—';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const hours = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminApplications({
        search: debouncedSearch,
        status,
        page,
        limit,
      });
      setApplications(res.applications || []);
      setTotal(res.total || 0);
    } catch (err) {
      setError(err.message || 'Unable to load application queue.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Review Queue"
        subtitle={`Showing ${applications.length} of ${total} application(s)`}
      />

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search by applicant name, email, or EV-2026-..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value={APPLICATION_STATUS.DRAFT}>Draft</option>
            <option value={APPLICATION_STATUS.SUBMITTED}>Submitted</option>
            <option value={APPLICATION_STATUS.UNDER_REVIEW}>Under Review</option>
            <option value={APPLICATION_STATUS.ACTION_REQUIRED}>Action Required</option>
            <option value={APPLICATION_STATUS.VERIFIED}>Verified</option>
            <option value={APPLICATION_STATUS.REJECTED}>Rejected</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <CardSkeleton lines={5} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadQueue} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching applications"
          description="Try clearing your search or status filter."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Applicant</th>
                  <th className="px-4 py-3 font-semibold">Program</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Completion</th>
                  <th className="px-4 py-3 font-semibold">Open Issues</th>
                  <th className="px-4 py-3 font-semibold">Queue Age</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{app.applicantName}</p>
                      <p className="text-xs font-mono text-slate-500">{app.applicationNumber}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <p>{app.programName}</p>
                      <p className="text-xs text-slate-500">Intake {app.intake}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {app.completionPercentage}%
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                          app.openIssueCount > 0
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {app.openIssueCount}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500" title={formatDateTime(app.submittedAt)}>
                      {formatQueueAge(app.submittedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link to={`/admin/applications/${app.id}`}>
                        <Button size="sm" variant="outline">
                          <FileCheck2 className="h-3.5 w-3.5" />
                          Review
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
