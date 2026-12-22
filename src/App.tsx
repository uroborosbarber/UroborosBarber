
import { useEffect, useMemo, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Clock3,
  Crown,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  CalendarDays,
  X,
  Menu
} from 'lucide-react';

import { configured } from './lib/supabase';
import { createBooking, getServices, getSlots } from './lib/api';
import type { Service, Slot } from './types';
import Admin from './admin/Admin';
import MisReservas from './MisReservas';

const money=(n:number)=>`$${(n*1000).toLocaleString('es-CO')}`;

const wa = (text: string) =>
  `https://wa.me/${(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

const fallback: Service[] = [
  {
    id: 'corte',
    name: 'CORTE',
    description: 'Corte de cabello personalizado.',
    price: 20,
    duration_minutes: 30,
    category: 'ESENCIALES',
    includes: ['Corte de cabello'],
    active: true,
    featured: false
  },
  {
    id: 'corte-barba-cejas',
    name: 'CORTE CON BARBA Y CEJAS',
    description: 'Corte de cabello, arreglo de barba y diseño de cejas.',
    price: 30,
    duration_minutes: 45,
    category: 'ESENCIALES',
    includes: ['Corte de cabello', 'Arreglo de barba', 'Diseño de cejas'],
    active: true,
    featured: false
  },
  {
    id: 'corte-barba',
    name: 'CORTE CON BARBA',
    description: 'Corte de cabello y arreglo de barba.',
    price: 28,
    duration_minutes: 40,
    category: 'ESENCIALES',
    includes: ['Corte de cabello', 'Arreglo de barba'],
    active: true,
    featured: false
  },
  {
    id: 'corte-cejas',
    name: 'CORTE + CEJAS',
    description: 'Corte de cabello y diseño de cejas.',
    price: 24,
    duration_minutes: 35,
    category: 'ESENCIALES',
    includes: ['Corte de cabello', 'Diseño de cejas'],
    active: true,
    featured: false
  },
  {
    id: 'lineas',
    name: 'LÍNEAS',
    description: 'Diseño de líneas y detalles de precisión.',
    price: 5,
    duration_minutes: 15,
    category: 'ESENCIALES',
    includes: ['Diseño de líneas'],
    active: true,
    featured: false
  },
  {
    id: 'onix',
    name: 'CORTE ÓNIX',
    description: 'Una experiencia de cuidado y precisión.',
    price: 35,
    duration_minutes: 55,
    category: 'PREMIUM',
    includes: [
      'Corte de cabello',
      'Diseño de cejas',
      'Mascarilla negra',
      'Masaje ocular'
    ],
    active: true,
    featured: true
  },
  {
    id: 'alquimia',
    name: 'CORTE ALQUIMIA',
    description: 'Corte y cuidado facial complementario.',
    price: 40,
    duration_minutes: 65,
    category: 'PREMIUM',
    includes: [
      'Corte de cabello',
      'Diseño de cejas',
      'Mascarilla negra',
      'Semilimpieza facial'
    ],
    active: true,
    featured: true
  },
  {
    id: 'aureo',
    name: "UROBOROS AU'REO",
    description: 'Experiencia completa, corte, barba, cejas, limpieza facial profunda, malé facial y una bebida incluida.',
    price: 50,
    duration_minutes: 90,
    category: 'INSIGNIA',
    includes: [
      'Corte',
      'Barba',
      'Cejas',
      'Limpieza facial profunda',
      'Malé facial',
      'Una bebida incluida'
    ],
    active: true,
    featured: true
  }
];

function Catalog() {
  const [services, setServices] = useState<Service[]>(fallback);
  const [selected, setSelected] = useState<Service[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [booking, setBooking] = useState<Service | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (configured) getServices().then(setServices).catch(() => {});
  }, []);

  const total = useMemo(
    () => selected.reduce((s, x) => s + x.price, 0),
    [selected]
  );

  const toggle = (s: Service) =>
    setSelected(old =>
      old.some(x => x.id === s.id)
        ? old.filter(x => x.id !== s.id)
        : [...old, s]
    );

  const message =
    `Hola, quiero consultar disponibilidad para:\n` +
    `${selected.map(s => `• ${s.name} — ${money(s.price)}`).join('\n')}\n` +
    `Total: ${money(total)}`;

  const groups = ['ESENCIALES', 'PREMIUM'];

  return (
    <main>
      <nav className="nav">
        <a href="#inicio" className="wordmark">
          UROBOROS<span> BARBERÍA</span>
        </a>

        <button
          className="mobile-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Abrir menú"
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>

        <div className={`navlinks ${mobileMenu ? 'show' : ''}`}>
          <a href="#servicios" onClick={() => setMobileMenu(false)}>
            SERVICIOS
          </a>

          <a href="#aureo" onClick={() => setMobileMenu(false)}>
            AU'REO
          </a>

          <a href="#experiencia" onClick={() => setMobileMenu(false)}>
            TU EXPERIENCIA
          </a>

          <Link
            to="/mis-reservas"
            onClick={() => setMobileMenu(false)}
          >
            MIS RESERVAS
          </Link>

          <Link
            to="/admin"
            onClick={() => setMobileMenu(false)}
          >
            ADMIN
          </Link>
        </div>
      </nav>

      <section className="hero" id="inicio">
        <div className="smoke smoke-one" />
        <div className="smoke smoke-two" />
        <div className="hero-mark">U</div>
        <p className="eyebrow">BARBERÍA · EST. EXCLUSIVIDAD</p>
        <h1>
          UROBOROS<br />
          <span>BARBERÍA</span>
        </h1>
        <div className="red-rule" />
        <p className="tagline">ESTILO QUE MARCA TU PRESENCIA</p>
        <p className="muted">Calidad. Detalle. Actitud.</p>
        <a className="button primary" href="#servicios">
          EXPLORAR EXPERIENCIA <ArrowDown size={15} />
        </a>
        <div className="hero-bottom">
          BOGOTÁ · COLOMBIA
          <span>PRECISIÓN EN CADA DETALLE</span>
        </div>
      </section>

      <section className="intro section-wrap" id="servicios">
        <p className="eyebrow">EL ARTE DEL DETALLE</p>
        <h2>UN ESTILO <em>PROPIO.</em></h2>
        <p className="muted">
          Selecciona tu servicio y descubre cada detalle de la experiencia UROBOROS.
        </p>
      </section>

      {groups.map((group, i) => (
        <section className="section-wrap service-section" key={group}>
          <div className="section-heading">
            <span className="eyebrow">
              0{i + 1} / COLECCIÓN
            </span>
            <h2>
              {group === 'ESENCIALES' ? 'SERVICIOS' : 'CORTES'}{' '}
              <em>{group === 'ESENCIALES' ? '' : 'PREMIUM'}</em>
            </h2>
            <div className="red-rule" />
          </div>

          <div className="service-grid">
            {services
              .filter(s => s.category === group)
              .map((s, index) => (
                <article
                  className={`service-card ${
                    expanded === s.id ? 'expanded' : ''
                  } ${
                    selected.some(x => x.id === s.id) ? 'chosen' : ''
                  }`}
                  key={s.id}
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <button
                    className="card-open"
                    onClick={() =>
                      setExpanded(expanded === s.id ? null : s.id)
                    }
                    aria-expanded={expanded === s.id}
                  >
                    <div className="service-icon">
                      {group === 'PREMIUM' ? <Crown /> : <Scissors />}
                    </div>

                    <div className="card-meta">
                      <span>
                        {group === 'PREMIUM'
                          ? 'TRATAMIENTO PREMIUM'
                          : 'SERVICIO'}
                      </span>
                      <b>{money(s.price)}</b>
                    </div>

                    <h3>{s.name}</h3>
                    <p>{s.description}</p>

                    <span className="discover">
                      {expanded === s.id
                        ? 'CERRAR DETALLES'
                        : 'DESCUBRIR SERVICIO'}{' '}
                      <ArrowUpRight size={14} />
                    </span>
                  </button>

                  {expanded === s.id && (
                    <div className="expanded-content">
                      <span className="eyebrow">EL SERVICIO INCLUYE</span>

                      <ul>
                        {s.includes.map(x => (
                          <li key={x}>
                            <Check size={14} />
                            {x}
                          </li>
                        ))}
                      </ul>

                      <div className="card-actions">
                        <button
                          className="button outline"
                          onClick={() => toggle(s)}
                        >
                          {selected.some(x => x.id === s.id)
                            ? 'QUITAR SELECCIÓN'
                            : 'AÑADIR A MI EXPERIENCIA'}
                        </button>

                        <button
                          className="button primary"
                          onClick={() => setBooking(s)}
                        >
                          RESERVAR <ArrowUpRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
          </div>
        </section>
      ))}

      <section className="aureo-section" id="aureo">
        <div className="aureo-frame">
          <div className="dragon">✧</div>
          <p className="eyebrow">LA EXPERIENCIA INSIGNIA</p>
          <h2>
            UROBOROS<br />
            <em>AU'REO</em>
          </h2>
          <div className="aureo-price">{money(50)}</div>
          <p className="aureo-desc">
            {services.find(s => s.category === 'INSIGNIA')?.description ||
              fallback[7].description}
          </p>

          <div className="aureo-includes">
            {(services.find(s => s.category === 'INSIGNIA')?.includes ||
              fallback[7].includes).map(x => (
              <span key={x}>{x}</span>
            ))}
          </div>

          <button
            className="button primary"
            onClick={() => {
              const s = services.find(x => x.category === 'INSIGNIA');
              if (s) {
                setExpanded(s.id);
                setBooking(s);
              }
            }}
          >
            DESCUBRIR EXPERIENCIA <ArrowUpRight size={15} />
          </button>
        </div>
      </section>

      <section className="selection section-wrap" id="experiencia">
        <div className="section-heading">
          <span className="eyebrow">TU SELECCIÓN PERSONAL</span>
          <h2>
            TU <em>EXPERIENCIA</em>
          </h2>
        </div>

        {selected.length === 0 ? (
          <p className="muted">
            Aún no has seleccionado servicios. Explora el catálogo para crear tu experiencia.
          </p>
        ) : (
          <>
            <div className="selection-list">
              {selected.map(s => (
                <div className="selection-row" key={s.id}>
                  <span>{s.name}</span>
                  <b>{money(s.price)}</b>
                  <button
                    onClick={() => toggle(s)}
                    aria-label={`Quitar ${s.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="selection-total">
              <span>TOTAL</span>
              <strong>{money(total)}</strong>
            </div>

            <div className="card-actions">
              <button
                className="button outline"
                onClick={() => setSelected([])}
              >
                LIMPIAR SELECCIÓN
              </button>

              <a
                className="button primary"
                href={
                  import.meta.env.VITE_WHATSAPP_NUMBER
                    ? wa(message)
                    : '#'
                }
                onClick={e => {
                  if (!import.meta.env.VITE_WHATSAPP_NUMBER) {
                    e.preventDefault();
                    alert('Configura VITE_WHATSAPP_NUMBER en .env');
                  }
                }}
                target="_blank"
                rel="noreferrer"
              >
                CONSULTAR POR WHATSAPP
              </a>
            </div>
          </>
        )}
      </section>

      <section className="values">
        <div><Scissors /><b>ESTILO</b></div>
        <div><ShieldCheck /><b>PRECISIÓN</b></div>
        <div><Check /><b>CONFIANZA</b></div>
        <div><Sparkles /><b>CALIDAD</b></div>
      </section>

      <footer>
        <div className="wordmark">
          UROBOROS <span>BARBERÍA</span>
        </div>
        <p>ESTILO QUE MARCA TU PRESENCIA</p>
        <small>© {new Date().getFullYear()} UROBOROS BARBERÍA</small>
      </footer>

      {booking && (
        <BookingModal
          service={booking}
          onClose={() => setBooking(null)}
        />
      )}
    </main>
  );
}

