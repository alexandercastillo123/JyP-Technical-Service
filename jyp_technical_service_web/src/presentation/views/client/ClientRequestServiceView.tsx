import React, { useEffect, useState } from 'react';
import {
  Laptop,
  Monitor,
  Wifi,
  Video,
  FileCode,
  CheckCircle,
  AlertCircle,
  DollarSign,
  Calendar,
  Crosshair,
} from 'lucide-react';
import {
  ServiceCategory,
  ServiceCategoryOption,
  ServicePriority,
  ServiceRequest,
  UserEntity,
  SavedLocation,
} from '../../../domain/types';
import {
  DEFAULT_LOCATION,
  MAX_SCHEDULE_DAYS_AHEAD,
  TIME_SLOTS,
  formatLongDate,
} from '../../constants';

/** Icono por tipo de categoría (las claves son un catálogo visual finito). */
const CATEGORY_ICONS: Record<ServiceCategory, typeof Laptop> = {
  laptop: Laptop,
  pc_desktop: Monitor,
  network: Wifi,
  cctv: Video,
  software: FileCode,
  maintenance: FileCode,
  data_recovery: Monitor,
};

/** Fecha local en formato YYYY-MM-DD (compatible con input type="date"). */
function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface ClientRequestServiceViewProps {
  branchId: string;
  branchName: string;
  currentUser: UserEntity;
  categories: ServiceCategoryOption[];
  onSubmitRequest: (
    data: Omit<ServiceRequest, 'id' | 'createdAt' | 'status'> & { categoryId: number; ubicacionId?: number },
  ) => void;
  /** Cotización algorítmica del backend (GET /services/estimate-price). */
  getEstimate?: (
    categoryId: number,
    priority: ServicePriority,
    latitude: number,
    longitude: number,
  ) => Promise<{ estimado: number; minimo: number; maximo: number } | null>;
  /** Lugares guardados del cliente para elegir como dirección de atención. */
  savedLocations?: SavedLocation[];
  getSavedLocations?: () => Promise<SavedLocation[]>;
  onSaveLocation?: (data: Omit<SavedLocation, 'id'>) => Promise<SavedLocation[]>;
}

