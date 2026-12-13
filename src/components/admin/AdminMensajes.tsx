import { useEffect, useState } from 'react';
import { borrarMensaje, listarMensajes, marcarLeido, type Mensaje } from '../../services/admin';
import { ConfirmarBorrado, fecha, mensajeDe, type Borrado } from './comun';
import { DatoOculto, ocultarCorreo, useDatosVisibles } from './DatosPrivados';

/** Pestaña «Mensajes»: lo que la gente envía desde el formulario de contacto. */
export function AdminMensajes() {
  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soloSinLeer, setSoloSinLeer] = useState(false);
  const [borrado, setBorrado] = useState<Borrado | null>(null);
  const [version, setVersion] = useState(0);
  const datosVisibles = useDatosVisibles();

  useEffect(() => {
    let vigente = true;
    listarMensajes().then(
      (m) => vigente && setMensajes(m),
      (e: unknown) => vigente && setError(mensajeDe(e)),
    );
    return () => {
      vigente = false;
    };
  }, [version]);

  async function alternarLeido(m: Mensaje) {
    setError(null);
    try {
      await marcarLeido(m.id, !m.leido);
      // Se cambia en la lista sin volver a pedirla entera.
      setMensajes((lista) => lista?.map((x) => (x.id === m.id ? { ...x, leido: !m.leido } : x)) ?? null);
    } catch (e) {
      setError(mensajeDe(e));
    }
  }

  if (!mensajes) {
    return error ? <p className="aviso aviso-error" role="alert">{error}</p> : <p role="status">Cargando mensajes…</p>;
  }

  const sinLeer = mensajes.filter((m) => !m.leido).length;
  const visibles = soloSinLeer ? mensajes.filter((m) => !m.leido) : mensajes;

  return (
    <div className="admin-panel">
      <div className="admin-panel-cabecera">
        <h2>
          Mensajes de contacto{' '}
          <span className="admin-cuenta">{sinLeer} sin leer de {mensajes.length}</span>
        </h2>
        <label className="admin-filtro">
          <input
            type="checkbox"
            checked={soloSinLeer}
            onChange={(e) => setSoloSinLeer(e.target.checked)}
          />
          Solo los no leídos
        </label>
      </div>
      {error && <p className="aviso aviso-error" role="alert">{error}</p>}

      {visibles.length === 0 ? (
        <p className="vacio">{mensajes.length === 0 ? 'Todavía no ha escrito nadie.' : 'No hay mensajes sin leer.'}</p>
      ) : (
        <ul className="admin-mensajes">
          {visibles.map((m) => (
            <li key={m.id} className={m.leido ? 'leido' : undefined}>
              <article className="admin-tarjeta">
                <header className="admin-mensaje-cabecera">
                  <DatoOculto valor={m.email} tipo="correo" className="admin-mensaje-email" />
                  {!m.leido && <span className="etiqueta">Nuevo</span>}
                  {m.usuario_id && <span className="etiqueta etiqueta-suave">Con cuenta</span>}
                  <time dateTime={m.created_at}>{fecha(m.created_at)}</time>
                </header>
                <p className="admin-mensaje-texto">{m.mensaje}</p>
                <div className="admin-lista-acciones">
                  <a
                    className="boton boton-pequeno"
                    href={`mailto:${m.email}?subject=${encodeURIComponent('Tu mensaje a Turismo y Cultura del Noroeste')}`}
                    onClick={() => !m.leido && alternarLeido(m)}
                  >
                    Responder por correo
                  </a>
                  <button type="button" className="enlace" onClick={() => alternarLeido(m)}>
                    {m.leido ? 'Marcar como no leído' : 'Marcar como leído'}
                  </button>
                  <button
                    type="button"
                    className="enlace enlace-peligro"
                    onClick={() =>
                      setBorrado({
                        que: `el mensaje de ${datosVisibles ? m.email : ocultarCorreo(m.email)}`,
                        accion: () => borrarMensaje(m.id),
                      })
                    }
                  >
                    Borrar
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <ConfirmarBorrado
        key={borrado?.que}
        borrado={borrado}
        onCerrar={() => setBorrado(null)}
        onHecho={() => {
          setBorrado(null);
          setVersion((v) => v + 1);
        }}
      />
    </div>
  );
}
