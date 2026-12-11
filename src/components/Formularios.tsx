import { useState, type FormEvent } from 'react';
import { entrar, enviarMensaje, registrar, suscribir } from '../services/api';
import { useSesion } from '../services/sesion';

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
  const [modo, setModo] = useState<'entrar' | 'registro'>('entrar');
  const [estado, setEstado] = useState<Estado>({ tipo: 'inactivo' });
  const { iniciar } = useSesion();

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setEstado({ tipo: 'enviando' });
    try {
      const email = campo(datos, 'email');
      const contrasena = campo(datos, 'contrasena');
      const usuario =
        modo === 'entrar'
          ? await entrar(email, contrasena)
          : await registrar(campo(datos, 'nombre'), email, contrasena);
      iniciar(usuario);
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
          onClick={() => { setModo('entrar'); setEstado({ tipo: 'inactivo' }); }}
        >
          Ya tengo cuenta
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === 'registro'}
          onClick={() => { setModo('registro'); setEstado({ tipo: 'inactivo' }); }}
        >
          Crear cuenta
        </button>
      </div>

      {modo === 'registro' && (
        <label>
          Nombre
          <input name="nombre" autoComplete="name" required />
        </label>
      )}
      <label>
        Correo electrónico
        <input name="email" type="email" autoComplete="email" required />
      </label>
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

      <Aviso estado={estado} />
      <button type="submit" className="boton" disabled={estado.tipo === 'enviando'}>
        {modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}
      </button>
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
      <Aviso estado={estado} />
    </form>
  );
}
