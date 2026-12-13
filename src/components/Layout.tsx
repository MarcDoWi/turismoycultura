import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { fotoDeRuta } from '../data/fotos';
import { useMunicipios } from '../services/contenido';
import { useSesion } from '../services/sesion';
import { Dialogo } from './Dialogo';
import { FormAcceso, FormContacto, FormSuscripcion } from './Formularios';

type DialogoAbierto = 'acceso' | 'contacto' | null;

const AbrirContactoContext = createContext<() => void>(() => {});
/** Permite abrir el formulario de contacto desde cualquier página. */
export const useAbrirContacto = () => useContext(AbrirContactoContext);

/** Año de primera publicación de la web. El aviso muestra el rango hasta el año actual. */
const ANIO_INICIO = 2026;
const anioActual = new Date().getFullYear();
const aniosCopyright = anioActual > ANIO_INICIO ? `${ANIO_INICIO}–${anioActual}` : `${ANIO_INICIO}`;

export function Layout() {
  const [dialogo, setDialogo] = useState<DialogoAbierto>(null);
  const { usuario, esAdmin, cerrar } = useSesion();
  const { pathname } = useLocation();
  const secciones = [
    { ruta: '/', nombre: 'Inicio' },
    ...useMunicipios().map((m) => ({ ruta: `/${m.id}`, nombre: m.nombre })),
  ];
  const cerrarDialogo = () => setDialogo(null);

  // Altura de la cabecera fija en --alto-cabecera, para que lo que se pega
  // arriba al bajar (la ficha de un lugar) quede justo debajo de ella. Cambia
  // con el ancho de la pantalla, así que se vuelve a medir.
  const cabecera = useRef<HTMLElement>(null);
  useEffect(() => {
    const elemento = cabecera.current;
    if (!elemento) return;
    const medir = () =>
      document.documentElement.style.setProperty('--alto-cabecera', `${elemento.offsetHeight}px`);
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  // Foto de la página actual, para citar su autoría en el pie (las licencias lo exigen).
  const foto = fotoDeRuta(pathname);

  return (
    <AbrirContactoContext.Provider value={() => setDialogo('contacto')}>
      <a href="#contenido" className="saltar">Saltar al contenido</a>
      <header className="cabecera" ref={cabecera}>
        <div className="cabecera-fila">
          <Link to="/" className="marca">
            Noroeste <span>de Murcia</span>
          </Link>
          <nav className="nav" aria-label="Cuenta y contacto">
            <a href="#suscripcion">Novedades</a>
            <button type="button" onClick={() => setDialogo('contacto')}>Contacto</button>
            {esAdmin && (
              <Link to="/admin" className="nav-admin" aria-current={pathname === '/admin' ? 'page' : undefined}>
                Administrar
              </Link>
            )}
            {usuario ? (
              <span className="nav-usuario">
                Hola, {usuario.nombre}
                <button type="button" onClick={cerrar}>Salir</button>
              </span>
            ) : (
              <button type="button" className="nav-entrar" onClick={() => setDialogo('acceso')}>
                Entrar
              </button>
            )}
          </nav>
        </div>
        {/* Menú siempre visible; oculta la página en la que ya estás. */}
        <nav className="menu" aria-label="Municipios">
          <ul>
            {secciones
              .filter((s) => s.ruta !== pathname)
              .map((s) => (
                <li key={s.ruta}>
                  <Link to={s.ruta}>{s.nombre}</Link>
                </li>
              ))}
          </ul>
        </nav>
      </header>

      <main id="contenido">
        <Outlet />
      </main>

      <footer className="pie">
        <section id="suscripcion" className="pie-suscripcion" aria-labelledby="titulo-suscripcion">
          <h2 id="titulo-suscripcion">Novedades del Noroeste</h2>
          <p>Un correo cuando añadamos lugares, fiestas o rutas. Nada más.</p>
          <FormSuscripcion />
        </section>
        <div className="pie-legal">
          <p>
            © {aniosCopyright} Turismo y Cultura ·{' '}
            <button type="button" className="enlace" onClick={() => setDialogo('contacto')}>
              Escríbenos
            </button>{' '}
            · <Link to="/privacidad">Política de privacidad</Link>
          </p>
          {foto && (
            <p className="credito">
              Foto: {foto.descripcion}.{' '}
              <a href={foto.fuente} target="_blank" rel="noreferrer">{foto.autor}</a>,{' '}
              <a href={foto.licenciaUrl} target="_blank" rel="noreferrer">{foto.licencia}</a>, vía
              Wikimedia Commons.
            </p>
          )}
        </div>
      </footer>

      <Dialogo abierto={dialogo === 'acceso'} titulo="Tu cuenta" onCerrar={cerrarDialogo}>
        <FormAcceso onHecho={cerrarDialogo} />
      </Dialogo>
      <Dialogo abierto={dialogo === 'contacto'} titulo="Contacto" onCerrar={cerrarDialogo}>
        <FormContacto />
      </Dialogo>
    </AbrirContactoContext.Provider>
  );
}