export const ClientRequestServiceView: React.FC<ClientRequestServiceViewProps> = ({
  branchId,
  branchName,
  currentUser,
  categories,
  onSubmitRequest,
  getEstimate,
  savedLocations,
  getSavedLocations,
  onSaveLocation,
}) => {
  const [categoryKey, setCategoryKey] = useState<ServiceCategory | ''>(
    categories[0]?.key ?? '',
  );
  const [title, setTitle] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [description, setDescription] = useState('');
  // La urgencia se expresa con la fecha y franja horaria elegidas en la agenda.
  const priority: ServicePriority = 'normal';
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('');
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [scheduledDate, setScheduledDate] = useState('');
  const [timeSlot, setTimeSlot] = useState<string>('');
  const [customPrice, setCustomPrice] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [savedLocId, setSavedLocId] = useState('');
  const [savedLocList, setSavedLocList] = useState<SavedLocation[]>(savedLocations ?? []);
  const [saveNewPlace, setSaveNewPlace] = useState(false);
  const [newPlaceLabel, setNewPlaceLabel] = useState('');
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');

  // Carga inicial de los lugares guardados del cliente.
  useEffect(() => {
    if (!getSavedLocations) return;
    let cancelled = false;
    getSavedLocations()
      .then((locs) => { if (!cancelled) setSavedLocList(locs); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  // Aplica un lugar guardado: rellena dirección, distrito y coordenadas.
  const applySavedLocation = (id: string) => {
    setSavedLocId(id);
    if (!id) return;
    const loc = savedLocList.find((l) => String(l.id) === id);
    if (!loc) return;
    setAddress(loc.direccion);
    if (loc.distrito) setDistrict(loc.distrito);
    if (loc.latitud != null && loc.longitud != null) {
      setLocation({ latitude: Number(loc.latitud), longitude: Number(loc.longitud) });
    }
    setSaveNewPlace(false);
  };

  // GPS del navegador + geocodificación inversa para rellenar la dirección.
  const useCurrentLocation = () => {
    if (!navigator.geolocation) { setGeoStatus('error'); return; }
    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation({ latitude, longitude });
        setSavedLocId('');
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=es`,
          );
          const data = await res.json();
          const addr = data.address ?? {};
          const calle = [addr.road ?? addr.pedestrian ?? addr.footway, addr.house_number]
            .filter(Boolean)
            .join(' ');
          setAddress(calle || (data.display_name ?? '').split(',').slice(0, 2).join(','));
          setDistrict(
            addr.suburb ?? addr.city_district ?? addr.residential ?? addr.town ??
            addr.city ?? addr.municipality ?? '',
          );
          setGeoStatus('ok');
        } catch {
          setGeoStatus('ok'); // coords listas; el cliente completa la dirección
        }
      },
      () => setGeoStatus('error'),
      { timeout: 10000 },
    );
  };

  // GPS silencioso para la cotización (fallback: DEFAULT_LOCATION de constants)
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => setLocation(DEFAULT_LOCATION),
      { timeout: 8000 },
    );
  }, []);

  const today = toLocalIsoDate(new Date());
  const maxDate = toLocalIsoDate(
    new Date(Date.now() + MAX_SCHEDULE_DAYS_AHEAD * 24 * 60 * 60 * 1000),
  );

  const currentCat = categories.find((c) => c.key === categoryKey) ?? categories[0];
  // Cálculo local solo como respaldo mientras llega la cotización del backend.
  const localEstimate = Math.round(currentCat?.basePrice ?? 50);
  const [backendEstimate, setBackendEstimate] = useState<{
    estimado: number;
    minimo: number;
    maximo: number;
  } | null>(null);

  // Cotización algorítmica real del backend (auditoría PROP-05): se recalcula
  // al cambiar de categoría o de ubicación. La urgencia se define con la
  // fecha y franja horaria de la agenda, no con un selector de prioridad.
  useEffect(() => {
    if (!getEstimate || !currentCat) return;
    let cancelled = false;
    getEstimate(
      currentCat.id,
      priority,
      location.latitude,
      location.longitude,
    ).then((est) => {
      if (!cancelled && est) setBackendEstimate(est);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryKey, location.latitude, location.longitude]);

  const estimatedPrice = backendEstimate?.estimado || localEstimate;
  const minAllowedPrice = backendEstimate?.minimo || Math.max(25, Math.round(estimatedPrice * 0.75));
  const maxAllowedPrice = backendEstimate?.maximo || Math.round(estimatedPrice * 1.40);

  const activeOfferPrice = customPrice ? parseFloat(customPrice) : estimatedPrice;

  const handlePriceChange = (val: string) => {
    setCustomPrice(val);
    const num = parseFloat(val);
    if (!isNaN(num)) {
      if (num < minAllowedPrice) {
        setPriceError(`El precio mínimo permitido es S/. ${minAllowedPrice.toFixed(2)}. No se admiten tarifas menores para garantizar técnicos calificados.`);
      } else if (num > maxAllowedPrice) {
        setPriceError(`El precio sugerido no debe superar S/. ${maxAllowedPrice.toFixed(2)}.`);
      } else {
        setPriceError(null);
      }
    } else {
      setPriceError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !currentCat || !scheduledDate || !timeSlot) return;

    if (customPrice) {
      const num = parseFloat(customPrice);
      if (isNaN(num) || num < minAllowedPrice || num > maxAllowedPrice) {
        setPriceError(`Por favor ingresa un precio válido entre S/. ${minAllowedPrice.toFixed(2)} y S/. ${maxAllowedPrice.toFixed(2)}.`);
        return;
      }
    }

    if (saveNewPlace && newPlaceLabel.trim() && onSaveLocation) {
      void onSaveLocation({
        etiqueta: newPlaceLabel.trim(),
        direccion: address,
        distrito: district || undefined,
        latitud: location.latitude,
        longitud: location.longitude,
      })
        .then((locs) => setSavedLocList(locs))
        .catch(() => undefined);
    }

    onSubmitRequest({
      clientId: currentUser.id,
      clientName: currentUser.fullName,
      clientPhone: currentUser.phone,
      clientAvatar: currentUser.avatarUrl,
      branchId,
      branchName,
      category: currentCat.key,
      categoryId: currentCat.id,
      categoryLabel: currentCat.label,
      title,
      description,
      deviceType: currentCat.label,
      deviceBrandModel: deviceModel || 'Dispositivo de cliente',
      address,
      district,
      latitude: location.latitude,
      longitude: location.longitude,
      priority: 'normal',
      estimatedPrice: activeOfferPrice,
      scheduledDate,
      timeSlot,
      ubicacionId: savedLocId ? Number(savedLocId) : undefined,
    });

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="cyber-card" style={{ maxWidth: '600px', margin: '40px auto', textAlign: 'center', padding: '40px' }}>
        <CheckCircle size={48} color="var(--primary)" style={{ margin: '0 auto 16px' }} />
        <h2>¡Solicitud Publicada en Tiempo Real!</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.6 }}>
          Tu requerimiento ha sido emitido con precio ofertado de <strong>S/. {activeOfferPrice.toFixed(2)}</strong>.
          Los técnicos certificados están recibiendo tu solicitud para postular o enviar contrapropuestas.
        </p>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px', lineHeight: 1.6 }}>
          {scheduledDate && timeSlot && (
            <>
              Cita agendada: <strong>{formatLongDate(scheduledDate)}</strong> entre <strong>{timeSlot}</strong>.
              Recibirás un recordatorio 24 h antes y 45 min antes de la visita.
            </>
          )}
        </p>
        <button
          className="btn btn-primary"
          style={{ marginTop: '24px' }}
          onClick={() => {
            setTitle('');
            setDescription('');
            setCustomPrice('');
            setScheduledDate('');
            setTimeSlot('');
            setSubmitted(false);
          }}
        >
          Crear Otra Solicitud
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2>Publicar Solicitud de Soporte Técnico IT</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          Sistema con despacho geográfico en tiempo real, agenda de cita y cálculo regulado de tarifas (anti-precios irreales).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="cyber-card">
        {/* Step 1: Category Selection (catálogo real del backend) */}
        <div className="form-group">
          <label className="form-label">1. Selecciona la Especialidad:</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
            {categories.map((c) => {
              const Icon = CATEGORY_ICONS[c.key] ?? Monitor;
              const isSelected = categoryKey === c.key;

              return (
                <div
                  key={c.id}
                  style={{
                    background: isSelected ? 'var(--primary-surface)' : 'var(--bg-input)',
                    border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: '6px',
                    padding: '12px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onClick={() => {
                    setCategoryKey(c.key);
                    setPriceError(null);
                  }}
                >
                  <Icon size={24} color={isSelected ? 'var(--primary)' : 'var(--text-secondary)'} style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontSize: '12px', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--primary)' : 'var(--text-primary)' }}>
                    {c.label}
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    Base S/. {c.basePrice.toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Device Model & Title */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label">Título del Problema:</label>
            <input
              type="text"
              required
              minLength={3}
              placeholder="Ej: Laptop recalienta y se apaga de golpe"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Marca y Modelo del Dispositivo:</label>
            <input
              type="text"
              required
              placeholder="Ej: Lenovo ThinkPad T14 Gen 2"
              value={deviceModel}
              onChange={(e) => setDeviceModel(e.target.value)}
              className="form-input"
            />
          </div>
        </div>

        {/* Step 3: Detailed Description */}
        <div className="form-group">
          <label className="form-label">Descripción Detallada de la Falla:</label>
          <textarea
            rows={3}
            required
            minLength={10}
            placeholder="Indica qué ocurrió, si se escuchan ruidos, pantallas azules o si necesitas cambio de pieza... (mínimo 10 caracteres)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="form-textarea"
          />
        </div>

        {/* Step 4: Agenda tu servicio (fecha + franja) */}
        <div
          style={{
            background: 'var(--bg-surface-2)',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            padding: '16px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
            <Calendar size={16} color="var(--primary)" />
            <span style={{ fontWeight: 700, fontSize: '13px' }}>4. Agenda tu servicio</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Día de la visita:</label>
              <input
                type="date"
                required
                min={today}
                max={maxDate}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Franja horaria:</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {TIME_SLOTS.map((slot) => {
                  const isSelected = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '16px',
                        border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                        background: isSelected ? 'var(--primary-surface)' : 'var(--bg-input)',
                        color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                        fontSize: '12px',
                        fontWeight: isSelected ? 700 : 500,
                        cursor: 'pointer',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {scheduledDate && timeSlot && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '12px', marginBottom: 0 }}>
              El técnico llegará entre <strong>{timeSlot}</strong> del <strong>{formatLongDate(scheduledDate)}</strong>.
              Te avisaremos 24 h antes y 45 min antes de la visita.
            </p>
          )}
        </div>

        {/* Step 5: Lugar de atención (lugares guardados + geolocalización) */}
        <div className="form-group">
          <label className="form-label">5. Lugar de Atención:</label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '10px', marginBottom: '10px' }}>
            <select
              className="form-select"
              value={savedLocId}
              onChange={(e) => applySavedLocation(e.target.value)}
            >
              <option value="">Elegir de mis lugares guardados…</option>
              {savedLocList.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.etiqueta} — {l.direccion}{l.es_principal ? ' ★' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={useCurrentLocation}
              disabled={geoStatus === 'loading'}
              title="Detectar mi ubicación actual"
            >
              <Crosshair size={15} /> {geoStatus === 'loading' ? 'Ubicando…' : 'Usar mi ubicación'}
            </button>
          </div>

          {geoStatus === 'ok' && (
            <p style={{ color: 'var(--success)', fontSize: '12px', margin: '0 0 10px' }}>
              ✓ Ubicación detectada. Revisa y completa la dirección si es necesario.
            </p>
          )}
          {geoStatus === 'error' && (
            <p style={{ color: 'var(--error)', fontSize: '12px', margin: '0 0 10px' }}>
              No se pudo obtener tu ubicación. Revisa los permisos del navegador o escribe la dirección manualmente.
            </p>
          )}

          <input
            type="text"
            required
            placeholder="Ej: Av. Larco 743, Dpto 602, Miraflores"
            value={address}
            onChange={(e) => { setAddress(e.target.value); setSavedLocId(''); }}
            className="form-input"
            style={{ marginBottom: '10px' }}
          />
          <input
            type="text"
            required
            placeholder="Ej: Miraflores"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="form-input"
          />

          {!savedLocId && address.trim().length > 5 && onSaveLocation && (
            <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={saveNewPlace}
                  onChange={(e) => setSaveNewPlace(e.target.checked)}
                />
                <span>Guardar este lugar para próximas solicitudes</span>
              </label>
              {saveNewPlace && (
                <input
                  type="text"
                  placeholder="Etiqueta: Ej. Mi Casa, Oficina…"
                  value={newPlaceLabel}
                  onChange={(e) => setNewPlaceLabel(e.target.value)}
                  className="form-input"
                  style={{ maxWidth: '240px', padding: '6px 10px', fontSize: '12px' }}
                />
              )}
            </div>
          )}
        </div>

        {/* Step 6: Regulated Price Estimator with InDrive Margin */}
        <div
          style={{
            background: 'var(--bg-surface-2)',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            padding: '16px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <DollarSign size={16} color="var(--primary)" />
              <span style={{ fontWeight: 700, fontSize: '13px' }}>Regulación de Precio Estimado (Margen ±25%)</span>
            </div>
            <span className="chip chip-normal" style={{ fontSize: '11px' }}>
              Rango Seguro: S/. {minAllowedPrice} - S/. {maxAllowedPrice}
            </span>
          </div>

          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '12px', lineHeight: 1.5 }}>
            El sistema calculó una tarifa estimada de <strong>S/. {estimatedPrice.toFixed(2)}</strong> para esta categoría.
            Para proteger la seriedad del servicio, puedes ajustar tu oferta inicial dentro del margen permitido. No se permiten montos no razonables como 1 sol.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Tu Oferta Inicial Propuesta (S/.):</label>
              <input
                type="number"
                min={minAllowedPrice}
                max={maxAllowedPrice}
                step="5"
                placeholder={estimatedPrice.toString()}
                value={customPrice}
                onChange={(e) => handlePriceChange(e.target.value)}
                className="form-input"
                style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}
              />
            </div>
            <div style={{ flex: 1, padding: '10px', background: 'var(--bg-input)', borderRadius: '4px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>PRECIO ESTIMADO DEL SISTEMA</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                S/. {estimatedPrice.toFixed(2)}
              </div>
            </div>
          </div>

          {priceError && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--error)', fontSize: '12px', marginTop: '8px' }}>
              <AlertCircle size={14} />
              <span>{priceError}</span>
            </div>
          )}
        </div>

        {/* Estimate & Submit Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '16px',
            borderTop: '1px solid var(--border)',
            marginTop: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Tarifa a Publicar a Técnicos
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
              S/. {activeOfferPrice.toFixed(2)}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
              Los técnicos podrán postular o sugerir contrapropuesta
            </div>
          </div>

          <button
            type="submit"
            disabled={Boolean(priceError)}
            className="btn btn-primary"
            style={{ padding: '12px 28px', fontSize: '14px', opacity: priceError ? 0.6 : 1 }}
          >
            Confirmar y Emitir Solicitud
          </button>
        </div>
      </form>
    </div>
  );
};
