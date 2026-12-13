# turismoycultura

Web de los puntos culturales y turísticos de la comarca del Noroeste de Murcia: Bullas, Calasparra, Caravaca de la Cruz, Cehegín y Moratalla.

Está hecha con React, TypeScript y Vite. Los mapas de los municipios usan Leaflet sobre OpenStreetMap. El contenido, las cuentas de usuario, el contacto y las suscripciones están en Supabase. La web se publica en Railway.

## Puesta en marcha

1. **Base de datos.** En Supabase, abre *SQL Editor* y ejecuta, en este orden:
   1. `supabase/migrations/20261212000000_esquema_completo.sql`: crea y amplía las tablas, los perfiles de usuario y la seguridad (RLS).
   2. `supabase/migrations/20261212010000_permisos_api.sql`: da a la web permiso para leer leyendas y fiestas y para enviar mensajes y suscripciones.
   3. `supabase/migrations/20261213000000_administracion_y_limites.sql`: crea el rol de administrador y el límite de envíos.
   4. `supabase/migrations/20261214000000_fotos_monumentos.sql`: crea la tabla de fotos de los lugares y da permisos sobre el bucket `monumentos` de Storage.
   5. `supabase/migrations/20261214010000_contenido_revisado.sql`: añade la marca de «sin revisar» a lugares, fiestas, leyendas y textos de los municipios.
   6. Solo en un proyecto vacío: `supabase/seed.sql`, que carga textos y lugares de ejemplo. **No lo ejecutes en el proyecto de producción**, que ya tiene sus propios datos.

   Los archivos se pueden ejecutar varias veces sin duplicar ni borrar datos. En el proyecto de producción (`brkkcillvooobvrhwall`) las cinco migraciones ya están aplicadas, y también `supabase/contenido_noroeste.sql` (ver «Contenido sin revisar»).
2. **Claves.** La web necesita dos variables, que se sacan de Supabase > Project Settings > API:
   - `VITE_SUPABASE_URL`: la URL del proyecto.
   - `VITE_SUPABASE_ANON_KEY`: la clave *publishable* (o *anon*). Es pública por diseño; nunca pongas la *secret* ni la *service_role*.

   En local van en `.env` (copia `.env.example`). En Railway van en *Variables* del servicio. Vite las mete en el código al compilar, así que después de cambiarlas hay que volver a desplegar.
3. **Direcciones permitidas.** En Supabase > Authentication > URL Configuration, cada dirección donde vive la web tiene que estar en *Redirect URLs* para que funcionen los enlaces de los correos (confirmar la cuenta y recuperar la contraseña). Ahora están `https://turismoycultura.es/**`, `https://turismoycultura-production.up.railway.app/**` y `http://localhost:5173/**`.
4. Arranca la web:

```bash
npm install
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # compila en dist/
```

## Estructura

| Ruta | Contenido |
|---|---|
| `doc/modelo_er_turismoycultura.pdf` | Modelo entidad/relación. Se genera a partir de `doc/modelo-er.html` |
| `supabase/migrations/` | Esquema de la base de datos, triggers y políticas RLS |
| `supabase/seed.sql` | Contenido inicial: municipios, lugares, leyendas y fiestas |
| `supabase/contenido_noroeste.sql` | Carga de diciembre de 2026: lugares, fiestas, leyendas y textos sacados de fuentes públicas, sin revisar |
| `src/services/contenido.tsx` | Carga el contenido turístico desde Supabase |
| `src/services/api.ts` | Registro, acceso, recuperar la contraseña, contacto y suscripción |
| `src/services/sesion.tsx` | Quién ha entrado y si es administrador |
| `src/services/admin.ts` | Operaciones del panel de administración |
| `src/data/comarca.ts` | Polígonos del mapa SVG de la comarca |
| `src/data/fotos.ts` | Fotos de cabecera y sus créditos |
| `src/pages/` | Portada, municipio, privacidad, nueva contraseña, administración y 404 |
| `src/components/` | Mapas, cabecera y pie, diálogos y formularios |
| `src/components/admin/` | Pestañas del panel: contenido, mensajes y usuarios |
| `legacy/` | Versión anterior en HTML estático, solo como referencia |

## Usuarios

Las contraseñas las guarda Supabase Auth como hash bcrypt. Ninguna tabla propia tiene contraseñas. Los datos personales (nombre, apellidos, teléfono, municipio de procedencia y consentimientos) están en la tabla `perfiles`, que un trigger rellena al registrarse. El modelo E/R lo explica con detalle.

Los usuarios creados a mano desde el panel de Supabase necesitan los mismos datos en *User Metadata* (`nombre`, `apellidos`, `telefono`, `acepta_privacidad: true`), o el trigger rechazará la cuenta.

**Recuperar la contraseña.** En «Entrar» > «¿Has olvidado tu contraseña?» se pide el correo y Supabase envía un enlace que lleva a `/restablecer`, donde se elige una contraseña nueva. Cada enlace sirve una vez y caduca en una hora.

