import { RefreshCw } from 'lucide-react';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';

export function ErrorBanner({ title = 'Something went wrong', message, onRetry }) {
  return (
    <Alert
      variant="error"
      title={title}
      action={
        onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry} className="bg-white">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        ) : null
      }
    >
      {message || 'Unable to load data. Please try again.'}
    </Alert>
  );
}
