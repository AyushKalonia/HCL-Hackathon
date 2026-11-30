import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { notifyError, notifySuccess } from '../../app/ToastContext';
import { EmptyState } from '../../components/shared/EmptyState';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Button, Card, CardContent, CardSkeleton, Select } from '../../components/ui';
import { getAdminIssues, updateAdminIssueStatus } from '../../services/adminService';
import { ISSUE_STATUS, ISSUE_TYPE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export function AdminIssuesPage() {
  const [issues, setIssues] = useState([]);
  const [status, setStatus] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [resolvingId, setResolvingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminIssues({ status });
      setIssues(res.issues || []);
    } catch (err) {
      setError(err.message || 'Unable to load issue queue.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleResolve = async (issueId) => {
    setResolvingId(issueId);
    try {
      await updateAdminIssueStatus(issueId, ISSUE_STATUS.RESOLVED);
      notifySuccess('Issue resolved', 'Issue status updated to Resolved.');
      await loadIssues();
    } catch (err) {
      notifyError('Update failed', err.message || 'Could not resolve issue.');
    } finally {
      setResolvingId(null);
    }
  };

  const visibleIssues =
    severity === 'all' ? issues : issues.filter((i) => i.severity === severity);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Issue Queue"
        subtitle="Track flagged discrepancies, missing documents, and student resubmissions."
        actions={
          <div className="flex flex-wrap gap-2">
            <div className="w-40">
              <Select value={severity} onChange={(e) => setSeverity(e.target.value)}>
                <option value="all">All Severities</option>
                <option value="high">High Severity</option>
                <option value="medium">Medium Severity</option>
                <option value="low">Low Severity</option>
              </Select>
            </div>
            <div className="w-44">
              <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                <option value={ISSUE_STATUS.OPEN}>Open</option>
                <option value={ISSUE_STATUS.AWAITING_STUDENT}>Awaiting Student</option>
                <option value={ISSUE_STATUS.RESUBMITTED}>Resubmitted</option>
                <option value={ISSUE_STATUS.UNDER_REVIEW}>Under Review</option>
                <option value={ISSUE_STATUS.RESOLVED}>Resolved</option>
              </Select>
            </div>
          </div>
        }
      />

      {loading ? (
        <CardSkeleton lines={4} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadIssues} />
      ) : visibleIssues.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No issues in this filter"
          description="All matching verification issues have been resolved."
        />
      ) : (
        <div className="grid gap-4">
          {visibleIssues.map((issue) => {
            const isResolved =
              issue.status === ISSUE_STATUS.RESOLVED || issue.status === ISSUE_STATUS.CLOSED;
            return (
              <Card key={issue.id}>
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <h3 className="text-sm font-semibold text-slate-900">{issue.title}</h3>
                      <StatusBadge status={issue.status} />
                      <StatusBadge status={issue.severity} />
                    </div>
                    <p className="text-xs text-slate-500">
                      Applicant:{' '}
                      <span className="font-medium text-slate-700">{issue.applicantName}</span> (
                      {issue.applicationNumber}) •{' '}
                      {ISSUE_TYPE_LABELS[issue.issueType] || issue.issueType} • Updated{' '}
                      {formatDateTime(issue.updatedAt || issue.createdAt)}
                    </p>
                    <p className="text-sm text-slate-600">{issue.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isResolved && (
                      <Button
                        variant="outline"
                        size="sm"
                        loading={resolvingId === issue.id}
                        onClick={() => handleResolve(issue.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Resolve
                      </Button>
                    )}
                    <Link to={`/admin/applications/${issue.applicationId}`}>
                      <Button variant="outline" size="sm">
                        Open Workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
