import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { salir, usuarioDe, type Usuario } from './api';
import { supabase } from './supabase';

interface Sesion {
  usuario: Usuario | null;
  cerrar: () => Promise<void>;
}

const SesionContext = createContext<Sesion | null>(null);

/**
 * Supabase es quien gestiona la sesión (tokens, renovación, varias pestañas).
 * Aquí solo escuchamos sus cambios para que la interfaz sepa quién está dentro.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  useEffect(() => {
    if (!supabase) return;
    // Se dispara al cargar (con la sesión guardada, si la hay) y en cada
    // inicio o cierre de sesión, también desde otras pestañas.
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setUsuario(usuarioDe(sesion?.user));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const valor: Sesion = { usuario, cerrar: salir };

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion(): Sesion {
  const ctx = useContext(SesionContext);
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return ctx;
}
