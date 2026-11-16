import React, { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';

interface RatingTag {
  id: number;
  nombre: string;
}

interface ClientRatingModalProps {
  serviceTitle: string;
  technicianName: string;
  onClose: () => void;
  onSubmit: (stars: number, comment: string, tagIds: number[]) => Promise<void>;
  getTags: () => Promise<RatingTag[]>;
}

/** Modal de calificación de servicio completado (reseña mutua cliente↔técnico). */
export const ClientRatingModal: React.FC<ClientRatingModalProps> = ({
  serviceTitle,
  technicianName,
  onClose,
  onSubmit,
  getTags,
}) => {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState<RatingTag[]>([]);
  const [selectedTags, setSelectedTags] = useState<Set<number>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getTags().then((t) => {
      if (!cancelled) setTags(t);
    });
    return () => {
      cancelled = true;
    };
  }, [getTags]);

  const toggleTag = (id: number) => {
    setSelectedTags((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit(stars, comment, Array.from(selectedTags));
      onClose();
    } catch (e: any) {
      setError(e?.message ?? 'No se pudo enviar tu calificación. Inténtalo nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        className="cyber-card"
        style={{ maxWidth: '480px', width: '100%', margin: '0 16px', padding: '24px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ margin: 0 }}>Calificar Servicio</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
              {serviceTitle} — {technicianName}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', margin: '18px 0' }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setStars(n)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
            >
              <Star
                size={32}
                color={n <= stars ? 'var(--warning, #FFB300)' : 'var(--text-muted)'}
                fill={n <= stars ? 'var(--warning, #FFB300)' : 'none'}
              />
            </button>
          ))}
        </div>

        {tags.length > 0 && (
          <>
            <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>¿Qué destacarías?</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    cursor: 'pointer',
                    border: selectedTags.has(tag.id) ? '1px solid var(--primary)' : '1px solid var(--border)',
                    background: selectedTags.has(tag.id) ? 'var(--primary-glow, rgba(57,73,244,0.15))' : 'transparent',
                    color: selectedTags.has(tag.id) ? 'var(--primary)' : 'var(--text-secondary)',
                  }}
                >
                  {tag.nombre}
                </button>
              ))}
            </div>
          </>
        )}

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Cuéntanos cómo fue el servicio (opcional)..."
          rows={3}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--surface-1)',
            color: 'var(--text-primary)',
            fontSize: '13px',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />

        {error && (
          <p style={{ color: 'var(--error, #FF2A42)', fontSize: '12px', marginTop: '10px' }}>{error}</p>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '10px',
              border: '1px solid var(--border)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            Omitir
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{
              flex: 2,
              padding: '10px',
              borderRadius: '10px',
              border: 'none',
              background: 'var(--primary)',
              color: '#fff',
              fontWeight: 600,
              cursor: isSubmitting ? 'default' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
            }}
          >
            {isSubmitting ? 'Enviando...' : 'Enviar Calificación'}
          </button>
        </div>
      </div>
    </div>
  );
};
