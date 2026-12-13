-- =============================================================================
-- TurismoYCultura · contenido inicial
--
-- Ejecutar DESPUÉS de migrations/20261212000000_esquema_completo.sql.
-- Se puede ejecutar varias veces: no duplica filas y no pisa lo que ya hayas
-- escrito en la base de datos (solo rellena los campos vacíos).
--
-- Los municipios se buscan por su nombre exacto. Si en tu base de datos un
-- municipio se llama distinto (por ejemplo "Cehegin" sin tilde), corrígelo
-- antes de ejecutar esto o se creará una fila nueva.
--
-- Textos y coordenadas aproximados: revisar con fuentes locales.
-- =============================================================================

begin;

-- Municipios
insert into public.municipios
  (nombre, slug, sena, descripcion, latitud_centro, longitud_centro, zoom, historia, gastronomia)
values
  ('Caravaca de la Cruz', 'caravaca', 'Ciudad santa de la Vera Cruz y de los Caballos del Vino.',
   'Caravaca crece a los pies del cerro donde se levanta la Basílica de la Vera Cruz, dentro del antiguo castillo. Es una de las pocas ciudades del mundo con Año Jubilar perpetuo, que se celebra cada siete años.',
   38.1045, -1.8635, 15,
   array['El cerro del castillo estuvo fortificado en época andalusí. Tras la incorporación a Castilla en el siglo XIII, la fortaleza pasó a la Orden del Temple y, tras su disolución, a la Orden de Santiago, que la mantuvo como plaza de frontera frente al reino nazarí de Granada hasta 1492.', 'La devoción a la Vera Cruz convirtió la villa en lugar de peregrinación desde la Edad Media. En 1998 la Santa Sede le concedió el Año Jubilar perpetuo, que se celebra cada siete años. El último fue en 2024 y el próximo será en 2031.'],
   array['Yemas de Caravaca, el dulce más conocido de la ciudad.', 'Cocina de interior: migas, arroz con conejo y caracoles, embutidos.']),
  ('Moratalla', 'moratalla', 'La sierra más alta de Murcia y el redoble de la Tamborada.',
   'Moratalla es el municipio más montañoso de la región. Su casco antiguo sube en calles estrechas hasta el castillo, y su término se extiende por pinares, ríos y abrigos con pinturas prehistóricas.',
   38.1903, -1.8922, 15,
   array['Los abrigos de la sierra conservan pinturas rupestres de estilo levantino, incluidas en el Arte Rupestre del Arco Mediterráneo, Patrimonio Mundial de la UNESCO desde 1998.', 'Tras la conquista castellana, Moratalla quedó en manos de la Orden de Santiago como villa de frontera con el reino de Granada. De esa época es la torre del homenaje del castillo, del siglo XV.'],
   '{}'::text[]),
  ('Cehegín', 'cehegin', 'Un casco histórico entero en lo alto de la colina.',
   'El casco antiguo de Cehegín, con sus casonas blasonadas e iglesias, está declarado Conjunto Histórico-Artístico. A pocos kilómetros se excava Begastri, una ciudad que fue sede episcopal en época visigoda.',
   38.0925, -1.7985, 15,
   array['En el Cabezo de Roenas se asentó Begastri, ciudad ibérica, romana y visigoda. Sus obispos asistieron a los concilios de Toledo, y hoy es uno de los yacimientos más importantes del sureste.', 'En la Edad Moderna, Cehegín creció en lo alto de la colina con casas señoriales y templos que hoy forman su conjunto histórico.'],
   '{}'::text[]),
  ('Calasparra', 'calasparra', 'Arrozales junto al Segura y un santuario dentro de la roca.',
   'Calasparra cultiva arroz a orillas del Segura, algo poco habitual tan lejos del mar. Su arroz fue el primero del mundo con denominación de origen.',
   38.2315, -1.6995, 13,
   array['Durante siglos, Calasparra perteneció a la Orden de San Juan de Jerusalén. Sus vegas regadas por el Segura y el Argos permitieron un cultivo de arroz de montaña que dio fama al municipio.', 'En 1986 el Arroz de Calasparra obtuvo la primera denominación de origen para arroz del mundo.'],
   array['Arroz de Calasparra, con denominación de origen.']),
  ('Bullas', 'bullas', 'Viñedos de Monastrell y vino con denominación de origen.',
   'Bullas vive del vino. Sus viñedos de Monastrell dan nombre a la Denominación de Origen Bullas, y la historia de las bodegas del pueblo se cuenta en su Museo del Vino.',
   38.0465, -1.6705, 14,
   array['En la zona se cultiva vid desde la Antigüedad, y las bodegas tradicionales formaban parte de muchas casas del pueblo.', 'La Denominación de Origen Bullas protege desde los años noventa los vinos de la zona, hechos sobre todo con uva Monastrell.'],
   array['Vinos de la DOP Bullas, de uva Monastrell.'])
