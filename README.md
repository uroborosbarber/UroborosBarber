# UROBOROS BARBERÍA

Catálogo premium y sistema de reservas para un único barbero.

## 1. Requisitos
- Node.js 20+
- Proyecto Supabase gratuito
- Repositorio GitHub

## 2. Configurar Supabase
1. Crea un proyecto en https://supabase.com.
2. Abre SQL Editor y ejecuta `supabase/migrations/001_initial.sql`.
3. En Authentication > Users, crea manualmente el usuario administrador. No habilites el registro público.
4. En Database > Replication, habilita Realtime para `public.bookings`.
5. Copia Project URL y anon/public key desde Project Settings > API.

## 3. Configurar localmente
```bash
cp .env.example .env
npm install
npm run dev
```
Completa `.env` con URL, anon key y WhatsApp internacional sin `+`, espacios ni guiones. No uses la service_role key en el navegador.

## 4. Publicar en GitHub Pages
1. Sube el proyecto a un repositorio llamado `uroboros-barberia` con rama `main`.
2. En Settings > Pages, selecciona GitHub Actions como Source.
3. En Settings > Secrets and variables > Actions, crea:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_WHATSAPP_NUMBER`
4. Haz push a `main`. GitHub Actions compilará y publicará el sitio.

Si el repositorio tiene otro nombre, cambia `base` en `vite.config.ts` al nombre correcto (`/nombre-repo/`).

## 5. Configuración de agenda
El SQL crea horario de lunes a sábado 09:00–19:00 y domingo cerrado, como valores iniciales editables. Los servicios tienen duraciones iniciales de referencia; cámbialas en el panel o en Supabase. El motor usa America/Bogota y slots cada 30 minutos. Agrega descansos en `breaks`, bloqueos en `blocked_periods` y excepciones en `special_hours`.

## 6. Seguridad y límites
- El cliente no puede consultar filas de `bookings` directamente; la creación es una función RPC que devuelve únicamente la confirmación de su propia reserva.
- La restricción GiST impide solapamientos de reservas confirmadas.
- La clave `service_role` nunca se publica.
- El primer administrador se crea manualmente en Supabase Auth.
- La aplicación es frontend estático; toda operación de negocio vive en PostgreSQL.

**Importante:** la tabla de horas y bloqueos permite lectura pública para que el navegador calcule disponibilidad; no contiene datos de clientes. La consulta pública de slots devuelve solo horas libres.
- El control de abuso avanzado (CAPTCHA/rate limiting por IP) requiere un proveedor o Edge Function con protección adicional antes de producción.
- La pantalla de éxito se muestra cuando Supabase devuelve la confirmación de la transacción. No hay pago ni confirmación de cita por WhatsApp.
- Esta entrega no incluye envío automático de mensajes de WhatsApp/correo.

## 7. Pruebas manuales recomendadas
- Crear una cita y verificar fila en `bookings`.
- Intentar reservar la misma franja en dos ventanas; solo una debe confirmar.
- Crear un descanso o bloqueo y consultar disponibilidad.
- Cancelar una reserva desde admin y comprobar que el slot reaparece.
- Abrir `/admin` en sesión cerrada y comprobar que solicita autenticación.
- Verificar que un cliente anónimo no puede hacer `select` de `bookings`.

## Nota de alcance
El panel inicial incluye inicio, agenda/listado, reservas, servicios y clientes. La configuración avanzada de horarios desde interfaz, calendario mensual y estadísticas avanzadas aún requieren desarrollo adicional; los datos y tablas base para horario, descansos y bloqueos están creados en SQL. Se usa HashRouter para que las rutas funcionen al recargar en GitHub Pages (acceso administrativo: `/#/admin`). No se afirma que esas pantallas estén implementadas en esta versión.