## Administración

Los administradores ven el botón **Administrar** en la cabecera, que abre el panel (`/admin`). Tiene tres pestañas:

- **Contenido**: por municipio, añadir, editar y borrar lugares (monumentos y demás puntos de interés, con su posición en el mapa y sus fotos), fiestas y leyendas, y editar los textos de la página (seña, introducción, historia y gastronomía).
- **Mensajes**: los mensajes del formulario de contacto. Se pueden marcar como leídos, contestar por correo y borrar.
- **Usuarios**: ver y corregir los datos de los usuarios registrados y borrar una cuenta a partir de su correo (con la opción de borrar también sus mensajes y su suscripción).

**Para nombrar administrador a alguien**, primero tiene que registrarse en la web. Después, en Supabase > SQL Editor:

```sql
insert into public.administradores (usuario_id)
select id from auth.users where email = 'correo@ejemplo.es';
```

Para quitarle el rol, borra su fila de la tabla `administradores`. La tabla no se puede leer ni cambiar desde la web.

El botón solo decide qué se ve. La seguridad está en la base de datos: las políticas RLS solo dejan leer mensajes, ver perfiles ajenos o cambiar contenido a quien está en `administradores` (función `es_admin()`), y borrar cuentas pasa por la función `admin_borrar_cuenta()`, que hace la misma comprobación. Un administrador no puede borrar su propia cuenta ni la de otro administrador desde el panel.

## Fotos de los lugares

Al pulsar un lugar en el mapa o en la lista de la página de un municipio, el contenido se aparta a la izquierda y a la derecha se abre su ficha: fotos (con visor a pantalla completa), descripción y un enlace «Cómo llegar». En móvil la ficha entra desde el lado, por encima del contenido. Escape la cierra.

- Las fotos están en el bucket público `monumentos` de Supabase Storage, y la tabla `monumento_fotos` guarda qué fotos tiene cada lugar, su orden (la primera es la principal) y un pie opcional.
- En el panel, el formulario de cada lugar tiene una sección **Fotos**: añadir varias a la vez, cambiar el orden, escribir el pie y quitar. Nada cambia hasta pulsar «Guardar lugar».
- Antes de subirlas, el navegador las reduce a 1920 px por el lado largo y las convierte a WebP. Así pesan poco y pierden los datos de la cámara, posición GPS incluida. El bucket solo admite JPG, PNG y WebP de hasta 5 MB.
- El panel sube las fotos a `lugares/<id del lugar>/` y borra el archivo al quitar la foto o el lugar. Las fotos que se subieron a mano a otras carpetas (las del Castillo de Caravaca) solo se quitan de la ficha: el archivo se queda en Storage.
- Solo los administradores pueden subir, cambiar o borrar archivos del bucket (políticas RLS de `storage.objects`). Cualquiera puede ver las fotos con su URL pública, pero nadie más puede listar el bucket.

## Contenido sin revisar

La información que no ha escrito un administrador entra marcada como **sin revisar**: en `monumentos`, `fiestas` y `leyendas` con `revisado = false`, y en `municipios` con `textos_revisados = false`. Es el caso de la carga de `supabase/contenido_noroeste.sql`, reunida de webs de turismo, guías y prensa.

- En la pestaña **Contenido** del panel, cada elemento sin revisar lleva una exclamación roja, que también aparece en el botón de su municipio y en el título de su lista. Arriba se ve cuántos quedan en total.
- **Aprobar** quita la marca; en los textos del municipio el botón es **Aprobar textos**. Antes conviene abrir **Editar**, leer el contenido y corregirlo. En los lugares nuevos hay que comprobar también la posición en el mapa, porque es aproximada.
- Lo que se crea desde el panel entra ya revisado. Editar algo no lo aprueba: hay que pulsar «Aprobar».
- La marca solo afecta al panel: el contenido sin revisar **ya se ve en la web pública**. Si algo es incorrecto, corrígelo o bórralo.

## Límite de envíos (antispam)

Los formularios de contacto y de suscripción se pueden usar sin cuenta, así que cualquiera con la clave pública podría enviar miles de mensajes. Para evitarlo, un trigger de la base de datos (`limitar_envios`, en la tercera migración) se ejecuta antes de guardar cada mensaje o suscripción:

1. Lee la IP de quien envía de las cabeceras que Supabase añade a cada petición y guarda solo su huella (hash SHA-256), con la hora, en la tabla `registro_envios`.
2. Cuenta los envíos recientes. Por cada tipo (mensajes o suscripciones) se permiten **3 cada 10 minutos y 10 al día desde una misma conexión**, y **60 por hora en total** entre todos los visitantes.
3. Si se pasa, rechaza el envío con el código `PT429`, que la API devuelve como error HTTP 429. La web lo muestra como «Has hecho demasiados envíos seguidos».
4. Los registros de más de 24 horas se borran solos.

