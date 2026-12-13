# turismoycultura

Web de los puntos culturales y turísticos de la comarca del Noroeste de Murcia: Bullas, Calasparra, Caravaca de la Cruz, Cehegín y Moratalla.

Está hecha con React, TypeScript y Vite. Los mapas de los municipios usan Leaflet sobre OpenStreetMap. El contenido, las cuentas de usuario, el contacto y las suscripciones están en Supabase.

## Puesta en marcha

1. **Base de datos.** En Supabase, abre *SQL Editor* y ejecuta, en este orden:
   1. `supabase/migrations/20261212000000_esquema_completo.sql`: crea y amplía las tablas, los perfiles de usuario y la seguridad (RLS).
   2. `supabase/migrations/20261212010000_permisos_api.sql`: da a la web permiso para leer leyendas y fiestas y para enviar mensajes y suscripciones.
   3. Solo en un proyecto vacío: `supabase/seed.sql`, que carga textos y lugares de ejemplo. **No lo ejecutes en el proyecto de producción**, que ya tiene sus propios datos.

   Los archivos se pueden ejecutar varias veces sin duplicar ni borrar datos. En el proyecto de producción (`brkkcillvooobvrhwall`) las dos migraciones ya están aplicadas.
2. **Claves.** Copia `.env.example` como `.env` y rellena la URL y la clave *anon* (Supabase > Project Settings > API).
3. **Correos de confirmación.** En Supabase > Authentication > URL Configuration, pon la dirección de la web (`https://turismoycultura.es` y `http://localhost:5173` para desarrollo) como *Site URL* y en *Redirect URLs*.
4. Arranca la web:

```bash
npm install
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # compila en dist/ (incluye 404.html para GitHub Pages)
```

## Estructura

| Ruta | Contenido |
|---|---|
| `doc/modelo_er_turismoycultura.pdf` | Modelo entidad/relación. Se genera a partir de `doc/modelo-er.html` |
| `supabase/migrations/` | Esquema de la base de datos, triggers y políticas RLS |
| `supabase/seed.sql` | Contenido inicial: municipios, lugares, leyendas y fiestas |
| `src/services/contenido.tsx` | Carga el contenido turístico desde Supabase |
| `src/services/api.ts` | Registro, acceso, contacto y suscripción |
| `src/data/comarca.ts` | Polígonos del mapa SVG de la comarca |
| `src/data/fotos.ts` | Fotos de cabecera y sus créditos |
| `src/pages/` | Portada, página de municipio y 404 |
| `src/components/` | Mapas, cabecera y pie, diálogos y formularios |
| `legacy/` | Versión anterior en HTML estático, solo como referencia |

**Para añadir o editar contenido**, usa el *Table Editor* de Supabase: `municipios`, `monumentos` (necesitan `latitud`, `longitud` y `categoria` para salir en el mapa), `leyendas` y `fiestas`. Para un municipio nuevo hace falta además su polígono en `comarca.ts` y su foto en `fotos.ts`.

## Usuarios

Las contraseñas las guarda Supabase Auth como hash bcrypt. Ninguna tabla propia tiene contraseñas. Los datos personales (nombre, apellidos, teléfono, municipio de procedencia y consentimientos) están en la tabla `perfiles`, que un trigger rellena al registrarse. El modelo E/R lo explica con detalle.

Los usuarios creados a mano desde el panel de Supabase necesitan los mismos datos en *User Metadata* (`nombre`, `apellidos`, `telefono`, `acepta_privacidad: true`), o el trigger rechazará la cuenta.

## Política de privacidad

Está en `src/pages/Privacidad.tsx` (ruta `/privacidad`) y se enlaza desde el registro, los formularios de contacto y suscripción y el pie. Los datos del responsable se rellenan en `src/data/legal.ts`; mientras estén vacíos, la página muestra «[pendiente]». Si cambias qué datos se recogen o qué servicios externos se usan, actualiza el texto y la fecha `ULTIMA_ACTUALIZACION`.

## Pendiente antes de publicar

- Completar en `src/data/legal.ts` los datos del **responsable del tratamiento**: nombre (persona, empresa o asociación) y NIF/CIF, **correo** para ejercer los derechos de privacidad y **dirección postal**.
- Confirmar los **plazos de conservación** de la política de privacidad (ahora: mensajes de contacto, un año como máximo).
- Valorar servir las fuentes Alegreya desde la propia web en lugar de Google Fonts, para no enviar la IP de los visitantes a Google.
- Configurar el despliegue en GitHub Pages con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como secrets.
- Revisar los textos y las coordenadas de los lugares con fuentes locales, porque son aproximados.
