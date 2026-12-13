import { useEffect, useState, type FormEvent } from 'react';
import {
  borrarCuenta,
  guardarPerfil,
  listarPerfiles,
  type Perfil,
} from '../../services/admin';
import { useMunicipios } from '../../services/contenido';
import { useSesion } from '../../services/sesion';
import { Dialogo } from '../Dialogo';
import {
  BotonesFormulario,
  ConfirmarBorrado,
  ErrorEnvio,
  fecha,
  mensajeDe,
  useEnvio,
  type Borrado,
} from './comun';
import { DatoOculto } from './DatosPrivados';

const normalizar = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Pestaña «Usuarios»: ver y corregir perfiles, y borrar cuentas por correo. */
export function AdminUsuarios() {
  const { usuario } = useSesion();
  const municipios = useMunicipios();
  const [perfiles, setPerfiles] = useState<Perfil[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [editando, setEditando] = useState<Perfil | null>(null);
  const [borrado, setBorrado] = useState<Borrado | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true;
    listarPerfiles().then(
      (p) => vigente && setPerfiles(p),
      (e: unknown) => vigente && setError(mensajeDe(e)),
    );
    return () => {
      vigente = false;
    };
  }, [version]);

  const nombreMunicipio = (id: number | null) =>
    municipios.find((m) => m.bdId === id)?.nombre ?? 'Fuera de la comarca';

  function pedirBorrado(correo: string, borrarRastro: boolean, nombre?: string) {
    setAviso(null);
    setBorrado({
      que: `la cuenta de ${nombre || correo}`,
      detalle: borrarRastro
        ? 'Se borran la cuenta, su perfil, sus mensajes de contacto y su suscripción a las novedades.'
        : 'Se borran la cuenta y su perfil. Sus mensajes de contacto y su suscripción se conservan.',
      accion: () => borrarCuenta(correo, borrarRastro),
    });
  }

  function hecho(texto: string) {
    setEditando(null);
    setBorrado(null);
    setVersion((v) => v + 1);
    setAviso(texto);
  }

  const termino = normalizar(busqueda.trim());
  const visibles = perfiles?.filter((p) =>
    normalizar(`${p.nombre} ${p.apellidos} ${p.email} ${p.telefono}`).includes(termino),
  );

  return (
    <div className="admin-panel">
      {aviso && <p className="aviso aviso-ok" role="status">{aviso}</p>}

      <FormBorrarCuenta onPedir={pedirBorrado} />

      <section className="admin-tarjeta" aria-labelledby="titulo-usuarios">
        <div className="admin-tarjeta-cabecera">
          <h3 id="titulo-usuarios">
            Usuarios registrados{' '}
            {perfiles && <span className="admin-cuenta">{perfiles.length}</span>}
          </h3>
          <label className="admin-buscar">
            <span className="sr-only">Buscar usuario</span>
            <input
              type="search"
              placeholder="Buscar por nombre, correo o teléfono"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
        </div>

        {error && <p className="aviso aviso-error" role="alert">{error}</p>}
        {!visibles ? (
          !error && <p role="status">Cargando usuarios…</p>
        ) : visibles.length === 0 ? (
          <p className="vacio">{perfiles?.length ? 'Nadie coincide con la búsqueda.' : 'Todavía no se ha registrado nadie.'}</p>
        ) : (
          <div className="admin-tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Teléfono</th>
                  <th scope="col">De</th>
                  <th scope="col">Novedades</th>
                  <th scope="col">Alta</th>
                  <th scope="col"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">
                      {p.nombre} {p.apellidos}
                      {p.id === usuario?.id && <span className="etiqueta etiqueta-suave">Tú</span>}
                    </th>
                    <td><DatoOculto valor={p.email} tipo="correo" /></td>
                    <td><DatoOculto valor={p.telefono} tipo="telefono" /></td>
                    <td>{nombreMunicipio(p.municipio_id)}</td>
                    <td>{p.acepta_comunicaciones ? 'Sí' : 'No'}</td>
                    <td>{fecha(p.created_at)}</td>
                    <td className="admin-lista-acciones">
                      <button type="button" className="enlace" onClick={() => setEditando(p)}>
                        Editar
                      </button>
                      {p.id !== usuario?.id && (
                        <button
                          type="button"
                          className="enlace enlace-peligro"
                          onClick={() => pedirBorrado(p.email, true, `${p.nombre} ${p.apellidos}`.trim())}
                        >
                          Borrar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialogo abierto={editando !== null} titulo="Editar usuario" onCerrar={() => setEditando(null)}>
        {editando && (
          <FormPerfil
            key={editando.id}
            perfil={editando}
            onCancelar={() => setEditando(null)}
            onHecho={() => hecho(`Datos de ${editando.nombre} ${editando.apellidos} guardados.`)}
          />
        )}
      </Dialogo>
      <ConfirmarBorrado
        key={borrado?.que}
        borrado={borrado}
        onCerrar={() => setBorrado(null)}
        onHecho={() => hecho('Cuenta borrada.')}
      />
    </div>
  );
}

function FormBorrarCuenta({ onPedir }: { onPedir: (correo: string, borrarRastro: boolean) => void }) {
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    onPedir(String(datos.get('correo') ?? '').trim(), datos.get('rastro') === 'si');
  }

  return (
    <form className="form admin-tarjeta admin-borrar-cuenta" onSubmit={enviar}>
      <h3>Borrar una cuenta</h3>
      <p className="ayuda">
        Para atender una petición de baja. Escribe el correo con el que se registró: se pedirá
        confirmación antes de borrar.
      </p>
      <div className="admin-borrar-fila">
        <label>
          <span className="sr-only">Correo de la cuenta</span>
          <input name="correo" type="email" placeholder="correo@ejemplo.es" required />
        </label>
        <button type="submit" className="boton boton-peligro">Borrar cuenta…</button>
      </div>
      <label className="casilla">
        <input type="checkbox" name="rastro" value="si" defaultChecked />
        <span>Borrar también sus mensajes de contacto y su suscripción a las novedades.</span>
      </label>
    </form>
  );
}

function FormPerfil({
  perfil,
  onCancelar,
  onHecho,
}: {
  perfil: Perfil;
  onCancelar: () => void;
  onHecho: () => void;
}) {
  const municipios = useMunicipios();
  const { estado, ejecutar, enviando } = useEnvio();

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const municipio = String(datos.get('municipio') ?? '');
    const ok = await ejecutar(() =>
      guardarPerfil(perfil.id, {
        nombre: String(datos.get('nombre') ?? ''),
        apellidos: String(datos.get('apellidos') ?? ''),
        telefono: String(datos.get('telefono') ?? ''),
        municipio_id: municipio ? Number(municipio) : null,
        acepta_comunicaciones: datos.get('comunicaciones') === 'si',
      }),
    );
    if (ok) onHecho();
  }

  return (
    <form className="form" onSubmit={enviar}>
      <p className="form-intro">
        Cuenta de <strong><DatoOculto valor={perfil.email} tipo="correo" /></strong>. El correo no se puede cambiar desde aquí.
      </p>
      <div className="form-fila">
        <label>
          Nombre
          <input name="nombre" defaultValue={perfil.nombre} maxLength={100} required />
        </label>
        <label>
          Apellidos
          <input name="apellidos" defaultValue={perfil.apellidos} maxLength={150} required />
        </label>
      </div>
      <label>
        Teléfono
        <input name="telefono" type="tel" defaultValue={perfil.telefono} required />
      </label>
      <label>
        De dónde es
        <select name="municipio" defaultValue={perfil.municipio_id ?? ''}>
          <option value="">De fuera de la comarca / no lo dice</option>
          {municipios.map((m) => (
            <option key={m.bdId} value={m.bdId}>{m.nombre}</option>
          ))}
        </select>
      </label>
      <label className="casilla">
        <input
          type="checkbox"
          name="comunicaciones"
          value="si"
          defaultChecked={perfil.acepta_comunicaciones}
        />
        <span>Acepta recibir novedades por correo.</span>
      </label>
      <ErrorEnvio estado={estado} />
      <BotonesFormulario texto="Guardar cambios" enviando={enviando} onCancelar={onCancelar} />
    </form>
  );
}
