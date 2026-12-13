import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { cambiarContrasena } from '../services/api';
import { useSesion } from '../services/sesion';

/**
 * Si el enlace del correo ha caducado o ya se usó, Supabase vuelve aquí con
 * el error en la dirección (#error_description=... o ?error_description=...).
 * Se lee al abrir la página, antes de que Supabase limpie la dirección.
 */
function errorDelEnlace(): string | null {
  const parametros = new URLSearchParams(
    `${window.location.search.slice(1)}&${window.location.hash.slice(1)}`,
  );
  if (!parametros.get('error') && !parametros.get('error_code')) return null;
  return parametros.get('error_code') === 'otp_expired'
    ? 'El enlace ha caducado o ya se ha usado.'
    : 'El enlace no es válido.';
}

/**
 * Página a la que lleva el enlace de «¿Has olvidado tu contraseña?». Supabase
 * abre con el enlace una sesión temporal, y con ella se puede poner una
 * contraseña nueva.
 */
export function Restablecer() {
  const { usuario, listo } = useSesion();
  const [errorEnlace] = useState(errorDelEnlace);
  const [estado, setEstado] = useState<
    { tipo: 'inactivo' | 'enviando' | 'hecho' } | { tipo: 'error'; texto: string }
  >({ tipo: 'inactivo' });

  useEffect(() => {
    document.title = 'Nueva contraseña | Noroeste de Murcia';
    window.scrollTo(0, 0);
  }, []);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const contrasena = String(datos.get('contrasena') ?? '');
    if (contrasena !== String(datos.get('contrasena2') ?? '')) {
      setEstado({ tipo: 'error', texto: 'Las dos contraseñas no coinciden.' });
      return;
    }
    setEstado({ tipo: 'enviando' });
    try {
      await cambiarContrasena(contrasena);
      setEstado({ tipo: 'hecho' });
    } catch (err) {
      setEstado({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se ha podido cambiar la contraseña.',
      });
    }
  }

  let contenido;
  if (!listo) {
    contenido = <p role="status">Comprobando el enlace…</p>;
  } else if (estado.tipo === 'hecho') {
    contenido = (
      <>
        <p className="aviso aviso-ok" role="status">
          Contraseña cambiada. Ya has entrado en tu cuenta con ella.
        </p>
        <Link to="/" className="boton">Ir al inicio</Link>
      </>
    );
  } else if (!usuario) {
    contenido = (
      <>
        <p className="aviso aviso-error" role="alert">
          {errorEnlace ?? 'Este enlace no es válido o ha caducado.'} Pide otro desde «Entrar» &gt;
          «¿Has olvidado tu contraseña?». Cada enlace sirve una sola vez y caduca en una hora.
        </p>
        <Link to="/" className="boton">Ir al inicio</Link>
      </>
    );
  } else {
    contenido = (
      <form className="form" onSubmit={enviar}>
        <p className="form-intro">
          Elige una contraseña nueva para <strong>{usuario.email}</strong>.
        </p>
        <label>
          Contraseña nueva
          <input name="contrasena" type="password" minLength={8} autoComplete="new-password" required />
          <span className="ayuda">Al menos 8 caracteres.</span>
        </label>
        <label>
          Repítela
          <input name="contrasena2" type="password" minLength={8} autoComplete="new-password" required />
        </label>
        {estado.tipo === 'error' && <p className="aviso aviso-error" role="alert">{estado.texto}</p>}
        <button type="submit" className="boton" disabled={estado.tipo === 'enviando'}>
          Guardar contraseña
        </button>
      </form>
    );
  }

  return (
    <section className="restablecer contenedor" aria-labelledby="titulo-restablecer">
      <h1 id="titulo-restablecer">Nueva contraseña</h1>
      {contenido}
    </section>
  );
}
