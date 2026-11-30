import { Bot, Shield, User } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';
import { Badge } from '../ui/Badge';

const ACTOR_META = {
  student: { label: 'Student', icon: User, tone: 'blue' },
  reviewer: { label: 'Reviewer', icon: Shield, tone: 'amber' },
  admin: { label: 'Admin', icon: Shield, tone: 'amber' },
  system: { label: 'System', icon: Bot, tone: 'slate' },
};

export function TimelineList({ events = [] }) {
  if (!events.length) {
    return (
      <p className="py-6 text-center text-sm text-slate-500">
        No activity recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-5 border-l border-slate-200 pl-5">
      {events.map((item) => {
        const meta = ACTOR_META[item.actorRole] || ACTOR_META.system;
        const Icon = meta.icon;
        return (
          <li key={item.id || `${item.action}-${item.createdAt}`} className="relative">
            <span className="absolute -left-[29px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={meta.tone}>{meta.label}</Badge>
              <span className="text-xs font-medium text-slate-500">
                {formatDateTime(item.createdAt)}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-800">{item.summary}</p>
          </li>
        );
      })}
    </ol>
  );
}
