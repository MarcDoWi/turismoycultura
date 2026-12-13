/*
 * Datos personales en el panel: el correo y el teléfono de la gente salen
 * tapados (ma•••@gmail.com, ••• ••• 123) para que no se vean por encima del
 * hombro ni en una captura de pantalla. Se pueden destapar uno a uno con «Ver»
 * o todos a la vez con el interruptor de la cabecera del panel, que vuelve a
 * taparlos al salir del panel.
 *
 * Es solo una capa visual: los datos llegan igualmente al navegador de quien
 * administra, que es quien tiene permiso para verlos.
 */
import { createContext, useContext, useState } from 'react';

const DatosVisibles = createContext(false);

export const DatosVisiblesProveedor = DatosVisibles.Provider;

/** true si el interruptor «Mostrar datos personales» está encendido. */
export const useDatosVisibles = () => useContext(DatosVisibles);

export function ocultarCorreo(correo: string): string {
  const arroba = correo.lastIndexOf('@');
  if (arroba < 1) return '•••••';
  return `${correo.slice(0, Math.min(2, arroba - 1) || 1)}•••${correo.slice(arroba)}`;
}

export function ocultarTelefono(telefono: string): string {
  const cifras = telefono.replace(/\D/g, '');
  return cifras.length < 4 ? '•••' : `••• ••• ${cifras.slice(-3)}`;
}

/** Interruptor de la cabecera del panel para destapar todos los datos a la vez. */
export function InterruptorDatos({
  visibles,
  onCambiar,
}: {
  visibles: boolean;
  onCambiar: (visibles: boolean) => void;
}) {
  return (
    <label className="admin-interruptor-datos">
      <input type="checkbox" checked={visibles} onChange={(e) => onCambiar(e.target.checked)} />
      Mostrar datos personales
    </label>
  );
}

/** Un correo o un teléfono tapado, con un botón para destaparlo. */
export function DatoOculto({
  valor,
  tipo,
  className,
}: {
  valor: string;
  tipo: 'correo' | 'telefono';
  className?: string;
}) {
  const todos = useDatosVisibles();
  const [propio, setPropio] = useState(false);
  const visible = todos || propio;
  if (!valor) return null;

  const tapado = tipo === 'correo' ? ocultarCorreo(valor) : ocultarTelefono(valor);
  const enlace = tipo === 'correo' ? `mailto:${valor}` : `tel:${valor.replace(/[^\d+]/g, '')}`;
  const que = tipo === 'correo' ? 'el correo' : 'el teléfono';

  return (
    <span className={`dato-oculto${className ? ` ${className}` : ''}`}>
      {visible ? (
        <a href={enlace}>{valor}</a>
      ) : (
        <span className="dato-oculto-tapado" aria-label={`${que} está oculto`}>{tapado}</span>
      )}
      {!todos && (
        <button
          type="button"
          className="enlace dato-oculto-boton"
          aria-pressed={propio}
          onClick={() => setPropio((v) => !v)}
        >
          {propio ? 'Ocultar' : 'Ver'}
          <span className="sr-only"> {que}</span>
        </button>
      )}
    </span>
  );
}
