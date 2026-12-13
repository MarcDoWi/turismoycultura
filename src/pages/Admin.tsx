import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AdminContenido } from '../components/admin/AdminContenido';
import { AdminMensajes } from '../components/admin/AdminMensajes';
import { AdminUsuarios } from '../components/admin/AdminUsuarios';
import { DatosVisiblesProveedor, InterruptorDatos } from '../components/admin/DatosPrivados';
import { useSesion } from '../services/sesion';

const PESTANAS = [
  { id: 'contenido', nombre: 'Contenido', Panel: AdminContenido },
  { id: 'mensajes', nombre: 'Mensajes', Panel: AdminMensajes },
  { id: 'usuarios', nombre: 'Usuarios', Panel: AdminUsuarios },
] as const;

/**
 * Panel de administración (/admin). Se carga aparte del resto de la web (ver
 * main.tsx), así que los visitantes no descargan su código.
 */
export function Admin() {
  const { usuario, listo, esAdmin } = useSesion();
  // La pestaña va en la dirección (?seccion=mensajes) para que recargar no la cambie.
  const [parametros, setParametros] = useSearchParams();
  // Correos y teléfonos van tapados; esto los destapa todos (ver DatosPrivados.tsx).
  const [datosVisibles, setDatosVisibles] = useState(false);
  const actual = PESTANAS.find((p) => p.id === parametros.get('seccion')) ?? PESTANAS[0];

  useEffect(() => {
    document.title = 'Administración | Noroeste de Murcia';
  }, []);

  if (!listo || (usuario && esAdmin === null)) {
    return <p className="contenedor estado-carga" role="status">Cargando…</p>;
  }
  if (!usuario || !esAdmin) {
    return (
      <section className="no-encontrado">
        <h1>Solo para administradores</h1>
        <p>
          {usuario
            ? 'Tu cuenta no tiene permiso para entrar en el panel de administración.'
            : 'Entra con una cuenta de administrador para usar el panel.'}
        </p>
        <Link to="/" className="boton">Ir al inicio</Link>
      </section>
    );
  }

  const { Panel } = actual;

  return (
    <div className="admin">
      <header className="admin-cabecera">
        <div className="contenedor">
          <h1>Administración</h1>
          <p>Lo que cambies aquí se publica en la web al momento.</p>
          <InterruptorDatos visibles={datosVisibles} onCambiar={setDatosVisibles} />
          <div className="admin-pestanas" role="tablist" aria-label="Secciones del panel">
            {PESTANAS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                id={`pestana-${p.id}`}
                aria-selected={p.id === actual.id}
                aria-controls="panel-admin"
                onClick={() => setParametros({ seccion: p.id }, { replace: true })}
              >
                {p.nombre}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div
        className="contenedor admin-cuerpo"
        id="panel-admin"
        role="tabpanel"
        aria-labelledby={`pestana-${actual.id}`}
      >
        <DatosVisiblesProveedor value={datosVisibles}>
          <Panel />
        </DatosVisiblesProveedor>
      </div>
    </div>
  );
}
