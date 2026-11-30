import { ArrowLeftRight } from 'lucide-react';

export function EvidenceComparisonBox({ field, applicationValue, documentValue }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-800">
        <ArrowLeftRight className="h-3.5 w-3.5" />
        <span>Evidence Comparison {field ? `• ${field}` : ''}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-500">Application Form Value</p>
          <p className="mt-1 text-sm font-semibold text-slate-900 break-words">
            {applicationValue || '—'}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-500">Extracted / Required Value</p>
          <p className="mt-1 text-sm font-semibold text-slate-900 break-words">
            {documentValue || '—'}
          </p>
        </div>
      </div>
    </div>
  );
}
