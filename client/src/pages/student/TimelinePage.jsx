import { Clock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/shared/EmptyState';
import { ErrorBanner } from '../../components/shared/ErrorBanner';
import { PageHeader } from '../../components/shared/PageHeader';
import { TimelineList } from '../../components/shared/TimelineList';
import { Card, CardContent, CardSkeleton } from '../../components/ui';
import { getApplicationTimeline } from '../../services/applicationService';

export function TimelinePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTimeline = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getApplicationTimeline();
      setEvents(res.timeline || []);
    } catch (err) {
      setError(err.message || 'Unable to load timeline.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTimeline();
  }, [loadTimeline]);

  if (loading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorBanner message={error} onRetry={loadTimeline} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Timeline"
        subtitle="Chronological audit trail of submissions, document uploads, validation checks, and reviews."
      />

      {events.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No timeline events yet"
          description="Events will appear here as you fill your application and upload documents."
        />
      ) : (
        <Card>
          <CardContent>
            <TimelineList events={events} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
