import { CheckCircle2, Send } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardSkeleton,
} from '../../components/ui';
import { getMyApplication, submitApplication } from '../../services/applicationService';
import { notifyError, notifySuccess } from '../../app/ToastContext';
import { EDITABLE_APPLICATION_STATUSES } from '../../utils/constants';
import { formatDate, formatPercentage } from '../../utils/formatters';

function ReviewRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="text-sm font-medium text-slate-900">{value || '—'}</span>
    </div>
  );
}

export function ApplicationReviewPage() {
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const loadReview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyApplication();
      setApplication(res.application || res);
    } catch (err) {
      setError(err.message || 'Unable to load application review.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReview();
  }, [loadReview]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await submitApplication();
      setApplication(res.application || res);
      setSubmitSuccess(true);
      notifySuccess('Application submitted', 'Validation checks have been run on your submission.');
    } catch (err) {
      const msg = err.message || 'Unable to submit application.';
      setError(msg);
      notifyError('Submission failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <CardSkeleton lines={6} />;
  if (error && !application) return <ErrorBanner message={error} onRetry={loadReview} />;

  const completion = application?.completion || {
    percentage: 0,
    missingFields: [],
    missingDocuments: [],
  };
  const hasMissing =
    (completion.missingFields?.length || 0) > 0 || (completion.missingDocuments?.length || 0) > 0;
  const canSubmit = EDITABLE_APPLICATION_STATUSES.includes(application?.status);
  const p = application?.personalDetails || {};
  const a = application?.academicDetails || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review & Submit Application"
        subtitle={`Completion: ${formatPercentage(completion.percentage)} • ID: ${
          application?.applicationNumber || '—'
        }`}
        backTo="/student/application"
        backLabel="Back to Application Form"
        actions={<StatusBadge status={application?.status} />}
      />

      {error && <ErrorBanner message={error} />}

      {submitSuccess && (
        <Alert
          variant="success"
          title="Application submitted"
          action={
            <Button size="sm" onClick={() => navigate('/student/dashboard')}>
              Go to Dashboard
            </Button>
          }
        >
          Your application has been submitted for verification and automated checks.
        </Alert>
      )}

      {hasMissing && (
        <Alert
          variant="warning"
          title="Missing requirements detected"
          action={
            <Link to="/student/documents">
              <Button size="sm" variant="outline" className="bg-white">
                Upload Documents
              </Button>
            </Link>
          }
        >
          {completion.missingDocuments?.length > 0 && (
            <p>
              Missing documents:{' '}
              <strong>
                {completion.missingDocuments.map((d) => d.replace(/_/g, ' ')).join(', ')}
              </strong>
            </p>
          )}
          {completion.missingFields?.length > 0 && (
            <p>Missing fields: {completion.missingFields.join(', ')}</p>
          )}
        </Alert>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal & Program Details</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            <ReviewRow label="Full Name" value={p.fullName} />
            <ReviewRow label="Date of Birth" value={formatDate(p.dateOfBirth)} />
            <ReviewRow label="Email" value={p.email} />
            <ReviewRow label="Phone" value={p.phone} />
            <ReviewRow label="Program" value={application?.programName} />
            <ReviewRow label="Intake" value={application?.intake} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Academic Details</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            <ReviewRow label="Class 10 Board" value={a.class10Board} />
            <ReviewRow label="Class 10 Year" value={a.class10Year} />
            <ReviewRow label="Class 10 Score" value={a.class10Percentage} />
            <ReviewRow label="Class 12 Board" value={a.class12Board} />
            <ReviewRow label="Class 12 Year" value={a.class12Year} />
            <ReviewRow label="Class 12 Score" value={a.class12Percentage} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            <div className="text-sm">
              <p className="font-semibold text-slate-900">Ready to submit?</p>
              <p className="text-slate-500">
                Submitting runs automated document checks and notifies the admissions team.
              </p>
            </div>
          </div>
          {canSubmit && (
            <Button onClick={handleSubmit} loading={submitting}>
              <Send className="h-4 w-4" />
              Submit Application
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
