/* Piezas que comparten las pestañas del panel de administración. */
import { useState } from 'react';
import { Dialogo } from '../Dialogo';

export const mensajeDe = (e: unknown) =>
  e instanceof Error ? e.message : 'No se ha podido completar. Inténtalo otra vez.';

export type EstadoEnvio = { tipo: 'inactivo' | 'enviando' } | { tipo: 'error'; texto: string };

/**
 * Lanza una operación y guarda su estado (enviando o error) para enseñarlo en
 * el formulario. Devuelve true si ha ido bien.
 */
export function useEnvio() {
  const [estado, setEstado] = useState<EstadoEnvio>({ tipo: 'inactivo' });
  async function ejecutar(operacion: () => Promise<unknown>): Promise<boolean> {
    setEstado({ tipo: 'enviando' });
    try {
      await operacion();
      setEstado({ tipo: 'inactivo' });
      return true;
    } catch (e) {
      setEstado({ tipo: 'error', texto: mensajeDe(e) });
      return false;
    }
  }
  return { estado, ejecutar, enviando: estado.tipo === 'enviando' };
}

export function ErrorEnvio({ estado }: { estado: EstadoEnvio }) {
  return estado.tipo === 'error' ? (
    <p className="aviso aviso-error" role="alert">{estado.texto}</p>
  ) : null;
}

/** Botones de pie de un formulario del panel: Cancelar y la acción principal. */
export function BotonesFormulario({
  texto,
  enviando,
  onCancelar,
}: {
  texto: string;
  enviando: boolean;
  onCancelar: () => void;
}) {
  return (
    <div className="admin-botones">
      <button type="button" className="boton boton-secundario" onClick={onCancelar}>
        Cancelar
      </button>
      <button type="submit" className="boton" disabled={enviando}>
        {enviando ? 'Guardando…' : texto}
      </button>
    </div>
  );
}

export interface Borrado {
  /** Qué se va a borrar, en una frase: «la fiesta "Fiestas de la Cruz"». */
  que: string;
  /** Aviso extra bajo la pregunta. */
  detalle?: string;
  accion: () => Promise<void>;
}

/** Ventana que pide confirmación antes de borrar algo. */
export function ConfirmarBorrado({
  borrado,
  onCerrar,
  onHecho,
}: {
  borrado: Borrado | null;
  onCerrar: () => void;
  onHecho: () => void;
}) {
  const { estado, ejecutar, enviando } = useEnvio();
  return (
    <Dialogo abierto={borrado !== null} titulo="Confirmar borrado" onCerrar={onCerrar}>
      {borrado && (
        <div className="form">
          <p className="form-intro">
            ¿Seguro que quieres borrar {borrado.que}? <strong>No se puede deshacer.</strong>
          </p>
          {borrado.detalle && <p className="ayuda">{borrado.detalle}</p>}
          <ErrorEnvio estado={estado} />
          <div className="admin-botones">
            <button type="button" className="boton boton-secundario" onClick={onCerrar}>
              Cancelar
            </button>
            <button
              type="button"
              className="boton boton-peligro"
              disabled={enviando}
              onClick={async () => {
                if (await ejecutar(borrado.accion)) onHecho();
              }}
            >
              {enviando ? 'Borrando…' : 'Sí, borrar'}
            </button>
          </div>
        </div>
      )}
    </Dialogo>
  );
}

const formatoFecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
export const fecha = (iso: string) => formatoFecha.format(new Date(iso));
