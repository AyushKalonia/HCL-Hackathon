import { FileText, FolderUp, Send, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EvidenceComparisonBox } from '../../components/issues/EvidenceComparisonBox';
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
  Input,
  Textarea,
} from '../../components/ui';
import { getIssueExplanation } from '../../services/aiService';
import { getIssueById, respondToIssue } from '../../services/issueService';
import { notifyError, notifySuccess } from '../../app/ToastContext';
import { ISSUE_STATUS, ISSUE_TYPE, ISSUE_TYPE_LABELS } from '../../utils/constants';

export function IssueDetailPage() {
  const { issueId } = useParams();
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [aiExplanation, setAiExplanation] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFallbackNotice, setAiFallbackNotice] = useState('');

  const [responseMessage, setResponseMessage] = useState('');
  const [correctedDob, setCorrectedDob] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getIssueById(issueId);
      const data = res.issue || res;
      setIssue(data);
      if (data.field === 'dateOfBirth' && data.documentValue) {
        setCorrectedDob(data.documentValue);
      }
    } catch (err) {
      setError(err.message || 'Unable to load issue.');
    } finally {
      setLoading(false);
    }
  }, [issueId]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const handleExplain = async () => {
    setAiLoading(true);
    setAiFallbackNotice('');
    try {
      const data = await getIssueExplanation(issueId);
      setAiExplanation(data);
    } catch (err) {
      if (err.code === 'AI_UNAVAILABLE') {
        setAiFallbackNotice(
          'AI explanation is temporarily unavailable. Please follow the deterministic instruction below.'
        );
      } else {
        setAiFallbackNotice(err.message || 'Unable to fetch AI explanation right now.');
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleRespond = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess(false);
    if (!responseMessage.trim()) {
      setSubmitError('Please enter a short note describing your correction.');
      return;
    }

    setSubmitting(true);
    try {
      const updatedFields =
        issue?.field === 'dateOfBirth' && correctedDob ? { dateOfBirth: correctedDob } : undefined;
      const res = await respondToIssue(issueId, {
        responseMessage,
        updatedFields,
      });
      setIssue(res.issue || res);
      setSubmitSuccess(true);
      notifySuccess('Correction resubmitted', 'Validation has re-run on your updated details.');
    } catch (err) {
      const msg = err.message || 'Failed to submit correction.';
      setSubmitError(msg);
      notifyError('Resubmission failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorBanner message={error} onRetry={loadIssue} />;
  if (!issue) return null;

  const isResolvedOrResubmitted = [
    ISSUE_STATUS.RESUBMITTED,
    ISSUE_STATUS.RESOLVED,
    ISSUE_STATUS.CLOSED,
  ].includes(issue.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title={issue.title}
        subtitle={`${ISSUE_TYPE_LABELS[issue.issueType] || issue.issueType} • Field: ${issue.field}`}
        backTo="/student/issues"
        backLabel="Back to Issues"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.severity} />
            <StatusBadge status={issue.status} />
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>What needs attention</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-700">{issue.description}</p>

          <EvidenceComparisonBox
            field={issue.field}
            applicationValue={issue.applicationValue}
            documentValue={issue.documentValue}
          />

          <Alert variant="info" title="Recommended Action">
            {issue.studentAction}
          </Alert>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={handleExplain} loading={aiLoading}>
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Explain in simpler words
            </Button>

            {issue.issueType === ISSUE_TYPE.MISSING_DOCUMENT ? (
              <Link to="/student/documents">
                <Button variant="outline" size="sm">
                  <FolderUp className="h-3.5 w-3.5" />
                  Go to Documents
                </Button>
              </Link>
            ) : (
              <Link to="/student/application">
                <Button variant="outline" size="sm">
                  <FileText className="h-3.5 w-3.5" />
                  Edit Application Form
                </Button>
              </Link>
            )}
          </div>

          {aiFallbackNotice && (
            <Alert variant="warning" title="AI Explanation Unavailable">
              {aiFallbackNotice}
            </Alert>
          )}

          {aiExplanation && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Assistive Explanation • {aiExplanation.title}
              </p>
              <p className="text-sm text-slate-800">{aiExplanation.explanation}</p>
              {aiExplanation.studentAction && (
                <p className="text-xs font-medium text-blue-900">
                  Next step: {aiExplanation.studentAction}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submit Correction & Resubmit</CardTitle>
        </CardHeader>
        <CardContent>
          {submitSuccess && (
            <Alert variant="success" title="Correction submitted" className="mb-4">
              Your response has been recorded and your application is queued for revalidation.
            </Alert>
          )}

          {submitError && (
            <Alert variant="error" title="Could not submit" className="mb-4">
              {submitError}
            </Alert>
          )}

          {isResolvedOrResubmitted ? (
            <Alert variant="info" title="Response already submitted">
              This issue is currently marked as <strong>{issue.status.replace(/_/g, ' ')}</strong>.
              {issue.studentResponse && (
                <p className="mt-1">Your note: &ldquo;{issue.studentResponse}&rdquo;</p>
              )}
            </Alert>
          ) : (
            <form onSubmit={handleRespond} className="space-y-4">
              {issue.field === 'dateOfBirth' && (
                <Input
                  label="Corrected Date of Birth (optional quick update)"
                  type="date"
                  value={correctedDob}
                  onChange={(e) => setCorrectedDob(e.target.value)}
                  helperText="Updating this here syncs your Personal Details Date of Birth."
                />
              )}

              <Textarea
                label="Explanation / Correction Note"
                placeholder="Describe the correction you made or the replacement document uploaded."
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                required
              />

              <Button type="submit" loading={submitting}>
                <Send className="h-4 w-4" />
                Submit Correction
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
