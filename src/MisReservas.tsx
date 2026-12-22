
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock3, Scissors, Search, XCircle, CheckCircle } from 'lucide-react';
import { lookupBooking, cancelBooking } from './lib/api';

type BookingDetails = {
  ok: boolean;
  error?: string;
  booking_number: string;
  customer_name: string;
  service_name: string;
  price: number;
  duration_minutes: number;
  starts_at: string;
  ends_at: string;
  status: string;
};

const money = (n: number) =>
  `$${(n * 1000).toLocaleString('es-CO')}`;

const dateFormat = (date: string) =>
  new Date(date).toLocaleString('es-CO', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Bogota'
  });

export default function MisReservas() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function searchBooking(e: React.FormEvent) {
    e.preventDefault();

    if (phone.replace(/\D/g, '').length < 7 || !code.trim()) {
      setError('Ingresa tu celular y código de reserva.');
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');
    setBooking(null);

    try {
      const result = await lookupBooking(code.trim(), phone);

      if (!result?.ok) {
        setError('No encontramos una reserva con esos datos. Verifica tu celular y código.');
      } else {
        setBooking(result as BookingDetails);
      }
    } catch {
      setError('No fue posible consultar tu reserva. Inténtalo nuevamente.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;

    const confirmed = window.confirm(
      '¿Estás seguro de que deseas cancelar esta reserva?'
    );

    if (!confirmed) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await cancelBooking(
        booking.booking_number,
        phone
      );

      if (!result?.ok) {
        setError(
          result?.error === 'CANNOT_CANCEL'
            ? 'Esta reserva ya no se puede cancelar.'
            : 'No encontramos la reserva.'
        );
      } else {
        setBooking({
          ...booking,
          status: 'CANCELADA'
        });
        setMessage('Tu reserva ha sido cancelada correctamente.');
      }
    } catch {
      setError('No fue posible cancelar la reserva. Inténtalo nuevamente.');
    } finally {
      setBusy(false);
    }
  }

  const confirmed = booking?.status === 'CONFIRMADA';

  return (
    <main>
      <nav className="nav">
        <Link to="/" className="wordmark">
          UROBOROS<span> BARBERÍA</span>
        </Link>
        <Link to="/" className="button outline">
          <ArrowLeft size={15} /> VOLVER
        </Link>
      </nav>

      <section className="section-wrap" style={{
        maxWidth: 650,
        minHeight: '75vh',
        margin: '0 auto',
        paddingTop: 90,
        paddingBottom: 90
      }}>
        <div className="section-heading">
          <span className="eyebrow">AGENDA UROBOROS</span>
          <h2>MIS <em>RESERVAS</em></h2>
          <p className="muted">
            Consulta y administra tus citas de Uroboros Barbería.
          </p>
          <div className="red-rule" />
        </div>

        <form onSubmit={searchBooking} className="booking-modal">
          <label>
            NÚMERO DE CELULAR
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="Tu número de contacto"
              maxLength={20}
              required
            />
          </label>

          <label>
            CÓDIGO DE RESERVA
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              placeholder="Ej. A1B2C3D4E5"
              required
            />
          </label>

          {error && <p className="error">{error}</p>}

          <button
            type="submit"
            className="button primary full"
            disabled={busy}
          >
            <Search size={16} />
            {busy ? 'CONSULTANDO...' : 'CONSULTAR MI RESERVA'}
          </button>
        </form>

        {booking && (
          <div className="booking-modal" style={{ marginTop: 30 }}>
            <p className="eyebrow">DETALLES DE TU RESERVA</p>

            <h2>
              {booking.service_name}
            </h2>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              margin: '20px 0'
            }}>
              {confirmed
                ? <CheckCircle className="success-icon" />
                : <XCircle className="success-icon" />
              }

              <span className="status">
                {booking.status}
              </span>
            </div>

            <p>
              <b>Número de reserva:</b> {booking.booking_number}
            </p>

            <p>
              <b>Cliente:</b> {booking.customer_name}
            </p>

            <p>
              <CalendarDays size={16} /> {dateFormat(booking.starts_at)}
            </p>

            <p>
              <Clock3 size={16} /> Duración: {booking.duration_minutes} minutos
            </p>

            <p>
              <Scissors size={16} /> Servicio: {booking.service_name}
            </p>

            <h3 className="red">
              {money(booking.price)}
            </h3>

            {message && (
              <p className="success-icon">{message}</p>
            )}

            {confirmed && new Date(booking.starts_at) > new Date() && (
              <button
                type="button"
                className="button primary full"
                disabled={busy}
                onClick={handleCancel}
              >
                {busy ? 'PROCESANDO...' : 'CANCELAR MI RESERVA'}
              </button>
            )}

            {!confirmed && (
              <p className="muted">
                Esta reserva ya no está activa.
              </p>
            )}
          </div>
        )}
      </section>

      <footer>
        <div className="wordmark">
          UROBOROS <span>BARBERÍA</span>
        </div>
        <p>ESTILO QUE MARCA TU PRESENCIA</p>
        <small>© {new Date().getFullYear()} UROBOROS BARBERÍA</small>
      </footer>
    </main>
  );
}
