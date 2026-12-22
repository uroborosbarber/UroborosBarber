
import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Evita duplicar /rest/v1 en las rutas de Supabase.
const url = (rawUrl || '')
  .replace(/\/rest\/v1\/?$/, '')
  .replace(/\/+$/, '');

export const configured = Boolean(
  url &&
  key &&
  url.startsWith('https://') &&
  !url.includes('TU-PROYECTO')
);

if (!configured) {
  console.error('Configuración de Supabase incompleta.');
}

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  key || 'placeholder-anon-key'
);
