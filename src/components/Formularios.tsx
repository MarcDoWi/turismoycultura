import { useState, type FormEvent } from 'react';
import { entrar, enviarMensaje, pedirRecuperacion, registrar, suscribir } from '../services/api';
import { useMunicipios } from '../services/contenido';

type Estado =
  | { tipo: 'inactivo' }
  | { tipo: 'enviando' }
  | { tipo: 'hecho'; texto: string }
  | { tipo: 'error'; texto: string };

function Aviso({ estado }: { estado: Estado }) {
  if (estado.tipo === 'hecho') return <p className="aviso aviso-ok" role="status">{estado.texto}</p>;
  if (estado.tipo === 'error') return <p className="aviso aviso-error" role="alert">{estado.texto}</p>;
  return null;
}

/**
 * Lee un campo de texto del formulario. FormData.get() devuelve null si el
 * campo no existe, y String(null) daría "null" sin avisar: aquí falla claro.
 */
function campo(datos: FormData, nombre: string): string {
  const valor = datos.get(nombre);
  if (typeof valor !== 'string') {
    throw new Error(`Falta el campo "${nombre}" en el formulario.`);
  }
  return valor;
}

const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : 'No se ha podido completar. Inténtalo otra vez.');

export function FormAcceso({ onHecho }: { onHecho: () => void }) {
  const [modo, setModo] = useState<'entrar' | 'registro' | 'recuperar'>('entrar');
  const [estado, setEstado] = useState<Estado>({ tipo: 'inactivo' });
  const municipios = useMunicipios();
  const cambiarModo = (nuevo: typeof modo) => {
    setModo(nuevo);
    setEstado({ tipo: 'inactivo' });
  };

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setEstado({ tipo: 'enviando' });
    try {
      const email = campo(datos, 'email');
      if (modo === 'recuperar') {
        await pedirRecuperacion(email);
        setEstado({
          tipo: 'hecho',
          texto: `Si hay una cuenta con ${email}, te hemos enviado un enlace para elegir una contraseña nueva. Mira también en la carpeta de spam.`,
        });
        return;
      }
      const contrasena = campo(datos, 'contrasena');
      if (modo === 'entrar') {
        await entrar(email, contrasena);
        onHecho(); // la sesión la actualiza SesionProvider al recibir el aviso de Supabase
        return;
      }
      if (contrasena !== campo(datos, 'contrasena2')) {
        throw new Error('Las dos contraseñas no coinciden.');
      }
      const municipio = campo(datos, 'municipio');
      const resultado = await registrar({
        nombre: campo(datos, 'nombre'),
        apellidos: campo(datos, 'apellidos'),
        email,
        telefono: campo(datos, 'telefono'),
        municipioId: municipio ? Number(municipio) : null,
        contrasena,
        // Las casillas sin marcar no aparecen en FormData.
        aceptaPrivacidad: datos.get('privacidad') === 'si',
        aceptaComunicaciones: datos.get('comunicaciones') === 'si',
      });
      if (resultado.estado === 'confirmar-correo') {
        // No se cierra el diálogo: el usuario necesita leer que debe confirmar su correo.
        setEstado({
          tipo: 'hecho',
          texto: `Cuenta creada. Te hemos enviado un enlace a ${email}: púlsalo para activarla y luego entra.`,
        });
        return;
      }
      onHecho();
    } catch (err) {
      setEstado({ tipo: 'error', texto: mensajeDe(err) });
    }
  }

  return (
    <form className="form" onSubmit={enviar}>
      <div className="selector" role="tablist" aria-label="Tipo de acceso">
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'entrar'}
          onClick={() => cambiarModo('entrar')}
        >
          Ya tengo cuenta
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'registro'}
          onClick={() => cambiarModo('registro')}
        >
          Crear cuenta
        </button>
      </div>

      {modo === 'recuperar' && (
        <p className="form-intro">
          Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.
        </p>
      )}

      {modo === 'registro' && (
        <div className="form-fila">
          <label>
            Nombre
            <input name="nombre" autoComplete="given-name" maxLength={100} required />
          </label>
          <label>
            Apellidos
            <input name="apellidos" autoComplete="family-name" maxLength={150} required />
          </label>
        </div>
      )}
      <label>
        Correo electrónico
        <input name="email" type="email" autoComplete="email" required />
      </label>
      {modo === 'registro' && (
        <>
          <label>
            Teléfono
            <input name="telefono" type="tel" autoComplete="tel" inputMode="tel" required />
            <span className="ayuda">9 cifras, o con prefijo si no es español (+33…).</span>
          </label>
          <label>
            ¿De dónde eres?
            <select name="municipio" defaultValue="">
              <option value="">De fuera de la comarca / prefiero no decirlo</option>
              {municipios.map((m) => (
                <option key={m.bdId} value={m.bdId}>{m.nombre}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {modo !== 'recuperar' && (
        <label>
          Contraseña
          <input
            name="contrasena"
            type="password"
            minLength={8}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
            required
          />
          {modo === 'registro' && <span className="ayuda">Al menos 8 caracteres.</span>}
        </label>
      )}
      {modo === 'entrar' && (
        <button type="button" className="enlace form-olvido" onClick={() => cambiarModo('recuperar')}>
          ¿Has olvidado tu contraseña?
        </button>
      )}
      {modo === 'registro' && (
        <>
          <label>
            Repite la contraseña
            <input
              name="contrasena2"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </label>
          <label className="casilla">
            <input type="checkbox" name="privacidad" value="si" required />
            <span>
              He leído y acepto la{' '}
              <a href="/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>.
              Usaremos tus datos solo para gestionar tu cuenta y no los cederemos a terceros.
            </span>
          </label>
          <label className="casilla">
            <input type="checkbox" name="comunicaciones" value="si" />
            <span>Quiero recibir por correo novedades de la comarca (opcional).</span>
          </label>
        </>
      )}

      <Aviso estado={estado} />
      <button type="submit" className="boton" disabled={estado.tipo === 'enviando'}>
        {modo === 'entrar' ? 'Entrar' : modo === 'registro' ? 'Crear cuenta' : 'Enviar enlace'}
      </button>
      {modo === 'recuperar' && (
        <button type="button" className="enlace form-olvido" onClick={() => cambiarModo('entrar')}>
          Volver a entrar con mi contraseña
        </button>
      )}
    </form>
  );
}

export function FormContacto() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'inactivo' });

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);
    setEstado({ tipo: 'enviando' });
    try {
      await enviarMensaje(campo(datos, 'email'), campo(datos, 'mensaje'));
      form.reset();
      setEstado({ tipo: 'hecho', texto: 'Mensaje enviado. Te responderemos por correo.' });
    } catch (err) {
      setEstado({ tipo: 'error', texto: mensajeDe(err) });
    }
  }

  return (
    <form className="form" onSubmit={enviar}>
      <p className="form-intro">
        Dudas, correcciones o una leyenda que conozcas: escríbenos y te contestamos por correo.
      </p>
      <label>
        Tu correo
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Mensaje
        <textarea name="mensaje" rows={5} required />
      </label>
      <p className="ayuda">
        Usaremos tu correo solo para contestarte. Más información en la{' '}
        <a href="/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>.
      </p>
      <Aviso estado={estado} />
      <button type="submit" className="boton" disabled={estado.tipo === 'enviando'}>
        Enviar mensaje
      </button>
    </form>
  );
}

export function FormSuscripcion() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'inactivo' });

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);
    setEstado({ tipo: 'enviando' });
    try {
      const resultado = await suscribir(campo(datos, 'email'));
      form.reset();
      setEstado({
        tipo: 'hecho',
        texto:
          resultado === 'nueva'
            ? 'Suscrito. Te avisaremos cuando añadamos lugares, fiestas o rutas.'
            : 'Ese correo ya estaba suscrito.',
      });
    } catch (err) {
      setEstado({ tipo: 'error', texto: mensajeDe(err) });
    }
  }

  return (
    <form className="form-suscripcion" onSubmit={enviar}>
      <label htmlFor="email-suscripcion" className="sr-only">Tu correo</label>
      <input
        id="email-suscripcion"
        name="email"
        type="email"
        placeholder="tu@correo.es"
        autoComplete="email"
        required
      />
      <button type="submit" className="boton" disabled={estado.tipo === 'enviando'}>
        Suscribirme
      </button>
      <p className="form-suscripcion-legal">
        Te puedes dar de baja cuando quieras. Más información en la{' '}
        <a href="/privacidad">política de privacidad</a>.
      </p>
      <Aviso estado={estado} />
    </form>
  );
}
