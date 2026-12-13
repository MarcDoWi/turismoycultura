import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { responsable, ULTIMA_ACTUALIZACION } from '../data/legal';

/** Muestra un dato del responsable o un aviso visible si aún no se ha rellenado. */
function Dato({ valor }: { valor: string }) {
  return valor ? <>{valor}</> : <span className="pendiente">[pendiente]</span>;
}

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {children}
    </section>
  );
}

/**
 * Política de privacidad (RGPD, LOPDGDD y LSSI). Se enlaza desde el registro,
 * los formularios de contacto y suscripción y el pie de todas las páginas.
 * Si cambias qué datos se recogen o con quién se comparten, actualiza este
 * texto y ULTIMA_ACTUALIZACION en data/legal.ts.
 */
export function Privacidad() {
  useEffect(() => {
    document.title = 'Política de privacidad | Noroeste de Murcia';
    window.scrollTo(0, 0);
  }, []);

  const correo = responsable.email ? (
    <a href={`mailto:${responsable.email}`}>{responsable.email}</a>
  ) : (
    <Dato valor="" />
  );

  return (
    <article className="legal contenedor">
      <Link to="/" className="volver">Volver al inicio</Link>
      <h1>Política de privacidad</h1>
      <p className="legal-fecha">Última actualización: {ULTIMA_ACTUALIZACION}</p>
      <p className="entradilla">
        Aquí te contamos qué datos personales recoge esta web, para qué los usamos, cuánto tiempo los
        guardamos y cómo puedes consultarlos, corregirlos o pedir que los borremos.
      </p>

      <Seccion id="responsable" titulo="1. Quién es el responsable">
        <dl className="legal-datos">
          <div><dt>Responsable</dt><dd><Dato valor={responsable.nombre} /></dd></div>
          <div><dt>NIF</dt><dd><Dato valor={responsable.nif} /></dd></div>
          <div><dt>Dirección</dt><dd><Dato valor={responsable.direccion} /></dd></div>
          <div><dt>Correo de contacto</dt><dd>{correo}</dd></div>
        </dl>
      </Seccion>

      <Seccion id="datos" titulo="2. Qué datos recogemos y para qué">
        <p>Solo recogemos los datos que tú nos das en los formularios de la web:</p>
        <div className="legal-tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Cuándo</th>
                <th scope="col">Qué datos</th>
                <th scope="col">Para qué</th>
                <th scope="col">Base legal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Al crear una cuenta</th>
                <td>
                  Nombre, apellidos, correo, teléfono, municipio de procedencia (opcional) y
                  contraseña
                </td>
                <td>Crear y gestionar tu cuenta, y que puedas entrar en ella</td>
                <td>
                  La relación que aceptas al registrarte (art. 6.1.b RGPD)
                </td>
              </tr>
              <tr>
                <th scope="row">Si marcas la casilla de novedades al registrarte</th>
                <td>Correo</td>
                <td>Enviarte por correo novedades de la comarca</td>
                <td>Tu consentimiento (art. 6.1.a RGPD y art. 21 LSSI)</td>
              </tr>
              <tr>
                <th scope="row">Al escribirnos por el formulario de contacto</th>
                <td>
                  Correo, el mensaje y, si has entrado en tu cuenta, a qué cuenta corresponde
                </td>
                <td>Contestarte</td>
                <td>Tu consentimiento al enviarnos el mensaje (art. 6.1.a RGPD)</td>
              </tr>
              <tr>
                <th scope="row">Al suscribirte a las novedades</th>
                <td>Correo</td>
                <td>Avisarte cuando añadamos lugares, fiestas o rutas</td>
                <td>Tu consentimiento (art. 6.1.a RGPD y art. 21 LSSI)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          La contraseña no la vemos nunca: se guarda cifrada (con un hash bcrypt) en el sistema de
          cuentas de Supabase. No usamos tus datos para elaborar perfiles ni para tomar decisiones
          automatizadas, y no los vendemos ni los cedemos a nadie.
        </p>
      </Seccion>

      <Seccion id="conservacion" titulo="3. Cuánto tiempo los guardamos">
        <ul>
          <li>
            <strong>Cuenta:</strong> mientras la tengas abierta. Si la borras, se borran también
            tus datos de perfil.
          </li>
          <li>
            <strong>Mensajes de contacto:</strong> el tiempo necesario para contestarte y, como
            máximo, un año después.
          </li>
          <li>
            <strong>Suscripción y novedades:</strong> hasta que te des de baja o retires tu
            consentimiento.
          </li>
        </ul>
        <p>
          Después, solo podríamos conservarlos bloqueados durante el tiempo en que la ley nos
          exija atender posibles responsabilidades.
        </p>
      </Seccion>

      <Seccion id="proveedores" titulo="4. Quién más trata tus datos">
        <p>
          No cedemos tus datos a terceros. Para que la web funcione usamos estos proveedores, que
          los tratan solo siguiendo nuestras instrucciones o, en el caso de los mapas y las
          fuentes, reciben la dirección IP de tu navegador al cargar la página:
        </p>
        <ul>
          <li>
            <strong>Supabase</strong>: base de datos y sistema de cuentas, donde se guardan los
            datos de los formularios.
          </li>
          <li>
            <strong>GitHub Pages</strong> (GitHub, de Microsoft): aloja la web y puede registrar
            tu dirección IP por seguridad.
          </li>
          <li>
            <strong>OpenStreetMap</strong>: dibuja los mapas de los municipios.
          </li>
          <li>
            <strong>Google Fonts</strong>: sirve los tipos de letra de la web.
          </li>
        </ul>
        <p>
          Algunos de estos proveedores tienen sede o servidores fuera del Espacio Económico
          Europeo. En ese caso, la transferencia se hace con las garantías que exige el RGPD, como
          el Marco de Privacidad de Datos UE-EE. UU. o las cláusulas contractuales tipo de la
          Comisión Europea.
        </p>
      </Seccion>

      <Seccion id="navegador" titulo="5. Qué guardamos en tu navegador">
        <p>
          No usamos cookies de análisis ni de publicidad. Cuando entras en tu cuenta, la web guarda
          en el almacenamiento local de tu navegador un identificador de sesión para que no tengas
          que volver a escribir la contraseña en cada página. Es imprescindible para que la cuenta
          funcione y se borra al pulsar «Salir».
        </p>
      </Seccion>

      <Seccion id="derechos" titulo="6. Tus derechos">
        <p>Puedes pedirnos en cualquier momento:</p>
        <ul>
          <li>ver qué datos tuyos tenemos (acceso);</li>
          <li>corregirlos si están mal (rectificación);</li>
          <li>borrarlos (supresión);</li>
          <li>que dejemos de usarlos o los usemos solo para ciertos fines (oposición y limitación);</li>
          <li>recibirlos en un formato que puedas llevar a otro servicio (portabilidad);</li>
          <li>retirar tu consentimiento, sin que eso afecte a lo que hicimos antes con él.</li>
        </ul>
        <p>
          Escríbenos a {correo} desde el correo de tu cuenta o indicando qué datos son tuyos. Te
          contestaremos en el plazo de un mes. Si crees que no hemos atendido bien tu petición,
          puedes reclamar ante la Agencia Española de Protección de Datos en{' '}
          <a href="https://www.aepd.es" target="_blank" rel="noreferrer">www.aepd.es</a>.
        </p>
      </Seccion>

      <Seccion id="menores" titulo="7. Menores de edad">
        <p>
          Para crear una cuenta tienes que tener al menos 14 años. Si eres menor de 14, necesitas
          que tu madre, padre o tutor dé el consentimiento por ti.
        </p>
      </Seccion>

      <Seccion id="seguridad" titulo="8. Seguridad">
        <p>
          La conexión con la web va cifrada (HTTPS). Cada usuario solo puede ver y cambiar sus
          propios datos, y los mensajes y suscripciones que se envían desde la web no se pueden
          leer desde ella: solo los consulta el responsable.
        </p>
        <p>
          Para frenar el envío masivo de mensajes o suscripciones (spam), al usar esos formularios
          guardamos durante 24 horas una huella cifrada (hash) de la dirección IP desde la que
          escribes, sin ningún otro dato, y después se borra sola. Se hace por nuestro interés
          legítimo en proteger la web (art. 6.1.f RGPD).
        </p>
      </Seccion>

      <Seccion id="cambios" titulo="9. Cambios en esta política">
        <p>
          Si cambiamos esta política, lo indicaremos en la fecha de arriba y, si el cambio es
          importante, te avisaremos por correo si tienes cuenta.
        </p>
      </Seccion>
    </article>
  );
}
