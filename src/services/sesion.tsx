import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { salir, usuarioDe, type Usuario } from './api';
import { supabase } from './supabase';

interface Sesion {
  usuario: Usuario | null;
  /** false hasta que Supabase dice si hay sesión guardada (al abrir la web). */
  listo: boolean;
  /** Si el usuario es administrador. null mientras se comprueba. */
  esAdmin: boolean | null;
  cerrar: () => Promise<void>;
}

const SesionContext = createContext<Sesion | null>(null);

/**
 * Supabase es quien gestiona la sesión (tokens, renovación, varias pestañas).
 * Aquí solo escuchamos sus cambios para que la interfaz sepa quién está dentro
 * y si es administrador.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  // Sin Supabase configurado no hay nada que esperar.
  const [listo, setListo] = useState(!supabase);
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!supabase) return;
    // Se dispara al cargar (con la sesión guardada, si la hay, o la que trae el
    // enlace de un correo) y en cada inicio o cierre de sesión, también desde
    // otras pestañas.
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(usuarioDe(sesion?.user));
      setListo(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // El rol se consulta a la base de datos (función es_admin) cada vez que
  // cambia quién está dentro. Esto solo decide qué botones se ven: lo que un
  // administrador puede hacer lo comprueban las políticas RLS en el servidor.
  const id = usuario?.id;
  useEffect(() => {
    setEsAdmin(id ? null : false);
    if (!id || !supabase) return;
    let vigente = true;
    supabase.rpc('es_admin').then(({ data, error }) => {
      if (vigente) setEsAdmin(!error && data === true);
    });
    return () => {
      vigente = false;
    };
  }, [id]);

  const valor: Sesion = { usuario, listo, esAdmin, cerrar: salir };

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion(): Sesion {
  const ctx = useContext(SesionContext);
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return ctx;
}