function BookingModal({
  service,
  onClose
}: {
  service: Service;
  onClose: () => void;
}) {
  const [date, setDate] = useState(
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10)
  );

  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<any>(null);

  const load = async () => {
    if (!configured) {
      setError('Conecta Supabase y ejecuta las migraciones para consultar disponibilidad.');
      return;
    }

    try {
      setError('');
      setSlots(await getSlots(service.id, date));
      setSlot('');
    } catch (e: any) {
      setError(e.message || 'No fue posible consultar horarios.');
    }
  };

  useEffect(() => {
    load();
  }, [date, service.id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!slot || !name.trim() || phone.replace(/\D/g, '').length < 7) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      const result = await createBooking({
        serviceId: service.id,
        startsAt: slot,
        name,
        phone
      });

      setSuccess(result);
    } catch (e: any) {
      setError(
        e.message?.includes('SLOT_UNAVAILABLE')
          ? 'Ese horario acaba de ocuparse. Elige otro.'
          : e.message || 'No fue posible confirmar la reserva.'
      );

      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="booking-modal">
        <button className="modal-close" onClick={onClose}>
          <X />
        </button>

        {success ? (
          <>
            <p className="eyebrow">RESERVA REGISTRADA</p>
            <Check className="success-icon" />
            <h2>
              RESERVA <em>CONFIRMADA</em>
            </h2>
            <p>{success.service_name} · {money(success.price)}</p>
            <p>
              {new Date(success.starts_at).toLocaleString('es-CO', {
                dateStyle: 'full',
                timeStyle: 'short',
                timeZone: 'America/Bogota'
              })}
            </p>
            <p>Número: <b>{success.booking_number}</b></p>
<p className="muted" style={{marginTop:'12px', textAlign:'center'}}>
  Guarda tu número de reserva. Lo necesitarás para consultar los detalles de tu cita más adelante.
</p>

            <span className="status">CONFIRMADA</span>

            <a
              className="button primary"
              target="_blank"
              rel="noreferrer"
              href={wa(
                `Mi reserva UROBOROS está confirmada.\n` +
                `Número: ${success.booking_number}\n` +
                `Servicio: ${success.service_name}\n` +
                `Precio: ${money(success.price)}\n` +
                `Fecha: ${new Date(success.starts_at).toLocaleString('es-CO', {
                  timeZone: 'America/Bogota'
                })}`
              )}
            >
              COMPARTIR POR WHATSAPP
            </a>
          </>
        ) : (
          <>
            <p className="eyebrow">AGENDA UROBOROS</p>
            <h2>
              RESERVA TU <em>SESIÓN</em>
            </h2>
            <p>
              {service.name} · <b className="red">{money(service.price)}</b>
            </p>

            <form onSubmit={submit}>
              <label>
                FECHA
                <input
                  type="date"
                  min={new Date().toLocaleDateString('en-CA', {
                    timeZone: 'America/Bogota'
                  })}
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  required
                />
              </label>

              <label>HORARIOS DISPONIBLES</label>

              <div className="slot-grid">
                {slots.map(s => (
                  <button
                    type="button"
                    className={slot === s.starts_at ? 'slot active' : 'slot'}
                    key={s.starts_at}
                    onClick={() => setSlot(s.starts_at)}
                  >
                    {new Date(s.starts_at).toLocaleTimeString('es-CO', {
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'America/Bogota'
                    })}
                  </button>
                ))}

                {slots.length === 0 && (
                  <p className="muted">
                    No hay horarios disponibles para esta fecha.
                  </p>
                )}
              </div>

              <label>
                NOMBRE
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  maxLength={90}
                  placeholder="Tu nombre"
                />
              </label>

              <label>
                TELÉFONO
                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  required
                  maxLength={20}
                  placeholder="Tu número de contacto"
                />
              </label>

              {error && <p className="error">{error}</p>}

              <button
                className="button primary full"
                disabled={busy || !slot}
              >
                {busy ? 'PROCESANDO...' : 'CONFIRMAR RESERVA'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Catalog />} />
      <Route path="/mis-reservas" element={<MisReservas />} />
      <Route path="/admin/*" element={<Admin />} />
      <Route path="*" element={<Catalog />} />
    </Routes>
  );
}
