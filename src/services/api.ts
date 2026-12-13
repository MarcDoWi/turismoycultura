/*
 * Capa de servicios: login, registro, contacto y suscripción, sobre Supabase.
 * Los componentes solo usan estas funciones, así que si algún día cambias de
 * servicio basta con reescribir este archivo.
 */
import type { AuthError, User } from '@supabase/supabase-js';
import { cliente } from './supabase';

export interface Usuario {
  nombre: string;
  email: string;
}

const normalizar = (email: string) => email.trim().toLowerCase();

/** Convierte el usuario de Supabase en el que usa la interfaz. */
export function usuarioDe(user: User | null | undefined): Usuario | null {
  if (!user) return null;
  const email = user.email ?? '';
  const nombre = user.user_metadata?.nombre;
  return {
    nombre: typeof nombre === 'string' && nombre ? nombre : (email.split('@')[0] ?? email),
    email,
  };
}

/** Traduce los errores de autenticación a mensajes que el usuario entienda. */
function errorDeAuth(error: AuthError): Error {
  const m = error.message.toLowerCase();
  if (m.includes('invalid login credentials')) {
    return new Error('El correo o la contraseña no coinciden.');
  }
  if (m.includes('email not confirmed')) {
    return new Error('Confirma tu correo antes de entrar: te hemos enviado un enlace.');
  }
  if (m.includes('already registered')) {
    return new Error('Ya hay una cuenta con ese correo. Entra con tu contraseña.');
  }
  if (error.status === 429 || m.includes('rate limit')) {
    return new Error('Demasiados intentos. Espera unos minutos y vuelve a probar.');
  }
  if (m.includes('password')) {
    return new Error('La contraseña no es válida. Usa al menos 8 caracteres.');
  }
  if (m.includes('database error saving new user')) {
    // El trigger crear_perfil rechazó los datos (ver supabase/migrations).
    return new Error('Algún dato del registro no es válido. Revisa el formulario.');
  }
  return new Error('No se ha podido completar. Inténtalo otra vez.');
}

/**
 * Pasa un teléfono escrito a mano al formato internacional que guarda la base
 * de datos (+34600111222). Acepta espacios, guiones, puntos y paréntesis, el
 * prefijo 00 y los números españoles de 9 cifras sin prefijo.
 */
export function normalizarTelefono(telefono: string): string {
  let t = telefono.replace(/[\s\-.()]/g, '');
  if (t.startsWith('00')) t = `+${t.slice(2)}`;
  if (/^[6789]\d{8}$/.test(t)) t = `+34${t}`;
  if (!/^\+[1-9]\d{7,14}$/.test(t)) {
    throw new Error('El teléfono no es válido. Escribe 9 cifras o el prefijo del país (+34…).');
  }
  return t;
}

export interface DatosRegistro {
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string;
  /** Municipio de procedencia (id de la tabla municipios), o null si no es de la comarca. */
  municipioId: number | null;
  contrasena: string;
  aceptaPrivacidad: boolean;
  aceptaComunicaciones: boolean;
}

export type ResultadoRegistro =
  /** Cuenta creada y sesión iniciada. */
  | { estado: 'sesion' }
  /** Cuenta creada; falta pulsar el enlace que Supabase envía por correo. */
  | { estado: 'confirmar-correo' };

/**
 * Crea la cuenta. La contraseña la guarda Supabase Auth (hash bcrypt); el
 * resto de datos viaja en options.data y el trigger crear_perfil los copia a
 * la tabla perfiles. Si no son válidos, la cuenta no se crea.
 */
export async function registrar(datos: DatosRegistro): Promise<ResultadoRegistro> {
  if (!datos.aceptaPrivacidad) {
    throw new Error('Para crear la cuenta tienes que aceptar la política de privacidad.');
  }
  const { data, error } = await cliente().auth.signUp({
    email: normalizar(datos.email),
    password: datos.contrasena,
    options: {
      // El enlace de confirmación del correo vuelve a esta misma web.
      emailRedirectTo: window.location.origin,
      data: {
        nombre: datos.nombre.trim(),
        apellidos: datos.apellidos.trim(),
        telefono: normalizarTelefono(datos.telefono),
        municipio_id: datos.municipioId,
        acepta_privacidad: true,
        acepta_comunicaciones: datos.aceptaComunicaciones,
      },
    },
  });
  if (error) throw errorDeAuth(error);
  // Con la confirmación por correo activada, si el correo ya existía Supabase no da error
  // (para no revelar qué cuentas hay) y devuelve un usuario sin identidades.
  if (data.user && data.user.identities?.length === 0) {
    throw new Error('Ya hay una cuenta con ese correo. Entra con tu contraseña.');
  }
  return { estado: data.session ? 'sesion' : 'confirmar-correo' };
}

export async function entrar(email: string, contrasena: string): Promise<void> {
  const { error } = await cliente().auth.signInWithPassword({
    email: normalizar(email),
    password: contrasena,
  });
  if (error) throw errorDeAuth(error);
}

export async function salir(): Promise<void> {
  const { error } = await cliente().auth.signOut();
  if (error) throw errorDeAuth(error);
}

/** Código de Postgres para "valor duplicado en una clave única". */
const DUPLICADO = '23505';

export async function suscribir(email: string): Promise<'nueva' | 'existente'> {
  const { error } = await cliente().from('suscripciones').insert({ email: normalizar(email) });
  if (error?.code === DUPLICADO) return 'existente';
  if (error) throw new Error('No se ha podido guardar la suscripción. Inténtalo otra vez.');
  return 'nueva';
}

export async function enviarMensaje(email: string, mensaje: string): Promise<void> {
  const { error } = await cliente()
    .from('mensajes')
    .insert({ email: normalizar(email), mensaje: mensaje.trim() });
  if (error) throw new Error('No se ha podido enviar el mensaje. Inténtalo otra vez.');
}
