/*
 * Operaciones del panel de administración (pages/Admin.tsx). La web solo
 * enseña el panel a los administradores, pero quien de verdad decide si cada
 * operación se permite es la base de datos, con las políticas RLS de
 * supabase/migrations/20261213000000_administracion_y_limites.sql.
 */
import type { PostgrestError } from '@supabase/supabase-js';
import type { CategoriaLugar } from '../types';
import { normalizarTelefono } from './api';
import { prepararImagen } from './imagenes';
import { BUCKET_FOTOS, cliente, urlFoto } from './supabase';

/** Traduce los errores de la base de datos a mensajes que se entiendan. */
function errorDeBD(error: PostgrestError, accion: string): Error {
  if (error.code === '23503') {
    return new Error(
      `No se puede ${accion}: hay otros datos que dependen de él (secciones, curiosidades...). Bórralos antes desde Supabase.`,
    );
  }
  if (error.code === '23514') {
    return new Error(`No se puede ${accion}: algún dato no tiene el formato correcto.`);
  }
  if (error.code === '42501') {
    return new Error(`No tienes permiso para ${accion}. ¿Sigues siendo administrador?`);
  }
  // Los errores que lanzan nuestras funciones (admin_borrar_cuenta) ya vienen en castellano.
  if (error.code === 'P0002' || error.code === '22023') return new Error(error.message);
  return new Error(`No se ha podido ${accion}. Inténtalo otra vez.`);
}

/**
 * Con RLS, un update o delete que la política no permite no da error: solo
 * no toca ninguna fila. Por eso se pide la fila de vuelta y se comprueba.
 */
function comprobarFilas(data: unknown[] | null, accion: string) {
  if (!data || data.length === 0) {
    throw new Error(`No se ha podido ${accion}: no existe o no tienes permiso.`);
  }
}

// ---------------------------------------------------------------------------
// Contenido turístico
// ---------------------------------------------------------------------------

export interface TextosMunicipio {
  sena: string;
  descripcion: string;
  historia: string[];
  gastronomia: string[];
}

export interface LugarAdmin {
  id: number;
  nombre: string;
  categoria: CategoriaLugar | null;
  descripcion: string;
  latitud: number | null;
  longitud: number | null;
  fotos: FotoAdmin[];
  /** false si se cargó de fuera y nadie lo ha aprobado todavía. */
  revisado: boolean;
}

export interface FotoAdmin {
  id: number;
  /** Ruta dentro del bucket de fotos. */
  ruta: string;
  url: string;
  pie: string;
  orden: number;
}

export interface FiestaAdmin {
  id: number;
  orden: number;
  nombre: string;
  cuando: string;
  descripcion: string;
  revisado: boolean;
}

export interface LeyendaAdmin {
  id: number;
  orden: number;
  titulo: string;
  texto: string;
  revisado: boolean;
}

export interface MunicipioAdmin {
  textos: TextosMunicipio;
  textosRevisados: boolean;
  lugares: LugarAdmin[];
  fiestas: FiestaAdmin[];
  leyendas: LeyendaAdmin[];
}