Lo que se inserta desde el panel de Supabase o con la clave de servicio no tiene límite. Los límites se cambian en las constantes del principio de la función `limitar_envios()`. El registro, el acceso y la recuperación de contraseña ya los limita Supabase Auth (Authentication > Rate Limits).

## Política de privacidad

Está en `src/pages/Privacidad.tsx` (ruta `/privacidad`) y se enlaza desde el registro, los formularios de contacto y suscripción y el pie. Los datos del responsable se rellenan en `src/data/legal.ts`; mientras estén vacíos, la página muestra «[pendiente]». Si cambias qué datos se recogen o qué servicios externos se usan, actualiza el texto y la fecha `ULTIMA_ACTUALIZACION`.

## Pendiente

### Para que la web publicada funcione

- **Railway despliega la rama `main`, que no tiene el código de Supabase** (está en `develop`). Hay que unir `develop` a `main` o cambiar la rama en Railway. Railway no puede listar las ramas («Could not load branches») porque su aplicación de GitHub no tiene acceso al repositorio `yonomella/turismoycultura`: se da en GitHub > Settings > Applications > Railway > Configure > Repository access (lo tiene que hacer el dueño del repositorio). Mientras no lo tenga, tampoco hay despliegue automático.
- **Correo propio (SMTP).** Sin SMTP propio, Supabase solo envía los correos de Auth (confirmar la cuenta, recuperar la contraseña) a los miembros del equipo del proyecto, y muy pocos por hora. Para usuarios reales hay que configurar un proveedor (Resend, Brevo, Amazon SES...) en Authentication > Emails > SMTP Settings.
- Completar en `src/data/legal.ts` los datos del **responsable del tratamiento**: nombre (persona, empresa o asociación) y NIF/CIF, **correo** para ejercer los derechos de privacidad y **dirección postal**.

### Funciones

- **Darse de baja de las novedades**: el pie dice que se puede, pero no hay forma de hacerlo desde la web (ahora solo borrando la fila en Supabase).
- **Que cada usuario borre su propia cuenta** y vea o corrija sus datos (derechos RGPD). Ahora solo lo puede hacer un administrador.
- **Cambiar el correo de una cuenta**: el panel no lo permite.
- **Ver y gestionar las suscripciones** desde el panel.
- **Captcha** (Cloudflare Turnstile, que Supabase admite) si el límite de envíos no basta.
- Los **negocios** de la base de datos (5 en Caravaca) no se muestran en la web ni se editan en el panel.
- Avisar si falla «Salir» (ahora el error no se enseña).
- Las 8 fotos del Castillo de Caravaca que se subieron a mano miden 4096 px y pesan mucho, también como miniaturas. Conviene borrarlas y volver a subirlas desde el panel, que las reduce.

### Contenido

- Faltan leyendas en Bullas, Cehegín y Moratalla, y gastronomía en Cehegín y Moratalla. Cada municipio tiene solo entre 3 y 6 lugares.
- Revisar los textos y las coordenadas de los lugares con fuentes locales, porque son aproximados.
- Confirmar los **plazos de conservación** de la política de privacidad (ahora: mensajes de contacto, un año como máximo).

### Seguridad y base de datos

- Las tablas antiguas del E/R tienen políticas de lectura duplicadas («Enable read access for all users» junto a «Lectura pública»). Borrar las primeras.
- Faltan índices en las claves ajenas de `imagenes_negocio`, `monumento_secciones` y `monumento_curiosidades` (avisos del asesor de Supabase).
- Los roles de la web conservan el permiso `TRUNCATE` en varias tablas. La API no lo usa, pero conviene quitarlo.

### Rendimiento y calidad

- El código principal ocupa ~670 KB (~200 KB comprimido): cargar Leaflet solo en las páginas de municipio lo reduciría bastante.
- Las fotos de cabecera pesan 600-770 KB cada una: pasarlas a WebP o AVIF.
- No hay ESLint, tests ni comprobaciones automáticas (CI).
- Usar la dirección actual de los mapas de OpenStreetMap (`tile.openstreetmap.org`, sin `{s}`).
- Al volver a Inicio desde un municipio, el título de la pestaña no se restablece.

### Restos de GitHub Pages y limpieza

- `public/CNAME` y `scripts/spa-fallback.mjs` (genera `404.html`) ya no hacen falta en Railway.
- La política de privacidad nombra a GitHub Pages como alojamiento: cambiarlo por Railway.
- Comentarios desfasados en `src/services/supabase.ts` (habla de secrets de GitHub y de `schema.sql`).
- Apuntar el dominio `turismoycultura.es` a Railway y, entonces, poner `https://turismoycultura.es` como *Site URL* en Supabase.
- La carpeta `legacy/` y la skill de diseño duplicada (`.agents/` y `.claude/`).

### SEO

- Todas las páginas comparten la misma descripción. Faltan `sitemap.xml`, `robots.txt`, etiquetas Open Graph y favicon.
- Valorar servir las fuentes Alegreya desde la propia web en lugar de Google Fonts, para no enviar la IP de los visitantes a Google.
