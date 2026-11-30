import { FileUp, Loader2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { ALLOWED_FILE_EXTENSIONS, ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from '../../utils/constants';
import { Alert } from '../ui';

export function UploadDropzone({ onFileSelected, uploading = false, disabled = false, label = 'Upload PDF, JPG, or PNG (max 5 MB)' }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [clientError, setClientError] = useState('');

  const validateAndEmit = (file) => {
    setClientError('');
    if (!file) return;
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setClientError('Unsupported file format. Please upload a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size === 0) {
      setClientError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setClientError('File exceeds the 5 MB maximum size limit.');
      return;
    }
    onFileSelected?.(file);
  };

  return (
    <div className="space-y-2.5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled || uploading) return;
          const file = e.dataTransfer.files?.[0];
          validateAndEmit(file);
        }}
        onClick={() => {
          if (!disabled && !uploading) inputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled && !uploading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragging
            ? 'border-blue-500 bg-blue-50/70'
            : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-slate-50'
        } ${disabled || uploading ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_FILE_EXTENSIONS.join(',')}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            validateAndEmit(file);
            e.target.value = '';
          }}
        />
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        ) : (
          <FileUp className="h-7 w-7 text-blue-600" />
        )}
        <p className="mt-2 text-sm font-medium text-slate-800">
          {uploading ? 'Uploading and processing document...' : 'Click to select or drag & drop'}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">{label}</p>
      </div>

      {clientError && (
        <Alert variant="error" title="Invalid file">
          {clientError}
        </Alert>
      )}
    </div>
  );
}
