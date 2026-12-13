import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { FotoAdmin } from '../../services/admin';
import { TIPOS_ADMITIDOS } from '../../services/imagenes';

/** Una foto en el formulario: ya guardada, o elegida y pendiente de subir. */
export type FotoForm = { clave: string; url: string; pie: string } & (
  | { tipo: 'existente'; id: number; ruta: string }
  | { tipo: 'nueva'; archivo: File }
);

export const fotosIniciales = (fotos: FotoAdmin[]): FotoForm[] =>
  fotos.map((f) => ({ tipo: 'existente', clave: `bd-${f.id}`, id: f.id, ruta: f.ruta, url: f.url, pie: f.pie }));

/** Las vistas previas de las fotos elegidas son URLs blob: hay que liberarlas. */
const liberar = (f: FotoForm) => {
  if (f.url.startsWith('blob:')) URL.revokeObjectURL(f.url);
};

interface Props {
  fotos: FotoForm[];
  setFotos: Dispatch<SetStateAction<FotoForm[]>>;
  /** Se llama al quitar una foto que ya estaba guardada. */
  onQuitarGuardada: (foto: { id: number; ruta: string }) => void;
}

/**
 * Lista de fotos de un lugar: añadir, ordenar, pie de foto y quitar. Los
 * cambios no se aplican hasta guardar el formulario.
 */
export function EditorFotos({ fotos, setFotos, onQuitarGuardada }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Al cerrar el formulario se liberan las vistas previas que queden.
  const actuales = useRef(fotos);
  actuales.current = fotos;
  useEffect(() => () => actuales.current.forEach(liberar), []);

  function anadir(lista: FileList | null) {
    if (!lista) return;
    const validas = [...lista].filter((a) => (TIPOS_ADMITIDOS as readonly string[]).includes(a.type));
    const descartadas = lista.length - validas.length;
    setAviso(
      descartadas > 0
        ? `${descartadas === 1 ? 'Un archivo no es' : `${descartadas} archivos no son`} una foto JPG, PNG o WebP y no se ha añadido.`
        : null,
    );
    setFotos((f) => [
      ...f,
      ...validas.map((archivo): FotoForm => ({
        tipo: 'nueva',
        clave: crypto.randomUUID(),
        archivo,
        url: URL.createObjectURL(archivo),
        pie: '',
      })),
    ]);
    if (entrada.current) entrada.current.value = '';
  }

  function mover(i: number, paso: -1 | 1) {
    setFotos((f) => {
      const j = i + paso;
      if (j < 0 || j >= f.length) return f;
      const copia = [...f];
      [copia[i], copia[j]] = [copia[j]!, copia[i]!];
      return copia;
    });
  }

  function quitar(foto: FotoForm) {
    liberar(foto);
    if (foto.tipo === 'existente') onQuitarGuardada({ id: foto.id, ruta: foto.ruta });
    setFotos((f) => f.filter((x) => x.clave !== foto.clave));
  }

  const cambiarPie = (clave: string, pie: string) =>
    setFotos((f) => f.map((x) => (x.clave === clave ? { ...x, pie } : x)));

  return (
    <fieldset className="admin-fotos">
      <legend className="admin-etiqueta">
        Fotos <span className="admin-cuenta">{fotos.length}</span>
      </legend>
      <p className="ayuda">
        La primera es la principal. Se reducen a 1920 px y se les quitan los datos de la cámara
        (posición GPS incluida) antes de subirlas.
      </p>

      {fotos.length > 0 && (
        <ol className="admin-fotos-lista">
          {fotos.map((foto, i) => (
            <li key={foto.clave}>
              <div className="admin-foto-imagen">
                <img src={foto.url} alt="" />
                {i === 0 && <span className="admin-foto-etiqueta">Principal</span>}
                {foto.tipo === 'nueva' && <span className="admin-foto-etiqueta admin-foto-nueva">Sin guardar</span>}
              </div>
              <label>
                <span className="sr-only">Pie de la foto {i + 1}</span>
                <input
                  value={foto.pie}
                  maxLength={300}
                  placeholder="Pie de foto (opcional)"
                  onChange={(e) => cambiarPie(foto.clave, e.target.value)}
                />
              </label>
              <div className="admin-foto-acciones">
                <button type="button" className="enlace" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Mover la foto ${i + 1} antes`}>
                  ← Antes
                </button>
                <button type="button" className="enlace" onClick={() => mover(i, 1)} disabled={i === fotos.length - 1} aria-label={`Mover la foto ${i + 1} después`}>
                  Después →
                </button>
                <button type="button" className="enlace enlace-peligro" onClick={() => quitar(foto)} aria-label={`Quitar la foto ${i + 1}`}>
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {aviso && <p className="aviso aviso-error" role="alert">{aviso}</p>}

      <div>
        <input
          ref={entrada}
          id="admin-fotos-archivo"
          className="sr-only"
          type="file"
          accept={TIPOS_ADMITIDOS.join(',')}
          multiple
          onChange={(e) => anadir(e.target.files)}
        />
        <label htmlFor="admin-fotos-archivo" className="boton boton-secundario boton-pequeno admin-fotos-anadir">
          + Añadir fotos
        </label>
      </div>
    </fieldset>
  );
}
