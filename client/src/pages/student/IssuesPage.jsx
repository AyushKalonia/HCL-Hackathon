import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/shared/EmptyState';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Card, CardContent, CardSkeleton } from '../../components/ui';
import { getMyIssues } from '../../services/issueService';
import { ISSUE_TYPE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export function IssuesPage() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyIssues();
      setIssues(res.issues || []);
    } catch (err) {
      setError(err.message || 'Unable to load issues.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={3} />
        <CardSkeleton lines={3} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadIssues} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Issues & Corrections"
        subtitle="Review flagged mismatches or missing documents and submit your corrections."
      />

      {issues.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No issues found"
          description="Your application has no verification issues at the moment."
        />
      ) : (
        <div className="grid gap-4">
          {issues.map((issue) => (
            <Link key={issue.id} to={`/student/issues/${issue.id}`} className="block group">
              <Card className="transition-colors group-hover:border-blue-300">
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      <h3 className="text-sm font-semibold text-slate-900">{issue.title}</h3>
                      <StatusBadge status={issue.status} />
                      <StatusBadge status={issue.severity} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {ISSUE_TYPE_LABELS[issue.issueType] || issue.issueType} • Field:{' '}
                      <span className="font-medium text-slate-700">{issue.field}</span> • Updated{' '}
                      {formatDateTime(issue.updatedAt || issue.createdAt)}
                    </p>
                    <p className="text-sm text-slate-600 line-clamp-2">{issue.studentAction}</p>
                  </div>

                  <div className="flex items-center gap-1 text-xs font-medium text-blue-600 shrink-0">
                    <span>Open & Fix</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
