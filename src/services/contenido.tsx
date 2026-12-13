/*
 * Contenido turístico (municipios, lugares, leyendas y fiestas) leído de
 * Supabase. Son pocos datos, así que se cargan todos de una vez al abrir la
 * web y se comparten con un contexto: navegar entre municipios no vuelve a
 * pedir nada al servidor.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CategoriaLugar, Lugar, Municipio } from '../types';
import { supabase, urlFoto } from './supabase';

export type EstadoContenido =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; municipios: Municipio[] };

// Filas tal como llegan de la base de datos (ver supabase/migrations).
interface FilaMonumento {
  id: number;
  nombre: string | null;
  categoria: string | null;
  descripcion: string | null;
  descripcion_corta: string | null;
  latitud: number | null;
  longitud: number | null;
  monumento_fotos: FilaFoto[];
}
interface FilaFoto { id: number; ruta: string; pie: string | null; orden: number }
interface FilaLeyenda { orden: number; titulo: string; texto: string }
interface FilaFiesta { orden: number; nombre: string; cuando: string; descripcion: string }
interface FilaMunicipio {
  id: number;
  slug: string | null;
  nombre: string | null;
  sena: string | null;
  descripcion: string | null;
  latitud_centro: number | null;
  longitud_centro: number | null;
  zoom: number;
  historia: string[];
  gastronomia: string[];
  monumentos: FilaMonumento[];
  leyendas: FilaLeyenda[];
  fiestas: FilaFiesta[];
}

const CONSULTA = `
  id, slug, nombre, sena, descripcion, latitud_centro, longitud_centro, zoom, historia, gastronomia,
  monumentos (
    id, nombre, categoria, descripcion, descripcion_corta, latitud, longitud,
    monumento_fotos ( id, ruta, pie, orden )
  ),
  leyendas ( orden, titulo, texto ),
  fiestas ( orden, nombre, cuando, descripcion )
`;

const CATEGORIAS: readonly CategoriaLugar[] = [
  'patrimonio', 'religioso', 'naturaleza', 'museo', 'arqueologia', 'gastronomia',
];
const esCategoria = (c: string | null): c is CategoriaLugar =>
  c !== null && (CATEGORIAS as readonly string[]).includes(c);

const porOrden = <T extends { orden: number }>(a: T, b: T) => a.orden - b.orden;

/**
 * Los monumentos sin coordenadas o sin nombre no se pueden poner en el mapa:
 * se omiten en lugar de romper la página.
 */
function aLugar(m: FilaMonumento): Lugar | null {
  if (!m.nombre || m.latitud == null || m.longitud == null) return null;
  return {
    id: String(m.id),
    nombre: m.nombre,
    categoria: esCategoria(m.categoria) ? m.categoria : 'patrimonio',
    coordenadas: [m.latitud, m.longitud],
    descripcion: m.descripcion ?? m.descripcion_corta ?? '',
    fotos: [...m.monumento_fotos]
      .sort((a, b) => a.orden - b.orden || a.id - b.id)
      .map((f) => ({ url: urlFoto(f.ruta), pie: f.pie ?? '' })),
  };
}

/** Un municipio sin slug, nombre o centro no tiene página posible: se omite. */
function aMunicipio(f: FilaMunicipio): Municipio | null {
  if (!f.slug || !f.nombre || f.latitud_centro == null || f.longitud_centro == null) return null;
  return {
    bdId: f.id,
    id: f.slug,
    nombre: f.nombre,
    sena: f.sena ?? '',
    intro: f.descripcion ?? '',
    centro: [f.latitud_centro, f.longitud_centro],
    zoom: f.zoom,
    historia: f.historia,
    gastronomia: f.gastronomia,
    leyendas: [...f.leyendas].sort(porOrden).map(({ titulo, texto }) => ({ titulo, texto })),
    fiestas: [...f.fiestas]
      .sort(porOrden)
      .map(({ nombre, cuando, descripcion }) => ({ nombre, cuando, descripcion })),
    lugares: [...f.monumentos]
      .sort((a, b) => a.id - b.id)
      .map(aLugar)
      .filter((l): l is Lugar => l !== null),
  };
}

async function cargarMunicipios(): Promise<Municipio[]> {
  if (!supabase) throw new Error('La base de datos todavía no está configurada.');
  const { data, error } = await supabase.from('municipios').select(CONSULTA).order('nombre');
  if (error) throw new Error('No se han podido cargar los municipios. Recarga la página.');
  return (data as unknown as FilaMunicipio[])
    .map(aMunicipio)
    .filter((m): m is Municipio => m !== null);
}

const ContenidoContext = createContext<EstadoContenido>({ estado: 'cargando' });

/** Vuelve a pedir el contenido, p. ej. después de editarlo en el panel de administración. */
const RecargarContext = createContext<() => void>(() => {});
export const useRecargarContenido = () => useContext(RecargarContext);

export function ContenidoProvider({ children }: { children: ReactNode }) {
  const [contenido, setContenido] = useState<EstadoContenido>({ estado: 'cargando' });
  // Cada recarga sube este número, y eso vuelve a lanzar el efecto de abajo.
  // Mientras llega lo nuevo se sigue viendo lo anterior.
  const [version, setVersion] = useState(0);
  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let vigente = true; // evita actualizar el estado si el componente ya se desmontó
    cargarMunicipios().then(
      (municipios) => vigente && setContenido({ estado: 'listo', municipios }),
      (e: unknown) =>
        vigente &&
        setContenido({
          estado: 'error',
          mensaje: e instanceof Error ? e.message : 'No se ha podido cargar el contenido.',
        }),
    );
    return () => {
      vigente = false;
    };
  }, [version]);

  return (
    <RecargarContext.Provider value={recargar}>
      <ContenidoContext.Provider value={contenido}>{children}</ContenidoContext.Provider>
    </RecargarContext.Provider>
  );
}

export const useContenido = () => useContext(ContenidoContext);

/** Los municipios cargados, o una lista vacía mientras cargan o si hay un error. */
export function useMunicipios(): Municipio[] {
  const c = useContenido();
  return c.estado === 'listo' ? c.municipios : [];
}
