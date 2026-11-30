import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/shared/EmptyState';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Button, Card, CardContent, CardSkeleton, Select } from '../../components/ui';
import { getAdminIssues } from '../../services/adminService';
import { ISSUE_STATUS, ISSUE_TYPE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export function AdminIssuesPage() {
  const [issues, setIssues] = useState([]);
  const [status, setStatus] = useState('all');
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Issue Queue"
        subtitle="Track flagged discrepancies, missing documents, and student resubmissions."
        actions={
          <div className="w-48">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Issues</option>
              <option value={ISSUE_STATUS.OPEN}>Open</option>
              <option value={ISSUE_STATUS.AWAITING_STUDENT}>Awaiting Student</option>
              <option value={ISSUE_STATUS.RESUBMITTED}>Resubmitted</option>
              <option value={ISSUE_STATUS.UNDER_REVIEW}>Under Review</option>
              <option value={ISSUE_STATUS.RESOLVED}>Resolved</option>
            </Select>
          </div>
        }
      />

      {loading ? (
        <CardSkeleton lines={4} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadIssues} />
      ) : issues.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No issues in this filter"
          description="All matching verification issues have been resolved."
        />
      ) : (
        <div className="grid gap-4">
          {issues.map((issue) => (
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
                    Applicant: <span className="font-medium text-slate-700">{issue.applicantName}</span>{' '}
                    ({issue.applicationNumber}) • {ISSUE_TYPE_LABELS[issue.issueType] || issue.issueType} •{' '}
                    Updated {formatDateTime(issue.updatedAt || issue.createdAt)}
                  </p>
                  <p className="text-sm text-slate-600">{issue.description}</p>
                </div>

                <Link to={`/admin/applications/${issue.applicationId}`} className="shrink-0">
                  <Button variant="outline" size="sm">
                    Open Workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

