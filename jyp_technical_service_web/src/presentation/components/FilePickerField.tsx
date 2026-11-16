import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, X } from 'lucide-react';
import { validateFile } from '../../data/api/authApi';

interface FilePickerFieldProps {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** true = acepta también PDF (certificados, licencias). */
  acceptDocs?: boolean;
  hint?: string;
}

/** Selector de archivo con validación de tipo/tamaño y preview.
 *  Usado por los formularios de registro (DNI, certificados, fachada). */
export const FilePickerField: React.FC<FilePickerFieldProps> = ({
  label,
  file,
  onChange,
  acceptDocs = false,
  hint,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);

  const handlePick = (f: File | null) => {
    setError('');
    if (!f) {
      onChange(null);
      setPreview(null);
      return;
    }
    const invalid = validateFile(f, acceptDocs);
    if (invalid) {
      setError(invalid);
      return;
    }
    onChange(f);
    if (f.type.startsWith('image/')) {
      const url = URL.createObjectURL(f);
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } else {
      setPreview(null);
    }
  };

  const isImage = !!file && file.type.startsWith('image/');

  return (
    <div>
      <span className="form-label" style={{ display: 'block', marginBottom: 6 }}>{label}</span>
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={acceptDocs ? 'image/jpeg,image/png,image/webp,application/pdf' : 'image/jpeg,image/png,image/webp'}
        onChange={(e) => handlePick(e.target.files?.[0] ?? null)}
      />
      {file ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 12px',
            background: 'var(--bg-input)',
            border: '1px solid var(--border-active)',
            borderRadius: 8,
          }}
        >
          {isImage && preview ? (
            <img
              src={preview}
              alt={label}
              style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }}
            />
          ) : (
            <FileText size={22} color="var(--primary)" />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {file.name}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {(file.size / 1024).toFixed(0)} KB
            </div>
          </div>
          <button
            type="button"
            onClick={() => handlePick(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            title="Quitar archivo"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          style={{
            width: '100%',
            padding: '14px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            background: 'var(--bg-input)',
            border: '1.5px dashed var(--border-light)',
            borderRadius: 8,
            cursor: 'pointer',
            color: 'var(--text-secondary)',
          }}
        >
          <UploadCloud size={20} color="var(--primary)" />
          <span style={{ fontSize: 12 }}>Haz clic para adjuntar</span>
          {hint && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{hint}</span>}
        </button>
      )}
      {error && (
        <div style={{ marginTop: 6, fontSize: 11, color: 'var(--danger)' }}>{error}</div>
      )}
    </div>
  );
};
