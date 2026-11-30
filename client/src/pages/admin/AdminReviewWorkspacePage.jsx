import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExtractionBadge } from '../../components/documents/ExtractionBadge';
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
  Modal,
  Textarea,
} from '../../components/ui';
import {
  addIssueInternalNote,
  getAdminApplicationDetail,
  rejectApplication,
  requestApplicationCorrection,
  runApplicationValidation,
  updateAdminIssueStatus,
  verifyApplication,
} from '../../services/adminService';
import { getApplicationSummary, reanalyzeDocument } from '../../services/aiService';
import { notifyError, notifySuccess } from '../../app/ToastContext';
import { getDocumentFileUrl } from '../../services/apiClient';
import { APPLICATION_STATUS, DOCUMENT_TYPE_LABELS } from '../../utils/constants';
import { formatDate, formatDateTime, formatFileSize } from '../../utils/formatters';

export function AdminReviewWorkspacePage() {
  const { applicationId } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFallbackNotice, setAiFallbackNotice] = useState('');

  const [actionModal, setActionModal] = useState(null); // 'correction' | 'verify' | 'reject' | null
  const [actionText, setActionText] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const [noteIssueId, setNoteIssueId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [revalidating, setRevalidating] = useState(false);
  const [reanalyzingDocId, setReanalyzingDocId] = useState(null);
  const [resolvingIssueId, setResolvingIssueId] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminApplicationDetail(applicationId);
      setDetail(res);
    } catch (err) {
      setError(err.message || 'Unable to load review workspace.');
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleGenerateSummary = async () => {
    setAiLoading(true);
    setAiFallbackNotice('');
    try {
      const res = await getApplicationSummary(applicationId);
      setAiSummary(res);
    } catch (err) {
      setAiFallbackNotice(
        err.message || 'AI summary unavailable. Use the deterministic comparison table below.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    if ((actionModal === 'correction' || actionModal === 'reject') && !actionText.trim()) {
      setActionError(
        actionModal === 'reject'
          ? 'A rejection reason is required.'
          : 'Please provide clear correction instructions for the student.'
      );
      return;
    }

    setSubmittingAction(true);
    try {
      if (actionModal === 'correction') {
        const openIssueIds = (detail?.issues || [])
          .filter((i) => i.status !== 'resolved')
          .map((i) => i.id);
        await requestApplicationCorrection(applicationId, {
          issueIds: openIssueIds,
          message: actionText.trim(),
        });
        const msg = 'Correction request sent to student. Status updated to Action Required.';
        setActionSuccess(msg);
        notifySuccess('Correction requested', msg);
      } else if (actionModal === 'verify') {
        await verifyApplication(applicationId, {
          reviewNote: actionText.trim() || 'Verified after checking supporting documents.',
        });
        const msg = 'Application marked as Verified and recorded in AuditLogs.';
        setActionSuccess(msg);
        notifySuccess('Application verified', msg);
      } else if (actionModal === 'reject') {
        await rejectApplication(applicationId, { reason: actionText.trim() });
        const msg = 'Application rejected with recorded reason.';
        setActionSuccess(msg);
        notifySuccess('Application rejected', msg);
      }
      setActionModal(null);
      setActionText('');
      await loadWorkspace();
    } catch (err) {
      const msg = err.message || 'Action failed.';
      setActionError(msg);
      notifyError('Review action failed', msg);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteIssueId || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await addIssueInternalNote(noteIssueId, noteText.trim());
      notifySuccess('Internal note saved', 'Visible only to admissions reviewers.');
      setNoteIssueId(null);
      setNoteText('');
      await loadWorkspace();
    } catch (err) {
      notifyError('Note failed', err.message || 'Could not save internal note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleRevalidate = async () => {
    setRevalidating(true);
    try {
      const res = await runApplicationValidation(applicationId);
      notifySuccess(
        'Validation completed',
        `Result: ${res.overallResult}. New issues created: ${res.issuesCreated || 0}.`
      );
      await loadWorkspace();
    } catch (err) {
      notifyError('Validation failed', err.message || 'Unable to run validation.');
    } finally {
      setRevalidating(false);
    }
  };

  const handleReanalyzeDoc = async (docId) => {
    setReanalyzingDocId(docId);
    try {
      await reanalyzeDocument(docId);
      notifySuccess('OCR completed', 'Document fields refreshed from Gemini OCR.');
      await loadWorkspace();
    } catch (err) {
      notifyError('OCR unavailable', err.message || 'Unable to re-run OCR.');
    } finally {
      setReanalyzingDocId(null);
    }
  };

  const handleResolveIssue = async (issueId) => {
    setResolvingIssueId(issueId);
    try {
      await updateAdminIssueStatus(issueId, 'resolved');
      notifySuccess('Issue resolved', 'Issue marked as resolved.');
      await loadWorkspace();
    } catch (err) {
      notifyError('Update failed', err.message || 'Unable to resolve issue.');
    } finally {
      setResolvingIssueId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={3} />
        <CardSkeleton lines={6} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadWorkspace} />;
  }

  const app = detail?.application || {};
  const docs = detail?.documents || [];
  const issues = detail?.issues || [];
  const comparisons = detail?.comparisons || [];
  const timeline = detail?.timeline || [];
  const p = app.personalDetails || {};
  const a = app.academicDetails || {};
  const isFinal =
    app.status === APPLICATION_STATUS.VERIFIED || app.status === APPLICATION_STATUS.REJECTED;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin/applications"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Application Queue
        </Link>

        <PageHeader
          title={`${p.fullName || 'Applicant'} — ${app.applicationNumber}`}
          subtitle={`${app.programName} • Intake ${app.intake} • Completion ${app.completion?.percentage ?? 0
            }%`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={app.status} />
              {!isFinal && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActionError('');
                      const openActions = (detail?.issues || [])
                        .filter((i) => i.status !== 'resolved')
                        .map((i) => i.studentAction)
                        .filter(Boolean);
                      setActionText(
                        openActions.length > 0
                          ? openActions.join(' ')
                          : 'Please review the flagged items on your application and resubmit.'
                      );
                      setActionModal('correction');
                    }}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Request Correction
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setActionError('');
                      setActionText('All required fields and supporting documents verified.');
                      setActionModal('verify');
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Verified
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => {
                      setActionError('');
                      setActionText('');
                      setActionModal('reject');
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                </>
              )}
            </div>
          }
        />
      </div>

      {actionSuccess && (
        <Alert variant="success" title="Review action recorded">
          {actionSuccess}
        </Alert>
      )}

      {/* AI Case Summary */}
      <Card className="border-purple-200 bg-purple-50/30">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-purple-700" />
            <CardTitle>AI Case Summary (Advisory Only)</CardTitle>
          </div>
          <Button size="sm" variant="outline" loading={aiLoading} onClick={handleGenerateSummary}>
            {aiSummary ? 'Refresh Summary' : 'Generate AI Summary'}
          </Button>
        </CardHeader>
        <CardContent>
          {aiFallbackNotice && (
            <Alert variant="warning" title="AI Fallback Active">
              {aiFallbackNotice}
            </Alert>
          )}
          {aiSummary ? (
            <div className="space-y-2 text-sm text-slate-700">
              <p>{aiSummary.summary}</p>
              <ul className="list-disc pl-5 text-xs space-y-1 text-slate-600">
                {(aiSummary.highlights || []).map((h, idx) => (
                  <li key={idx}>{h}</li>
                ))}
              </ul>
              <p className="text-xs font-medium text-purple-800 pt-1">
                Suggested next step (human decides): {aiSummary.suggestedNextAction}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              Click &ldquo;Generate AI Summary&rdquo; for a concise case brief. AI never approves or
              rejects applications.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Side-by-Side Application & Documents */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Application Form Values</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="font-medium text-slate-900">{p.fullName || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Date of Birth</p>
                <p className="font-medium text-slate-900">{formatDate(p.dateOfBirth)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-medium text-slate-900 break-all">{p.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="font-medium text-slate-900">{p.phone || '—'}</p>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500">Class 10</p>
                <p className="font-medium text-slate-900">
                  {a.class10Board} ({a.class10Year}) — {a.class10Percentage}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Class 12</p>
                <p className="font-medium text-slate-900">
                  {a.class12Board} ({a.class12Year}) — {a.class12Percentage}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Submitted Documents &amp; Extractions ({docs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {docs.length === 0 ? (
              <p className="text-sm text-slate-500">No documents uploaded yet.</p>
            ) : (
              docs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={doc.status} />
                      <ExtractionBadge source={doc.extractionSource} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    {doc.originalName} • v{doc.version || 1} • {formatFileSize(doc.sizeBytes)} •
                    Confidence:{' '}
                    {doc.extractionConfidence !== undefined
                      ? `${Math.round(doc.extractionConfidence * 100)}%`
                      : '—'}
                  </p>
                  {doc.extractedFields && Object.keys(doc.extractedFields).length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {Object.entries(doc.extractedFields).map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded bg-white border border-slate-200 px-2 py-0.5 text-xs text-slate-700"
                        >
                          <span className="text-slate-400">{k}:</span> {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={getDocumentFileUrl(doc.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      Open private file
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={reanalyzingDocId === doc.id}
                      onClick={() => handleReanalyzeDoc(doc.id)}
                    >
                      <RefreshCw className="h-3 w-3" />
                      Re-run OCR
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Deterministic Comparison Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Deterministic Field Comparison</CardTitle>
          <Button size="sm" variant="outline" loading={revalidating} onClick={handleRevalidate}>
            <RefreshCw className="h-3.5 w-3.5" />
            Re-run Validation
          </Button>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Field</th>
                <th className="px-4 py-2.5 font-semibold">Application Value</th>
                <th className="px-4 py-2.5 font-semibold">Extracted Document Value</th>
                <th className="px-4 py-2.5 font-semibold">Confidence</th>
                <th className="px-4 py-2.5 font-semibold">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisons.map((row) => (
                <tr key={row.field}>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.field}</td>
                  <td className="px-4 py-3 text-slate-700">{row.applicationValue}</td>
                  <td className="px-4 py-3 text-slate-700">{row.documentValue}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {row.confidence !== null && row.confidence !== undefined
                      ? `${Math.round(row.confidence * 100)}%`
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.result} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Issues & Internal Reviewer Notes */}
      <Card>
        <CardHeader>
          <CardTitle>Issues &amp; Internal Reviewer Notes ({issues.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {issues.length === 0 ? (
            <p className="text-sm text-slate-500">No issues recorded for this application.</p>
          ) : (
            issues.map((issue) => (
              <div key={issue.id} className="rounded-lg border border-slate-200 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">{issue.title}</h4>
                    <StatusBadge status={issue.status} />
                    <StatusBadge status={issue.severity} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {issue.status !== 'resolved' && issue.status !== 'closed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={resolvingIssueId === issue.id}
                        onClick={() => handleResolveIssue(issue.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Resolve
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setNoteIssueId(issue.id);
                        setNoteText('');
                      }}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Add Internal Note
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-slate-600">{issue.description}</p>
                {issue.internalNotes && issue.internalNotes.length > 0 && (
                  <div className="rounded-md bg-slate-100 p-2.5 space-y-1.5">
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase text-slate-600">
                      <Lock className="h-3 w-3" />
                      Internal Notes (Hidden from Student)
                    </p>
                    {issue.internalNotes.map((n) => (
                      <p key={n.id} className="text-xs text-slate-700">
                        <span className="font-medium">{n.author}:</span> {n.text}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Audit Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <TimelineList events={timeline} />
        </CardContent>
      </Card>

      {/* Action Modal (Correction / Verify / Reject) */}
      <Modal
        open={Boolean(actionModal)}
        onClose={() => !submittingAction && setActionModal(null)}
        title={
          actionModal === 'correction'
            ? 'Request Student Correction'
            : actionModal === 'verify'
              ? 'Verify Application'
              : 'Reject Application'
        }
        description={
          actionModal === 'correction'
            ? 'Send clear instructions to the student. Status will change to Action Required.'
            : actionModal === 'verify'
              ? 'Confirm all supporting documents have been reviewed. This records a human decision in AuditLogs.'
              : 'Provide an explicit reason for rejection. This is recorded in AuditLogs.'
        }
      >
        <form onSubmit={handleConfirmAction} className="space-y-4">
          {actionError && (
            <Alert variant="error" title="Validation error">
              {actionError}
            </Alert>
          )}
          <Textarea
            label={
              actionModal === 'correction'
                ? 'Correction instructions for student'
                : actionModal === 'verify'
                  ? 'Verification note'
                  : 'Rejection reason (required)'
            }
            rows={4}
            value={actionText}
            onChange={(e) => setActionText(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submittingAction}
              onClick={() => setActionModal(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={actionModal === 'reject' ? 'danger' : 'primary'}
              loading={submittingAction}
            >
              Confirm
            </Button>
          </div>
        </form>
      </Modal>

      {/* Internal Note Modal */}
      <Modal
        open={Boolean(noteIssueId)}
        onClose={() => !savingNote && setNoteIssueId(null)}
        title="Add Internal Reviewer Note"
        description="Internal notes are visible only to admissions staff and are never exposed to students."
      >
        <form onSubmit={handleAddNote} className="space-y-4">
          <Textarea
            label="Internal note"
            rows={3}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Record verification context for other reviewers..."
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={savingNote}
              onClick={() => setNoteIssueId(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingNote}>
              Save Note
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

