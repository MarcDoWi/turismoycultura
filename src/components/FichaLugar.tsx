import { useEffect, useRef, useState } from 'react';
import type { FotoLugar, Lugar } from '../types';
import { nombresCategoria } from './MapaMunicipio';

interface Props {
  lugar: Lugar;
  /** false mientras la ficha se está cerrando: sigue pintada pero no se puede usar. */
  abierta: boolean;
  onCerrar: () => void;
}

/** Párrafos separados por una línea en blanco. */
const parrafos = (t: string) => t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/**
 * Ficha de un lugar, a la derecha de la página del municipio (en móvil, un
 * panel que entra desde el lado): fotos, descripción y cómo llegar.
 */
export function FichaLugar({ lugar, abierta, onCerrar }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [visor, setVisor] = useState<number | null>(null);
  const idTitulo = `ficha-${lugar.id}`;

  // Al abrir la ficha de otro lugar, el foco pasa a su título para que los
  // lectores de pantalla lo anuncien. preventScroll: la ficha ya está a la vista.
  useEffect(() => {
    if (abierta) titulo.current?.focus({ preventScroll: true });
  }, [abierta, lugar.id]);

  // Escape cierra la ficha (salvo si está abierto el visor, que se cierra antes).
  useEffect(() => {
    if (!abierta) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onCerrar();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [abierta, onCerrar]);

  const [lat, lng] = lugar.coordenadas;

  return (
    <aside id="ficha-lugar" className="ficha-lugar" aria-labelledby={idTitulo} inert={!abierta}>
      <div className="ficha-cabecera">
        <span className="ficha-categoria">
          <span className={`punto punto-${lugar.categoria}`} aria-hidden="true" />
          {nombresCategoria[lugar.categoria]}
        </span>
        <button type="button" className="boton-cerrar" onClick={onCerrar} aria-label="Cerrar la ficha">
          ×
        </button>
      </div>
      <h2 id={idTitulo} ref={titulo} tabIndex={-1}>{lugar.nombre}</h2>

      {lugar.fotos.length > 0 ? (
        <Galeria key={lugar.id} fotos={lugar.fotos} nombre={lugar.nombre} onAmpliar={setVisor} />
      ) : (
        <p className="ficha-sin-fotos">Todavía no hay fotos de este lugar.</p>
      )}

      <div className="ficha-texto">
        {parrafos(lugar.descripcion).map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>

      <a
        className="boton boton-secundario ficha-como-llegar"
        href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
        target="_blank"
        rel="noreferrer"
      >
        Cómo llegar
      </a>

      {visor !== null && (
        <Visor
          fotos={lugar.fotos}
          nombre={lugar.nombre}
          inicial={visor}
          onCerrar={() => setVisor(null)}
        />
      )}
    </aside>
  );
}

const textoAlt = (foto: FotoLugar, nombre: string, i: number, total: number) =>
  foto.pie || (total > 1 ? `${nombre}, foto ${i + 1} de ${total}` : nombre);

/** Foto grande con flechas y, debajo, las miniaturas de todas. */
function Galeria({
  fotos,
  nombre,
  onAmpliar,
}: {
  fotos: FotoLugar[];
  nombre: string;
  onAmpliar: (i: number) => void;
}) {
  const [actual, setActual] = useState(0);
  const foto = fotos[Math.min(actual, fotos.length - 1)];
  const varias = fotos.length > 1;
  const mover = (paso: number) => setActual((i) => (i + paso + fotos.length) % fotos.length);
  if (!foto) return null;

  return (
    <div className="galeria" aria-roledescription="galería" aria-label={`Fotos de ${nombre}`}>
      <figure className="galeria-principal">
        <button
          type="button"
          className="galeria-ampliar"
          onClick={() => onAmpliar(actual)}
          aria-label={`Ampliar: ${textoAlt(foto, nombre, actual, fotos.length)}`}
        >
          <img src={foto.url} alt={textoAlt(foto, nombre, actual, fotos.length)} decoding="async" />
        </button>
        {varias && (
          <>
            <button type="button" className="galeria-flecha galeria-anterior" onClick={() => mover(-1)} aria-label="Foto anterior">
              ‹
            </button>
            <button type="button" className="galeria-flecha galeria-siguiente" onClick={() => mover(1)} aria-label="Foto siguiente">
              ›
            </button>
            <span className="galeria-contador" aria-live="polite">
              {actual + 1} / {fotos.length}
            </span>
          </>
        )}
        {foto.pie && <figcaption>{foto.pie}</figcaption>}
      </figure>
      {varias && (
        <ul className="galeria-miniaturas">
          {fotos.map((f, i) => (
            <li key={f.url}>
              <button
                type="button"
                aria-current={i === actual ? 'true' : undefined}
                aria-label={`Ver foto ${i + 1}`}
                onClick={() => setActual(i)}
              >
                <img src={f.url} alt="" loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Foto a pantalla completa. Se mueve con las flechas del teclado. */
function Visor({
  fotos,
  nombre,
  inicial,
  onCerrar,
}: {
  fotos: FotoLugar[];
  nombre: string;
  inicial: number;
  onCerrar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState(inicial);
  const foto = fotos[Math.min(actual, fotos.length - 1)];
  const varias = fotos.length > 1;
  const mover = (paso: number) => setActual((i) => (i + paso + fotos.length) % fotos.length);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  if (!foto) return null;

  return (
    <dialog
      ref={ref}
      className="visor"
      aria-label={`Fotos de ${nombre}`}
      onClose={onCerrar}
      onClick={(e) => {
        if (e.target === ref.current) onCerrar();
      }}
      onKeyDown={(e) => {
        if (!varias) return;
        if (e.key === 'ArrowLeft') mover(-1);
        if (e.key === 'ArrowRight') mover(1);
      }}
    >
      <figure>
        <img src={foto.url} alt={textoAlt(foto, nombre, actual, fotos.length)} />
        <figcaption>
          {foto.pie || nombre}
          {varias && <span className="visor-contador"> · {actual + 1} / {fotos.length}</span>}
        </figcaption>
      </figure>
      <button type="button" className="boton-cerrar visor-cerrar" onClick={onCerrar} aria-label="Cerrar">
        ×
      </button>
      {varias && (
        <>
          <button type="button" className="galeria-flecha visor-anterior" onClick={() => mover(-1)} aria-label="Foto anterior">
            ‹
          </button>
          <button type="button" className="galeria-flecha visor-siguiente" onClick={() => mover(1)} aria-label="Foto siguiente">
            ›
          </button>
        </>
      )}
    </dialog>
  );
}
