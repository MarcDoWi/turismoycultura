-- Contenido pendiente de revisar.
--
-- La información que se carga de golpe (buscada en fuentes públicas, no escrita
-- por un administrador) entra con revisado = false. El panel de administración
-- la marca con una exclamación roja hasta que alguien la lee y pulsa «Aprobar».
-- Lo que se crea desde el panel entra ya revisado (valor por defecto).
--
-- En la web pública se ve igual: revisar es una tarea del panel, no un filtro.

alter table public.monumentos add column if not exists revisado boolean not null default true;
alter table public.fiestas    add column if not exists revisado boolean not null default true;
alter table public.leyendas   add column if not exists revisado boolean not null default true;

-- Los textos de cada municipio (seña, introducción, historia, gastronomía) se
-- revisan juntos, como se editan en el panel.
alter table public.municipios add column if not exists textos_revisados boolean not null default true;

-- Para contar rápido lo pendiente de cada municipio.
create index if not exists monumentos_sin_revisar on public.monumentos (municipio_id) where not revisado;
create index if not exists fiestas_sin_revisar    on public.fiestas    (municipio_id) where not revisado;
create index if not exists leyendas_sin_revisar   on public.leyendas   (municipio_id) where not revisado;

-- El panel solo puede cambiar columnas concretas de municipios (ver
-- 20261213000000_administracion_y_limites.sql): se añade la nueva. Quién puede
-- hacerlo lo sigue decidiendo la política «Administrar» (solo es_admin()).
grant update (textos_revisados) on public.municipios to authenticated;
