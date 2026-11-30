import { Eye, FileText, FolderUp, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExtractionBadge } from '../../components/documents/ExtractionBadge';
import { UploadDropzone } from '../../components/documents/UploadDropzone';
import { EmptyState } from '../../components/shared/EmptyState';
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
  Modal,
} from '../../components/ui';
import { getMyApplication } from '../../services/applicationService';
import { notifyError, notifySuccess, notifyWarning } from '../../app/ToastContext';
import {
  deleteDocument,
  getDocumentRequirements,
  getMyDocuments,
  uploadDocument,
} from '../../services/documentService';
import { DOCUMENT_STATUS, DOCUMENT_TYPE_LABELS } from '../../utils/constants';
import { formatDateTime, formatFileSize } from '../../utils/formatters';

export function DocumentsPage() {
  const [application, setApplication] = useState(null);
  const [requirements, setRequirements] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [uploadTargetType, setUploadTargetType] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [detectedIssuesCount, setDetectedIssuesCount] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appRes, reqRes, docRes] = await Promise.all([
        getMyApplication(),
        getDocumentRequirements(),
        getMyDocuments(),
      ]);
      setApplication(appRes.application || appRes);
      setRequirements(reqRes.requiredDocuments || []);
      setDocuments(docRes.documents || []);
    } catch (err) {
      setError(err.message || 'Failed to load documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpload = async (file) => {
    if (!uploadTargetType) return;
    setUploading(true);
    setUploadError('');
    setUploadSuccess('');
    try {
      const res = await uploadDocument({
        applicationId: application?.id,
        documentType: uploadTargetType,
        file,
      });
      const uploaded = res.document || res;
      const issuesCreated = res.validation?.issuesCreated || 0;
      const openIssueCount = res.validation?.openIssueCount || 0;
      setDetectedIssuesCount(openIssueCount);

      const msg = `Uploaded ${uploaded.originalName} (v${uploaded.version || 1}) successfully.`;
      setUploadSuccess(msg);
      if (issuesCreated > 0) {
        notifyWarning(
          'Discrepancy detected by OCR',
          `${issuesCreated} new issue(s) flagged against your application form. Check Issues & Fixes.`
        );
      } else {
        notifySuccess('Document uploaded', msg);
      }
      setUploadTargetType(null);
      await loadData();
    } catch (err) {
      const msg = err.message || 'Upload failed.';
      setUploadError(msg);
      notifyError('Upload failed', msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await deleteDocument(docId);
      notifySuccess('Document removed', 'The document was deleted from your checklist.');
      await loadData();
    } catch (err) {
      const msg = err.message || 'Could not remove document.';
      setError(msg);
      notifyError('Delete failed', msg);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={4} />
        <CardSkeleton lines={4} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadData} />;
  }

  const activeByType = {};
  const historyByType = {};
  documents.forEach((doc) => {
    if (!historyByType[doc.documentType]) historyByType[doc.documentType] = [];
    historyByType[doc.documentType].push(doc);
    if (doc.status !== DOCUMENT_STATUS.REPLACED && !activeByType[doc.documentType]) {
      activeByType[doc.documentType] = doc;
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents Checklist"
        subtitle="Upload required academic and identity documents (PDF, JPG, or PNG up to 5 MB)."
      />

      {uploadSuccess && (
        <Alert variant="success" title="Document uploaded">
          {uploadSuccess}
        </Alert>
      )}

      {detectedIssuesCount > 0 && (
        <Alert
          variant="warning"
          title={`${detectedIssuesCount} verification issue(s) detected`}
          action={
            <Link to="/student/issues">
              <Button size="sm" variant="outline">
                View Issues &amp; Fix
              </Button>
            </Link>
          }
        >
          OCR comparison found a mismatch or low-confidence field compared to your application form.
        </Alert>
      )}

      {requirements.length === 0 ? (
        <EmptyState
          icon={FolderUp}
          title="No document requirements found"
          description="Select a program and intake in your application form to see required documents."
        />
      ) : (
        <div className="grid gap-4">
          {requirements.map((req) => {
            const activeDoc = activeByType[req.documentType];
            const versions = historyByType[req.documentType] || [];
            return (
              <Card key={req.documentType}>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                      <h3 className="text-sm font-semibold text-slate-900">{req.label}</h3>
                      <StatusBadge status={activeDoc ? activeDoc.status : 'missing'} />
                      {activeDoc && <ExtractionBadge source={activeDoc.extractionSource} />}
                    </div>
                    <p className="text-xs text-slate-500">{req.description}</p>
                    {activeDoc && (
                      <p className="text-xs text-slate-600 truncate">
                        File: <span className="font-medium">{activeDoc.originalName}</span> • v
                        {activeDoc.version || 1} • {formatFileSize(activeDoc.sizeBytes)} •{' '}
                        {formatDateTime(activeDoc.uploadedAt)}
                        {versions.length > 1 && ` (${versions.length} versions)`}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeDoc && (
                      <>
                        <Link to={`/student/documents/${activeDoc.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </Button>
                        </Link>
                        {activeDoc.status !== 'accepted' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(activeDoc.id)}
                            title="Delete document"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        )}
                      </>
                    )}
                    <Button
                      variant={activeDoc ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => {
                        setUploadError('');
                        setUploadTargetType(req.documentType);
                      }}
                    >
                      {activeDoc ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5" />
                          Replace
                        </>
                      ) : (
                        <>
                          <FolderUp className="h-3.5 w-3.5" />
                          Upload
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Version History Summary */}
      {documents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>All Uploaded Versions ({documents.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {doc.originalName}
                    </span>
                    <span className="text-xs text-slate-500">v{doc.version || 1}</span>
                    <StatusBadge status={doc.status} />
                    <ExtractionBadge source={doc.extractionSource} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType} •{' '}
                    {formatFileSize(doc.sizeBytes)} • {formatDateTime(doc.uploadedAt)}
                  </p>
                </div>
                <Link to={`/student/documents/${doc.id}`} className="shrink-0">
                  <Button variant="ghost" size="sm">
                    View details
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Modal
        open={Boolean(uploadTargetType)}
        onClose={() => !uploading && setUploadTargetType(null)}
        title={
          uploadTargetType
            ? `Upload ${DOCUMENT_TYPE_LABELS[uploadTargetType] || uploadTargetType}`
            : 'Upload Document'
        }
        description="Uploading a replacement preserves your previous document version in history."
      >
        <div className="space-y-4">
          {uploadError && (
            <Alert variant="error" title="Upload failed">
              {uploadError}
            </Alert>
          )}
          <UploadDropzone uploading={uploading} onFileSelected={handleUpload} />
        </div>
      </Modal>
    </div>
  );
}
