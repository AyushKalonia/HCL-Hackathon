import { Cpu, FlaskConical, UserCheck } from 'lucide-react';
import { EXTRACTION_SOURCE_META } from '../../utils/constants';
import { Badge } from '../ui/Badge';

const ICONS = {
  ocr: Cpu,
  fixture: FlaskConical,
  manual: UserCheck,
};

export function ExtractionBadge({ source }) {
  const key = String(source || 'manual').toLowerCase();
  const meta = EXTRACTION_SOURCE_META[key] || EXTRACTION_SOURCE_META.manual;
  const Icon = ICONS[key] || UserCheck;

  return (
    <span title={meta.description}>
      <Badge tone={meta.tone}>
        <Icon className="h-3 w-3 shrink-0" />
        <span>{meta.label}</span>
      </Badge>
    </span>
  );
}
