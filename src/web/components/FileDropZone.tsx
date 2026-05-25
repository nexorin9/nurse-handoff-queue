import React, { useCallback, useState } from 'react';

interface FileDropZoneProps {
  onFileAccepted: (file: File) => void;
  accept?: string;
  maxSizeMB?: number;
  disabled?: boolean;
}

export default function FileDropZone({
  onFileAccepted,
  accept = '.json,.csv',
  maxSizeMB = 10,
  disabled = false,
}: FileDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const validateFile = useCallback((file: File): string | null => {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `文件大小超过 ${maxSizeMB}MB 限制`;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    const acceptExts = accept.split(',').map((e) => e.trim().toLowerCase().replace('.', ''));
    if (ext && !acceptExts.includes(ext)) {
      return `不支持的文件类型，仅支持: ${accept}`;
    }

    return null;
  }, [maxSizeMB, accept]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    setError(null);

    if (disabled) return;

    const files = e.dataTransfer.files;
    if (files.length === 0) return;

    const file = files[0];
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    onFileAccepted(file);
  }, [disabled, validateFile, onFileAccepted]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    onFileAccepted(file);
    e.target.value = '';
  }, [validateFile, onFileAccepted]);

  return (
    <div
      className={`
        border-2 border-dashed rounded-lg p-8 text-center transition-colors
        ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-blue-400'}
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => {
        if (!disabled) {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = accept;
          input.onchange = handleFileSelect;
          input.click();
        }
      }}
    >
      <div className="flex flex-col items-center gap-3">
        <svg
          className={`w-12 h-12 ${isDragging ? 'text-blue-500' : 'text-gray-400'}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
        <div>
          <p className="text-gray-700 font-medium">
            拖拽文件到此处，或点击选择文件
          </p>
          <p className="text-gray-500 text-sm mt-1">
            支持 JSON、CSV 文件，最大 {maxSizeMB}MB
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 text-red-600 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}