on conflict (nombre) do update set
  slug            = coalesce(public.municipios.slug, excluded.slug),
  sena            = coalesce(public.municipios.sena, excluded.sena),
  descripcion     = coalesce(public.municipios.descripcion, excluded.descripcion),
  latitud_centro  = coalesce(public.municipios.latitud_centro, excluded.latitud_centro),
  longitud_centro = coalesce(public.municipios.longitud_centro, excluded.longitud_centro),
  historia        = case when cardinality(public.municipios.historia) = 0
                         then excluded.historia else public.municipios.historia end,
  gastronomia     = case when cardinality(public.municipios.gastronomia) = 0
                         then excluded.gastronomia else public.municipios.gastronomia end;

-- Monumentos y lugares del mapa
create temporary table _monumentos (slug text, nombre text, categoria text, latitud double precision, longitud double precision, descripcion text) on commit drop;
insert into _monumentos values
  ('caravaca', 'Castillo y Basílica-Santuario de Caravaca de la Cruz', 'religioso', 38.1063, -1.8626,
   'Templo barroco dentro del recinto amurallado del castillo. Guarda la reliquia de la Vera Cruz y un museo de arte sacro.'),
  ('caravaca', 'Murallas del castillo', 'patrimonio', 38.1068, -1.8633,
   'Recinto fortificado con torreones desde el que se ve toda la vega y la sierra.'),
  ('caravaca', 'Templete del Bañadero', 'religioso', 38.1029, -1.8676,
   'Pequeño templo junto al agua donde se celebra el Baño de la Cruz cada 3 de mayo.'),
  ('caravaca', 'Parroquia del Salvador', 'patrimonio', 38.1046, -1.8603,
   'Iglesia renacentista del siglo XVI en el centro histórico.'),
  ('caravaca', 'Museo de los Caballos del Vino', 'museo', 38.1041, -1.8619,
   'Mantos bordados, enjaezamientos y la historia de la fiesta del 2 de mayo.'),
  ('caravaca', 'Fuentes del Marqués', 'naturaleza', 38.0977, -1.8783,
   'Paraje de manantiales y arboleda a las afueras, con el Torreón de los Templarios y un centro de interpretación.'),
  ('moratalla', 'Castillo de Moratalla', 'patrimonio', 38.1907, -1.8918,
   'Torre del homenaje del siglo XV en lo alto del casco antiguo, con vistas a la vega del Alhárabe.'),
  ('moratalla', 'Iglesia de Nuestra Señora de la Asunción', 'religioso', 38.1898, -1.8926,
   'Iglesia renacentista junto al castillo.'),
  ('moratalla', 'Abrigos con arte rupestre', 'arqueologia', 38.205, -2.11,
   'Pinturas prehistóricas de estilo levantino, Patrimonio Mundial. Muchos abrigos solo se visitan con guía: consulta en la oficina de turismo.'),
  ('moratalla', 'Sierra de Revolcadores', 'naturaleza', 38.078, -2.235,
   'La cumbre más alta de la Región de Murcia, de unos 2.000 metros, entre pinares y sabinas.'),
  ('cehegin', 'Iglesia de Santa María Magdalena', 'religioso', 38.0925, -1.7985,
   'El gran templo del casco histórico.'),
  ('cehegin', 'Ermita de la Concepción', 'religioso', 38.0919, -1.7993,
   'Ermita con un notable artesonado mudéjar.'),
  ('cehegin', 'Museo Arqueológico', 'museo', 38.0929, -1.7978,
   'Piezas de Begastri y de otros yacimientos del municipio.'),
  ('cehegin', 'Yacimiento de Begastri', 'arqueologia', 38.0718, -1.7623,
   'Restos de la ciudad ibérica, romana y visigoda en el Cabezo de Roenas.'),
  ('calasparra', 'Santuario de la Virgen de la Esperanza', 'religioso', 38.2615, -1.6717,
   'Santuario construido dentro de una cueva junto al río Segura.'),
  ('calasparra', 'Reserva Natural de Cañaverosa', 'naturaleza', 38.2425, -1.7855,
   'Bosque de ribera del Segura, con sendas y uno de los tramos de río mejor conservados de la región.'),
  ('calasparra', 'Cueva del Puerto', 'naturaleza', 38.2205, -1.7548,
   'Cueva visitable con galerías y formaciones kársticas.'),
  ('calasparra', 'Arrozales del Segura', 'gastronomia', 38.2705, -1.6905,
   'Campos de arroz en terrazas junto al río. Lucen más verdes en verano, antes de la siega.'),
  ('bullas', 'Museo del Vino', 'museo', 38.0464, -1.6708,
   'Antigua bodega convertida en museo, con tinajas y aperos de la elaboración tradicional.'),
  ('bullas', 'Salto del Usero', 'naturaleza', 38.0589, -1.6995,
   'Poza natural del río Mula rodeada de roca, muy concurrida en verano.'),
  ('bullas', 'Iglesia de Nuestra Señora del Rosario', 'religioso', 38.0469, -1.6716,
   'Templo principal del pueblo, dedicado a la patrona.');

