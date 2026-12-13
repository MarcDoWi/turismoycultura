import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  /** Ventana más ancha, para formularios con mapa (panel de administración). */
  amplio?: boolean;
}

/** Ventana modal basada en <dialog>: gestiona foco, Escape y fondo de forma nativa. */
export function Dialogo({ abierto, titulo, onCerrar, children, amplio = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className={amplio ? 'dialogo dialogo-amplio' : 'dialogo'}
      aria-label={titulo}
      onClose={onCerrar}
      onClick={(e) => {
        // Click en el fondo (fuera del contenido) cierra.
        if (e.target === ref.current) onCerrar();
      }}
    >
      <div className="dialogo-contenido">
        <div className="dialogo-cabecera">
          <h2>{titulo}</h2>
          <button type="button" className="boton-cerrar" onClick={onCerrar} aria-label="Cerrar">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
