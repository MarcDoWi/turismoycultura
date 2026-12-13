import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/*
 * Cliente de Supabase. Las claves se leen de las variables VITE_* (archivo
 * .env en local, secrets de GitHub en el despliegue). La clave "anon" es
 * pública por diseño: la seguridad real la dan las políticas RLS de la base
 * de datos (ver supabase/schema.sql). NUNCA pongas aquí la clave service_role.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const claveAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null si faltan las variables: la web arranca igual, pero las cuentas no funcionan. */
export const supabase: SupabaseClient | null =
  url && claveAnon ? createClient(url, claveAnon) : null;

if (!supabase) {
  console.warn(
    'Supabase no está configurado. Copia .env.example a .env y rellena VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.',
  );
}

/** Devuelve el cliente o lanza un error claro si no hay configuración. */
export function cliente(): SupabaseClient {
  if (!supabase) {
    throw new Error('El servicio de cuentas todavía no está configurado.');
  }
  return supabase;
}

/** Bucket de Storage con las fotos de los lugares. */
export const BUCKET_FOTOS = 'monumentos';

/** URL pública de un archivo del bucket de fotos, a partir de su ruta dentro del bucket. */
export function urlFoto(ruta: string): string {
  if (!supabase) return '';
  return supabase.storage.from(BUCKET_FOTOS).getPublicUrl(ruta).data.publicUrl;
}
