import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  Loader2,
  Send,
  XCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { STATUS_META } from '../../utils/constants';
import { Badge } from '../ui/Badge';

const ICON_MAP = {
  draft: FileEdit,
  submitted: Send,
  under_review: Clock,
  action_required: AlertTriangle,
  verified: CheckCircle2,
  rejected: XCircle,
  withdrawn: XCircle,
  open: AlertCircle,
  awaiting_student: AlertTriangle,
  resubmitted: RefreshCw,
  resolved: CheckCircle2,
  escalated: AlertTriangle,
  closed: XCircle,
  missing: AlertTriangle,
  uploaded: Send,
  processing: Loader2,
  processed: CheckCircle2,
  needs_review: AlertTriangle,
  accepted: CheckCircle2,
  replaced: RefreshCw,
  low: AlertCircle,
  medium: AlertTriangle,
  high: AlertTriangle,
};

export function StatusBadge({ status, className = '' }) {
  const key = String(status || 'draft').toLowerCase();
  const meta = STATUS_META[key] || { label: status || 'Unknown', tone: 'slate' };
  const Icon = ICON_MAP[key] || AlertCircle;

  return (
    <Badge tone={meta.tone} className={className}>
      <Icon className={`h-3.5 w-3.5 shrink-0 ${key === 'processing' ? 'animate-spin' : ''}`} />
      <span>{meta.label}</span>
    </Badge>
  );
}
