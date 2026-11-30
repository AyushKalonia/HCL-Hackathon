import { ExternalLink, FileText } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ExtractionBadge } from '../../components/documents/ExtractionBadge';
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
import { getDocumentById, getPreviewUrl } from '../../services/documentService';
import { DOCUMENT_TYPE_LABELS } from '../../utils/constants';
import { formatConfidence, formatDateTime, formatFileSize } from '../../utils/formatters';

export function DocumentDetailPage() {
  const { documentId } = useParams();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDocument = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDocumentById(documentId);
      setDoc(res.document || res);
    } catch (err) {
      setError(err.message || 'Unable to load document details.');
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    loadDocument();
  }, [loadDocument]);

  if (loading) return <CardSkeleton lines={5} />;
  if (error) return <ErrorBanner message={error} onRetry={loadDocument} />;
  if (!doc) return null;

  const previewUrl = getPreviewUrl(doc.id);
  const extractedEntries = Object.entries(doc.extractedFields || {});

  return (
    <div className="space-y-6">
      <PageHeader
        title={doc.originalName}
        subtitle={`${DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType} • Version ${
          doc.version || 1
        }`}
        backTo="/student/documents"
        backLabel="Back to Documents"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={doc.status} />
            <ExtractionBadge source={doc.extractionSource} />
          </div>
        }
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Document Metadata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Type</span>
              <span className="font-medium text-slate-900">
                {DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">File Size</span>
              <span className="font-medium text-slate-900">{formatFileSize(doc.sizeBytes)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">MIME Type</span>
              <span className="font-medium text-slate-900">{doc.mimeType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Uploaded At</span>
              <span className="font-medium text-slate-900">{formatDateTime(doc.uploadedAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Extraction Confidence</span>
              <span className="font-medium text-slate-900">
                {formatConfidence(doc.extractionConfidence)}
              </span>
            </div>
            {doc.storageProvider && (
              <div className="flex justify-between">
                <span className="text-slate-500">Storage</span>
                <span className="font-medium text-slate-900">{doc.storageProvider}</span>
              </div>
            )}

            <div className="pt-2">
              {previewUrl ? (
                <a href={previewUrl} target="_blank" rel="noreferrer">
                  <Button variant="outline" size="sm" className="w-full">
                    <ExternalLink className="h-4 w-4" />
                    Open Authorized File Preview
                  </Button>
                </a>
              ) : (
                <Alert variant="info" title="File Preview">
                  File preview URL is unavailable for this document.
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Extracted Fields</CardTitle>
              <ExtractionBadge source={doc.extractionSource} />
            </div>
          </CardHeader>
          <CardContent>
            {extractedEntries.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <FileText className="h-4 w-4" />
                <span>No extracted fields available yet.</span>
              </div>
            ) : (
              <dl className="divide-y divide-slate-100">
                {extractedEntries.map(([key, val]) => (
                  <div key={key} className="flex justify-between gap-4 py-2.5 text-sm">
                    <dt className="text-slate-500 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </dt>
                    <dd className="font-medium text-slate-900 text-right">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
