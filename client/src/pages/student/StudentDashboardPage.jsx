import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileText,
  FolderUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { TimelineList } from '../../components/shared/TimelineList';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardSkeleton,
} from '../../components/ui';
import {
  getApplicationTimeline,
  getMyApplication,
} from '../../services/applicationService';
import { getMyIssues } from '../../services/issueService';
import { APPLICATION_STATUS, ISSUE_STATUS } from '../../utils/constants';
import { formatPercentage } from '../../utils/formatters';

export function StudentDashboardPage() {
  const [application, setApplication] = useState(null);
  const [issues, setIssues] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appRes, issuesRes, timelineRes] = await Promise.all([
        getMyApplication(),
        getMyIssues(),
        getApplicationTimeline(),
      ]);
      setApplication(appRes.application || appRes);
      setIssues(issuesRes.issues || []);
      setTimeline((timelineRes.timeline || []).slice(0, 5));
    } catch (err) {
      setError(err.message || 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-5">
        <CardSkeleton lines={2} />
        <div className="grid gap-5 md:grid-cols-2">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={4} />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadDashboard} />;
  }

  const completion = application?.completion || {
    percentage: 0,
    missingFields: [],
    missingDocuments: [],
  };
  const openIssues = issues.filter(
    (i) => i.status === ISSUE_STATUS.OPEN || i.status === ISSUE_STATUS.AWAITING_STUDENT
  );

  const primaryCta =
    application?.status === APPLICATION_STATUS.ACTION_REQUIRED || openIssues.length > 0
      ? { to: '/student/issues', label: 'Fix Open Issues' }
      : application?.status === APPLICATION_STATUS.DRAFT
      ? { to: '/student/application', label: 'Continue Application' }
      : { to: '/student/application/review', label: 'View Submitted Application' };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${application?.personalDetails?.fullName || 'Applicant'}`}
        subtitle={`${application?.programName || 'Program'} • Intake ${application?.intake || '2026'} • ID: ${
          application?.applicationNumber || '—'
        }`}
        actions={
          <div className="flex items-center gap-2.5">
            <StatusBadge status={application?.status} />
            <Link to={primaryCta.to}>
              <Button size="sm">
                {primaryCta.label}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        }
      />

      {/* Contextual Status Banners */}
      {(application?.status === APPLICATION_STATUS.ACTION_REQUIRED || openIssues.length > 0) && (
        <Alert
          variant="warning"
          title={`${openIssues.length} verification issue${openIssues.length === 1 ? '' : 's'} require your attention`}
          action={
            <Link to="/student/issues">
              <Button size="sm" variant="primary">
                Review Issues
              </Button>
            </Link>
          }
        >
          Your application needs corrections before admissions can complete verification.
        </Alert>
      )}

      {application?.status === APPLICATION_STATUS.VERIFIED && (
        <Alert variant="success" title="Application Verified">
          All documents and details have been verified by the admissions team.
        </Alert>
      )}

      {application?.status === APPLICATION_STATUS.REJECTED && (
        <Alert variant="error" title="Application Not Approved">
          {application.decisionReason ||
            'Please contact admissions support or review your timeline for details.'}
        </Alert>
      )}

      {/* Progress & Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Application Completion</CardTitle>
              <span className="text-lg font-bold text-blue-600">
                {formatPercentage(completion.percentage)}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, completion.percentage || 0))}%` }}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-medium text-slate-500">Missing Form Fields</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {completion.missingFields?.length || 0}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {completion.missingFields?.length
                    ? completion.missingFields.join(', ')
                    : 'All required fields filled'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-medium text-slate-500">Missing Documents</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {completion.missingDocuments?.length || 0}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {completion.missingDocuments?.length
                    ? completion.missingDocuments.map((d) => d.replace(/_/g, ' ')).join(', ')
                    : 'All required documents uploaded'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Link
              to="/student/application"
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-blue-600" />
                Edit Application Form
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <Link
              to="/student/documents"
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2.5">
                <FolderUp className="h-4 w-4 text-blue-600" />
                Upload Documents
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('eduvector:open-ai'))}
              className="w-full flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2.5">
                <Bot className="h-4 w-4 text-blue-600" />
                Ask Vector AI
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>
          </CardContent>
        </Card>
      </div>

      {/* Open Issues & Recent Timeline */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Open Issues ({openIssues.length})</CardTitle>
              <Link to="/student/issues" className="text-xs font-medium text-blue-600 hover:underline">
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {openIssues.length === 0 ? (
              <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>No open issues right now.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {openIssues.map((issue) => (
                  <Link
                    key={issue.id}
                    to={`/student/issues/${issue.id}`}
                    className="block rounded-lg border border-slate-200 p-3.5 transition-colors hover:border-blue-300 hover:bg-slate-50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        <p className="text-sm font-semibold text-slate-900">{issue.title}</p>
                      </div>
                      <StatusBadge status={issue.status} />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">{issue.studentAction}</p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Link to="/student/timeline" className="text-xs font-medium text-blue-600 hover:underline">
                Full timeline
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <TimelineList events={timeline} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