/** Todo lo editable de un municipio, con los ids que la web pública no necesita. */
export async function cargarMunicipio(municipioId: number): Promise<MunicipioAdmin> {
  const { data, error } = await cliente()
    .from('municipios')
    .select(`
      sena, descripcion, historia, gastronomia, textos_revisados,
      monumentos (
        id, nombre, categoria, descripcion, descripcion_corta, latitud, longitud, revisado,
        monumento_fotos ( id, ruta, pie, orden )
      ),
      fiestas ( id, orden, nombre, cuando, descripcion, revisado ),
      leyendas ( id, orden, titulo, texto, revisado )
    `)
    .eq('id', municipioId)
    .single();
  if (error) throw errorDeBD(error, 'cargar el municipio');

  const fila = data as unknown as {
    sena: string | null;
    descripcion: string | null;
    historia: string[];
    gastronomia: string[];
    textos_revisados: boolean;
    monumentos: (Omit<LugarAdmin, 'nombre' | 'descripcion' | 'fotos'> & {
      nombre: string | null;
      descripcion: string | null;
      descripcion_corta: string | null;
      monumento_fotos: { id: number; ruta: string; pie: string | null; orden: number }[];
    })[];
    fiestas: FiestaAdmin[];
    leyendas: LeyendaAdmin[];
  };
  const porOrden = (a: { orden: number; id: number }, b: { orden: number; id: number }) =>
    a.orden - b.orden || a.id - b.id;

  return {
    textos: {
      sena: fila.sena ?? '',
      descripcion: fila.descripcion ?? '',
      historia: fila.historia,
      gastronomia: fila.gastronomia,
    },
    textosRevisados: fila.textos_revisados,
    lugares: fila.monumentos
      .map((m) => ({
        id: m.id,
        nombre: m.nombre ?? '',
        categoria: m.categoria,
        descripcion: m.descripcion ?? m.descripcion_corta ?? '',
        latitud: m.latitud,
        longitud: m.longitud,
        revisado: m.revisado,
        fotos: m.monumento_fotos
          .map((f) => ({ ...f, pie: f.pie ?? '', url: urlFoto(f.ruta) }))
          .sort(porOrden),
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    fiestas: [...fila.fiestas].sort(porOrden),
    leyendas: [...fila.leyendas].sort(porOrden),
  };
}

export async function guardarTextos(municipioId: number, textos: TextosMunicipio): Promise<void> {
  const { data, error } = await cliente()
    .from('municipios')
    .update(textos)
    .eq('id', municipioId)
    .select('id');
  if (error) throw errorDeBD(error, 'guardar los textos');
  comprobarFilas(data, 'guardar los textos');
}

type Tabla = 'monumentos' | 'fiestas' | 'leyendas';

/** Crea la fila si no tiene id, o la actualiza si lo tiene. */
async function guardarFila(
  tabla: Tabla,
  municipioId: number,
  id: number | null,
  campos: Record<string, unknown>,
): Promise<number> {
  const consulta = id === null
    ? cliente().from(tabla).insert({ ...campos, municipio_id: municipioId })
    : cliente().from(tabla).update(campos).eq('id', id);
  const { data, error } = await consulta.select('id');
  if (error) throw errorDeBD(error, 'guardarlo');
  comprobarFilas(data, 'guardarlo');
  return (data as { id: number }[])[0]!.id;
}

async function borrarFila(tabla: Tabla, id: number): Promise<void> {
  const { data, error } = await cliente().from(tabla).delete().eq('id', id).select('id');
  if (error) throw errorDeBD(error, 'borrarlo');
  comprobarFilas(data, 'borrarlo');
}

/** Guarda el lugar y devuelve su id (el nuevo, si se acaba de crear). */
export const guardarLugar = (
  municipioId: number,
  l: Omit<LugarAdmin, 'id' | 'fotos' | 'revisado'> & { id: number | null },
) =>
  guardarFila('monumentos', municipioId, l.id, {
    nombre: l.nombre,
    categoria: l.categoria,
    descripcion: l.descripcion,
    latitud: l.latitud,
    longitud: l.longitud,
  });

/** Borra el lugar (sus fotos se borran con él) y después los archivos de esas fotos. */
export async function borrarLugar(id: number): Promise<void> {
  const { data: fotos } = await cliente().from('monumento_fotos').select('ruta').eq('monumento_id', id);
  await borrarFila('monumentos', id);
  await borrarArchivos((fotos ?? []).map((f: { ruta: string }) => f.ruta));
}

// ---------------------------------------------------------------------------
// Fotos de los lugares
// ---------------------------------------------------------------------------

/** Carpeta del bucket donde el panel sube las fotos de cada lugar. */
const CARPETA_PANEL = 'lugares/';

/**
 * Borra archivos del bucket. Solo los que subió el panel (carpeta lugares/):
 * las fotos que se subieron a mano desde Supabase se dejan donde están, por
 * si se usan en otro sitio; el panel solo quita su fila.
 * Si falla, la foto ya no sale en la web: el archivo queda huérfano, nada más.
 */
async function borrarArchivos(rutas: string[]): Promise<void> {
  const propias = rutas.filter((r) => r.startsWith(CARPETA_PANEL));
  if (propias.length > 0) await cliente().storage.from(BUCKET_FOTOS).remove(propias);
}

/** Cómo queda la lista de fotos de un lugar al guardar el formulario. */
export type FotoEditada =
  | { tipo: 'existente'; id: number; pie: string }
  | { tipo: 'nueva'; archivo: File; pie: string };

/**
 * Deja las fotos del lugar como en la lista: sube las nuevas, guarda el orden
 * y los pies de las que siguen, y borra las que se han quitado.
 */
export async function guardarFotos(
  monumentoId: number,
  fotos: FotoEditada[],
  borradas: Pick<FotoAdmin, 'id' | 'ruta'>[],
  /** Avisa de cada foto nueva ya guardada, para no volver a subirla si algo falla después. */
  onSubida?: (indice: number, foto: Pick<FotoAdmin, 'id' | 'ruta'>) => void,
): Promise<void> {
  const db = cliente();
  const almacen = db.storage.from(BUCKET_FOTOS);
  const pie = (t: string) => t.trim() || null;

  // 1. Nuevas: se reducen en el navegador, se suben y se apuntan en la tabla.
  // Archivo ya subido cuya fila aún no se ha guardado: si algo falla, se quita.
  let pendiente: string | null = null;
  try {
    for (const [orden, foto] of fotos.entries()) {
      if (foto.tipo !== 'nueva') continue;
      const imagen = await prepararImagen(foto.archivo);
      const ruta = `${CARPETA_PANEL}${monumentoId}/${crypto.randomUUID()}.${imagen.extension}`;
      const { error: errorSubida } = await almacen.upload(ruta, imagen.blob, {
        contentType: imagen.blob.type,
        cacheControl: '31536000', // el nombre es único: el archivo nunca cambia
      });
      if (errorSubida) {
        throw new Error(`No se ha podido subir «${foto.archivo.name}». ¿Sigues siendo administrador?`);
      }
      pendiente = ruta;
      const { data, error } = await db
        .from('monumento_fotos')
        .insert({ monumento_id: monumentoId, ruta, pie: pie(foto.pie), orden })
        .select('id')
        .single();
      if (error) throw errorDeBD(error, 'guardar la foto');
      pendiente = null;
      onSubida?.(orden, { id: (data as { id: number }).id, ruta });
    }
  } catch (e) {
    // Las fotos anteriores ya están bien guardadas y se quedan.
    if (pendiente) await borrarArchivos([pendiente]);
    throw e;
  }

  // 2. Las que siguen: orden y pie de foto.
  for (const [orden, foto] of fotos.entries()) {
    if (foto.tipo !== 'existente') continue;
    const { data, error } = await db
      .from('monumento_fotos')
      .update({ orden, pie: pie(foto.pie) })
      .eq('id', foto.id)
      .select('id');
    if (error) throw errorDeBD(error, 'guardar la foto');
    comprobarFilas(data, 'guardar la foto');
  }

  // 3. Las quitadas.
  if (borradas.length > 0) {
    const { error } = await db
      .from('monumento_fotos')
      .delete()
      .in('id', borradas.map((f) => f.id));
    if (error) throw errorDeBD(error, 'borrar las fotos');
    await borrarArchivos(borradas.map((f) => f.ruta));
  }
}

export const guardarFiesta = (municipioId: number, f: Omit<FiestaAdmin, 'id' | 'revisado'> & { id: number | null }) =>
  guardarFila('fiestas', municipioId, f.id, {
    orden: f.orden,
    nombre: f.nombre,
    cuando: f.cuando,
    descripcion: f.descripcion,
  });
export const borrarFiesta = (id: number) => borrarFila('fiestas', id);

export const guardarLeyenda = (municipioId: number, l: Omit<LeyendaAdmin, 'id' | 'revisado'> & { id: number | null }) =>
  guardarFila('leyendas', municipioId, l.id, { orden: l.orden, titulo: l.titulo, texto: l.texto });
export const borrarLeyenda = (id: number) => borrarFila('leyendas', id);

// ---------------------------------------------------------------------------
// Revisión: lo que se cargó de fuentes externas espera a que alguien lo apruebe
// (migración 20261214010000_contenido_revisado.sql).
// ---------------------------------------------------------------------------

export type TipoRevisable = 'lugar' | 'fiesta' | 'leyenda';
const TABLA_DE: Record<TipoRevisable, Tabla> = { lugar: 'monumentos', fiesta: 'fiestas', leyenda: 'leyendas' };

/** Marca un lugar, fiesta o leyenda como revisado. */
export async function aprobar(tipo: TipoRevisable, id: number): Promise<void> {
  const { data, error } = await cliente()
    .from(TABLA_DE[tipo])
    .update({ revisado: true })
    .eq('id', id)
    .select('id');
  if (error) throw errorDeBD(error, 'aprobarlo');
  comprobarFilas(data, 'aprobarlo');
}

/** Marca como revisados los textos (seña, introducción, historia y gastronomía) del municipio. */
export async function aprobarTextos(municipioId: number): Promise<void> {
  const { data, error } = await cliente()
    .from('municipios')
    .update({ textos_revisados: true })
    .eq('id', municipioId)
    .select('id');
  if (error) throw errorDeBD(error, 'aprobar los textos');
  comprobarFilas(data, 'aprobar los textos');
}

/** Cuántas cosas quedan sin revisar en cada municipio (id → número). */
export async function contarSinRevisar(): Promise<Map<number, number>> {
  const consultas = await Promise.all([
    cliente().from('monumentos').select('municipio_id').eq('revisado', false),
    cliente().from('fiestas').select('municipio_id').eq('revisado', false),
    cliente().from('leyendas').select('municipio_id').eq('revisado', false),
    cliente().from('municipios').select('municipio_id:id').eq('textos_revisados', false),
  ]);
  const cuenta = new Map<number, number>();
  for (const { data, error } of consultas) {
    if (error) throw errorDeBD(error, 'contar lo pendiente de revisar');
    for (const { municipio_id } of data as { municipio_id: number }[]) {
      cuenta.set(municipio_id, (cuenta.get(municipio_id) ?? 0) + 1);
    }
  }
  return cuenta;
}

// ---------------------------------------------------------------------------
// Mensajes de contacto
// ---------------------------------------------------------------------------

export interface Mensaje {
  id: number;
  created_at: string;
  email: string;
  mensaje: string;
  leido: boolean;
  /** Si quien escribió tenía la sesión iniciada. */
  usuario_id: string | null;
}

export async function listarMensajes(): Promise<Mensaje[]> {
  const { data, error } = await cliente()
    .from('mensajes')
    .select('id, created_at, email, mensaje, leido, usuario_id')
    .order('created_at', { ascending: false });
  if (error) throw errorDeBD(error, 'cargar los mensajes');
  return data;
}

export async function marcarLeido(id: number, leido: boolean): Promise<void> {
  const { data, error } = await cliente().from('mensajes').update({ leido }).eq('id', id).select('id');
  if (error) throw errorDeBD(error, 'marcar el mensaje');
  comprobarFilas(data, 'marcar el mensaje');
}

export async function borrarMensaje(id: number): Promise<void> {
  const { data, error } = await cliente().from('mensajes').delete().eq('id', id).select('id');
  if (error) throw errorDeBD(error, 'borrar el mensaje');
  comprobarFilas(data, 'borrar el mensaje');
}

// ---------------------------------------------------------------------------
// Usuarios
// ---------------------------------------------------------------------------

export interface Perfil {
  id: string;
  created_at: string;
  email: string;
  nombre: string;
  apellidos: string;
  telefono: string;
  municipio_id: number | null;
  acepta_comunicaciones: boolean;
}

export type CambiosPerfil = Pick<
  Perfil,
  'nombre' | 'apellidos' | 'telefono' | 'municipio_id' | 'acepta_comunicaciones'
>;

export async function listarPerfiles(): Promise<Perfil[]> {
  const { data, error } = await cliente()
    .from('perfiles')
    .select('id, created_at, email, nombre, apellidos, telefono, municipio_id, acepta_comunicaciones')
    .order('created_at', { ascending: false });
  if (error) throw errorDeBD(error, 'cargar los usuarios');
  return data;
}

export async function guardarPerfil(id: string, cambios: CambiosPerfil): Promise<void> {
  const { data, error } = await cliente()
    .from('perfiles')
    .update({
      ...cambios,
      nombre: cambios.nombre.trim(),
      apellidos: cambios.apellidos.trim(),
      telefono: normalizarTelefono(cambios.telefono),
    })
    .eq('id', id)
    .select('id');
  if (error) throw errorDeBD(error, 'guardar el usuario');
  comprobarFilas(data, 'guardar el usuario');
}

/**
 * Borra la cuenta del correo indicado y su perfil. Con borrarRastro, también
 * sus mensajes de contacto y su suscripción. No se puede deshacer.
 */
export async function borrarCuenta(correo: string, borrarRastro: boolean): Promise<void> {
  const { error } = await cliente().rpc('admin_borrar_cuenta', {
    correo: correo.trim(),
    borrar_rastro: borrarRastro,
  });
  if (error) throw errorDeBD(error, 'borrar la cuenta');
}