-- Los que ya existen (mismo nombre en el mismo municipio): solo se rellenan los campos vacíos.
update public.monumentos mo set
  categoria   = coalesce(mo.categoria, v.categoria),
  latitud     = coalesce(mo.latitud, v.latitud),
  longitud    = coalesce(mo.longitud, v.longitud),
  descripcion = coalesce(mo.descripcion, v.descripcion)
from _monumentos v
join public.municipios mu on mu.slug = v.slug
where mo.municipio_id = mu.id and mo.nombre = v.nombre;

insert into public.monumentos (municipio_id, nombre, categoria, latitud, longitud, descripcion)
select mu.id, v.nombre, v.categoria, v.latitud, v.longitud, v.descripcion
from _monumentos v
join public.municipios mu on mu.slug = v.slug
where not exists (
  select 1 from public.monumentos mo where mo.municipio_id = mu.id and mo.nombre = v.nombre
);

-- Leyendas
insert into public.leyendas (municipio_id, orden, titulo, texto)
select mu.id, v.orden, v.titulo, v.texto
from (values
  ('caravaca', 1, 'La aparición de la Cruz',
   'Cuenta la tradición que en 1232 el sacerdote Ginés Pérez Chirinos, preso del rey almohade Ceyt Abu Ceyt, iba a celebrar misa ante él cuando se dio cuenta de que faltaba la cruz en el altar. Dos ángeles la trajeron por la ventana, y el rey, conmovido, se convirtió al cristianismo.'),
  ('caravaca', 2, 'Los Caballos del Vino',
   'Durante un asedio, los defensores del castillo se quedaron sin agua potable. Unos caballeros salieron a buscarla y solo encontraron vino, que subieron en odres a lomos de sus caballos. Bendecido con la Cruz, el vino curó a los enfermos. La carrera del 2 de mayo recuerda aquella subida.'),
  ('calasparra', 1, 'La Virgen de la Cueva',
   'Según la tradición, un pastor encontró en el siglo XVII una imagen de la Virgen en una cueva junto al río Segura. Allí se levantó el Santuario de la Virgen de la Esperanza, excavado en la propia roca.')
) as v(slug, orden, titulo, texto)
join public.municipios mu on mu.slug = v.slug
where not exists (
  select 1 from public.leyendas l where l.municipio_id = mu.id and l.titulo = v.titulo
);

-- Fiestas
insert into public.fiestas (municipio_id, orden, nombre, cuando, descripcion)
select mu.id, v.orden, v.nombre, v.cuando, v.descripcion
from (values
  ('caravaca', 1, 'Fiestas de la Santísima y Vera Cruz', 'Del 1 al 5 de mayo',
   'Moros y Cristianos, desfiles y actos religiosos llenan la ciudad durante cinco días. Están declaradas de Interés Turístico Internacional.'),
  ('caravaca', 2, 'Caballos del Vino', '2 de mayo',
   'Caballos enjaezados con mantos bordados suben la cuesta del castillo a la carrera, sujetos por cuatro mozos cada uno. La UNESCO los declaró Patrimonio Cultural Inmaterial de la Humanidad en 2020.'),
  ('caravaca', 3, 'Baño de la Cruz', '3 de mayo',
   'La Cruz se baña en el agua del Templete para bendecirla, un rito ligado a la fertilidad de los campos.'),
  ('moratalla', 1, 'Tamborada', 'Semana Santa',
   'Miles de tambores suenan sin parar por las calles durante los días santos, en uno de los ritos más intensos de la región.'),
  ('moratalla', 2, 'Fiestas del Santísimo Cristo del Rayo', 'Julio',
   'Fiestas patronales con encierros de toros por el casco urbano.'),
  ('cehegin', 1, 'Fiestas de la Virgen de las Maravillas', 'Septiembre',
   'Fiestas patronales en honor de la patrona de Cehegín.'),
  ('calasparra', 1, 'Feria del Arroz y fiestas patronales', 'Septiembre',
   'Encierros, feria taurina y romerías en torno a la Virgen de la Esperanza.'),
  ('bullas', 1, 'Fiesta de la Vendimia', 'Principios de octubre',
   'Celebración del fin de la cosecha junto a las fiestas de la Virgen del Rosario.')
) as v(slug, orden, nombre, cuando, descripcion)
join public.municipios mu on mu.slug = v.slug
where not exists (
  select 1 from public.fiestas f where f.municipio_id = mu.id and f.nombre = v.nombre
);

commit;
