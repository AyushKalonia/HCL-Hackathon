import { ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, Alert } from '../../components/ui';

export function AdminPlaceholderPage({ title = 'Admin Dashboard' }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-slate-700" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Alert variant="info" title="Admin & Reviewer Module Placeholder">
          This route is reserved for the Admin & AI Verification module. Role-based routing and
          session protection are active.
        </Alert>
      </CardContent>
    </Card>
  );
}
