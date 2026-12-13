-- =============================================================================
-- TurismoYCultura · carga de contenido del Noroeste (diciembre de 2026)
--
-- Información reunida de fuentes públicas (webs de turismo de la Región de
-- Murcia y de los ayuntamientos, guías y prensa). TODO entra SIN REVISAR
-- (revisado = false / textos_revisados = false): el panel de administración lo
-- marca con una exclamación roja hasta que alguien lo comprueba y lo aprueba.
--
-- Las posiciones de los lugares nuevos son APROXIMADAS: compruébalas en el
-- mapa del panel antes de aprobar. No incluye fotos.
--
-- Ejecutar después de migrations/20261214010000_contenido_revisado.sql.
-- Se puede ejecutar varias veces: no duplica lugares, fiestas ni leyendas.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Lugares nuevos
-- -----------------------------------------------------------------------------
insert into public.monumentos (municipio_id, nombre, categoria, descripcion, latitud, longitud, revisado)
select m.id, v.nombre, v.categoria, v.descripcion, v.lat, v.lng, false
from (values
  -- Caravaca de la Cruz
  ('caravaca', 'Iglesia de la Concepción', 'religioso',
   'Templo de los siglos XV y XVI en la parte alta del casco antiguo, en la subida al castillo. Es conocido por su artesonado mudéjar de madera, uno de los mejores de la Región.',
   38.1062, -1.8601),
  ('caravaca', 'Iglesia de la Compañía de Jesús', 'patrimonio',
   'Antiguo templo del colegio de los jesuitas, levantado entre finales del siglo XVI y principios del XVII.

Tras la expulsión de la orden tuvo otros usos; hoy es un espacio cultural donde se celebran exposiciones y conciertos.',
   38.1043, -1.8614),
  ('caravaca', 'Museo Arqueológico de la Soledad', 'museo',
   'Ocupa la antigua iglesia de la Soledad. Recorre la historia del municipio desde la Prehistoria hasta la Edad Media, con piezas de yacimientos como el de La Encarnación.',
   38.1051, -1.8622),
  ('caravaca', 'Convento de las Carmelitas Descalzas', 'religioso',
   'Convento fundado en 1576 por encargo de Santa Teresa de Jesús, que no llegó a viajar a Caravaca y envió a sus monjas. San Juan de la Cruz sí visitó la comunidad en varias ocasiones.

Forma parte de los lugares teresianos de España.',
   38.1029, -1.8630),
  ('caravaca', 'Conjunto arqueológico de La Encarnación', 'arqueologia',
   'Junto a la pedanía de La Encarnación, a unos kilómetros de la ciudad. Sobre un antiguo santuario ibérico se levantaron dos templos romanos, y sobre uno de ellos, ya en el siglo XVI, la ermita de la Encarnación.

Es uno de los conjuntos religiosos de la Antigüedad más interesantes del sureste.',
   38.0790, -1.9230),

  -- Calasparra
  ('calasparra', 'Cañón de Almadenes', 'naturaleza',
   'Desfiladero de unos 4 km que el río Segura ha excavado entre Calasparra y Cieza. Es espacio natural protegido.

En sus paredes se abren una treintena de cuevas y abrigos, algunos con pinturas rupestres. Se puede recorrer el río en rafting o kayak con empresas autorizadas.',
   38.2265, -1.5920),
  ('calasparra', 'Museo de la Villa (Casa Granero)', 'museo',
   'Casa neoclásica de la calle Mayor, levantada en 1808 por el conde del Valle de San Juan como vivienda y granero. El Ayuntamiento la compró en 1978.

Hoy acoge la oficina de turismo, el Museo del Arroz y la Fundación Emilio Pérez Piñero, dedicada al arquitecto calasparreño que diseñó la cúpula del Teatro-Museo Dalí de Figueres.',
   38.2299, -1.6995),
  ('calasparra', 'Museo Arqueológico (La Encomienda)', 'museo',
   'Antiguo granero de la Orden de San Juan de Jerusalén, del siglo XVIII, donde se almacenaban los diezmos. Hoy expone los hallazgos arqueológicos del municipio.',
   38.2302, -1.6988),
  ('calasparra', 'Iglesia de San Pedro Apóstol', 'religioso',
   'Parroquia principal de Calasparra, en el centro del casco antiguo.',
   38.2295, -1.7008),
  ('calasparra', 'Castillo de San Juan y Villa Vieja', 'arqueologia',
   'Restos de la fortaleza andalusí (siglos XI a XIII) en lo alto de la Serreta, desde donde se vigilaban los accesos a la vega. A sus pies estuvo la Villa Vieja, el primer emplazamiento del pueblo.

Un sendero corto, de unos 750 m, sube al yacimiento.',
   38.2335, -1.6985),

  -- Moratalla
  ('moratalla', 'Santuario Casa de Cristo', 'religioso',
   'Santuario a unos 6 km de la villa, por la carretera del Campo de San Juan. Guarda la imagen del Cristo Aparecido, patrón de Moratalla, en un gran camarín de madera.

Cada mayo la imagen sube en romería desde el pueblo.',
   38.1735, -1.9370),
  ('moratalla', 'Castillo de Benizar', 'patrimonio',
   'Restos de una fortaleza medieval sobre la pedanía de Benizar, al noroeste del término, con amplias vistas del valle. En los alrededores hay abrigos con pintura rupestre.',
   38.2667, -2.0258),
  ('moratalla', 'Inazares', 'naturaleza',
   'Una de las aldeas más altas de la Región, a más de 1.300 m, punto de partida para subir a Revolcadores. Sus cielos están entre los más oscuros de España: buen sitio para ver estrellas.

Por la zona es fácil ver buitres, águilas y cabras montesas.',
   38.0805, -2.2140),
  ('moratalla', 'Casco antiguo de Moratalla', 'patrimonio',
   'Calles estrechas y empinadas de trazado medieval que suben en espiral hasta el castillo, con casas encaladas, escalinatas y pasadizos.',
   38.1893, -1.8930),

  -- Cehegín
  ('cehegin', 'Iglesia de la Soledad', 'religioso',
   'Construida en 1595, fue declarada monumento histórico-artístico en 1982. Es una de las piezas del conjunto histórico de Cehegín.',
   38.0919, -1.7983),
  ('cehegin', 'Santuario de la Virgen de las Maravillas', 'religioso',
   'Iglesia del antiguo convento franciscano de San Esteban. Guarda la imagen de la Virgen de las Maravillas, patrona de Cehegín, que llegó de Nápoles en 1725. En 2025 se celebró el tercer centenario con un Año Jubilar.',
   38.0905, -1.7958),
  ('cehegin', 'Plaza del Castillo y Casa de las Boticarias', 'patrimonio',
   'Plaza en lo más alto del casco histórico, con miradores sobre el valle del Argos.

En ella está la Casa de las Boticarias, cuyas columnas proceden, según la tradición, del templo de Júpiter de Begastri.',
   38.0925, -1.7990),
  ('cehegin', 'Vía Verde del Noroeste', 'naturaleza',
   'Antiguo trazado del tren Murcia–Caravaca convertido en vía verde, de unos 78 km, para caminar o ir en bicicleta. Pasa por Bullas, Cehegín y Caravaca, con antiguas estaciones, puentes y túneles.',
   38.0960, -1.8060),

  -- Bullas
  ('bullas', 'Casa-Museo Don Pepe Marsilla', 'museo',
   'Casona que recrea cómo vivía una familia acomodada de Bullas a finales del siglo XIX y principios del XX, con sus muebles, su cocina y su bodega.',
   38.0468, -1.6712),
  ('bullas', 'Iglesia de La Copa', 'religioso',
   'Iglesia de Nuestra Señora de la Consolación y del Socorro, en la pedanía de La Copa, al oeste del pueblo.',
   38.0640, -1.7290)
) as v(slug, nombre, categoria, descripcion, lat, lng)
join public.municipios m on m.slug = v.slug
where not exists (
  select 1 from public.monumentos x where x.municipio_id = m.id and lower(x.nombre) = lower(v.nombre)
);

-- -----------------------------------------------------------------------------
-- Lugares que ya existían: descripciones ampliadas (vuelven a «sin revisar»)
-- -----------------------------------------------------------------------------
update public.monumentos x
set descripcion = v.descripcion, revisado = false
from (values
  ('caravaca', 'Torre de la Jorquera',
   'Torre medieval en el campo al sur de la ciudad. Formaba parte de la red de atalayas que vigilaba los caminos que llegaban desde el reino de Granada y avisaba al castillo con hogueras.'),
  ('moratalla', 'Iglesia de Nuestra Señora de la Asunción',
   'Iglesia renacentista junto al castillo, declarada Bien de Interés Cultural. Es el templo principal de la villa.'),
  ('cehegin', 'Iglesia de Santa María Magdalena',
   'El gran templo del casco histórico, que está declarado Conjunto Histórico-Artístico. Desde su entorno se recorren conventos, palacios, restos de la muralla y casas señoriales.'),
  ('cehegin', 'Yacimiento de Begastri',
   'Restos de la ciudad ibérica, romana y visigoda en el Cabezo de Roenas, a unos 3 km del pueblo. Fue sede episcopal: sus obispos firmaron en los concilios de Toledo.

Es uno de los yacimientos más importantes de la Antigüedad tardía en España. Muchas de sus piezas están en el Museo Arqueológico de Cehegín.'),
  ('bullas', 'Museo del Vino',
   'Ocupa una bodega del siglo XIX que perteneció a la familia Melgares de Aguilar, con sus tinajas, lagares y aperos.

Es el punto de partida de la Ruta del Vino de Bullas. Abre de martes a sábado; consulta horarios y precio en la oficina de turismo.'),
  ('bullas', 'Salto del Usero',
   'Poza natural del río Mula, encajada en la roca junto al cerro del Castellar, con una pequeña cascada. Está declarada monumento natural.

Es muy concurrida en verano para bañarse: conviene llegar pronto.')
) as v(slug, nombre, descripcion)
join public.municipios m on m.slug = v.slug
where x.municipio_id = m.id and x.nombre = v.nombre;

-- -----------------------------------------------------------------------------
-- Fiestas
-- -----------------------------------------------------------------------------
insert into public.fiestas (municipio_id, orden, nombre, cuando, descripcion, revisado)
select m.id,
  coalesce((select max(orden) from public.fiestas f where f.municipio_id = m.id), 0) + v.n,
  v.nombre, v.cuando, v.descripcion, false
from (values
  ('calasparra', 1, 'Semana Santa', 'Marzo o abril',
   'Procesiones por el casco antiguo. Está declarada de Interés Turístico Regional.'),
  ('cehegin', 1, 'Semana Santa', 'Marzo o abril',
   'Procesiones de las cofradías por las calles empinadas del casco histórico.'),
  ('cehegin', 2, 'Fiestas de San Isidro', 'Mayo',
   'Fiesta de origen agrícola en honor al patrón de los labradores, con romería y actos populares.'),
  ('bullas', 1, 'Semana Santa', 'Marzo o abril',
   'Procesiones de las cofradías locales durante los días santos.'),
  ('moratalla', 1, 'Romería a la Casa de Cristo', 'Mayo',
   'La imagen del Cristo Aparecido sube desde el pueblo hasta su santuario, a unos 6 km, acompañada por vecinos y romeros. Al llegar se celebra una misa.')
) as v(slug, n, nombre, cuando, descripcion)
join public.municipios m on m.slug = v.slug
where not exists (
  select 1 from public.fiestas x where x.municipio_id = m.id and lower(x.nombre) = lower(v.nombre)
);

-- -----------------------------------------------------------------------------
-- Leyendas
-- -----------------------------------------------------------------------------
insert into public.leyendas (municipio_id, orden, titulo, texto, revisado)
select m.id,
  coalesce((select max(orden) from public.leyendas l where l.municipio_id = m.id), 0) + 1,
  v.titulo, v.texto, false
from (values
  ('cehegin', 'El rostro soñado de la Virgen de las Maravillas',
   'A comienzos del siglo XVIII, un fraile del convento franciscano de Cehegín consiguió que se encargara en Nápoles una imagen de la Virgen.

Cuenta la tradición que el escultor no lograba dar con el rostro: hizo boceto tras boceto sin quedar satisfecho, hasta que una noche lo soñó. Al despertar, la cara de la imagen estaba terminada. Por eso la llamaron de las Maravillas. Llegó a Cehegín en 1725.'),
  ('bullas', 'Los que robaron la pila',
   'En el siglo XVII Bullas dependía de Cehegín. Cuando los vecinos quisieron tener pila bautismal propia, el alcalde de Cehegín detuvo el traslado de la losa de mármol, y los de Bullas acudieron al rey.

El pleito acabó a su favor, y desde entonces en Cehegín se les llamó «los que robaron la pila». Pocos años después, en 1689, Carlos II concedió a Bullas el título de villa independiente.'),
  ('moratalla', 'El Cristo Aparecido',
   'La tradición cuenta que el Cristo se apareció en un paraje del campo de Moratalla, y que en aquel lugar se levantó la ermita que hoy es el santuario de la Casa de Cristo.

Desde entonces es el patrón de la villa, y cada mayo los moratalleros lo acompañan en romería hasta su casa.')
) as v(slug, titulo, texto)
join public.municipios m on m.slug = v.slug
where not exists (
  select 1 from public.leyendas x where x.municipio_id = m.id and lower(x.titulo) = lower(v.titulo)
);

-- -----------------------------------------------------------------------------
-- Textos de los municipios (sustituyen a los provisionales)
-- -----------------------------------------------------------------------------
update public.municipios set
  descripcion = 'Calasparra se asienta en la vega del Segura, entre sierras y arrozales. Es tierra de arroz con denominación de origen, de un santuario excavado en la roca y de algunos de los tramos de río mejor conservados de la Región, como Cañaverosa y el cañón de Almadenes.',
  historia = array[
    'Durante siglos, Calasparra perteneció a la Orden de San Juan de Jerusalén. Sus vegas regadas por el Segura y el Argos permitieron un cultivo de arroz de montaña que dio fama al municipio.',
    'La villa fue entregada a la Orden de San Juan en 1289, que la trasladó desde la Villa Vieja, junto al castillo andalusí, hasta su emplazamiento actual. La orden la gobernó durante cerca de seis siglos.',
    'En 1986 el Arroz de Calasparra obtuvo la primera denominación de origen para arroz del mundo.'
  ],
  gastronomia = array[
    'Arroz de Calasparra, con denominación de origen.',
    'Arroz con conejo y caracoles, el plato de fiesta del Noroeste.'
  ],
  textos_revisados = false
where slug = 'calasparra';

update public.municipios set
  descripcion = 'Moratalla es el municipio más montañoso de la Región: aquí está Revolcadores, su techo, y aldeas a más de 1.300 metros. La villa sube en calles empinadas hasta su castillo, y en sus sierras se conservan abrigos con pinturas rupestres que son Patrimonio Mundial.',
  gastronomia = array[
    'Mazapán de Moratalla.',
    'Arroz con conejo y caracoles.',
    'Embutidos de la matanza tradicional.'
  ],
  textos_revisados = false
where slug = 'moratalla';

update public.municipios set
  descripcion = 'Cehegín se alza sobre una colina junto al río Argos. Su casco histórico, declarado Conjunto Histórico-Artístico, reúne iglesias, conventos y casas señoriales, y a pocos kilómetros están los restos de Begastri, ciudad romana y visigoda.',
  historia = array[
    'En el Cabezo de Roenas se asentó Begastri, ciudad ibérica, romana y visigoda. Sus obispos asistieron a los concilios de Toledo, y hoy es uno de los yacimientos más importantes del sureste.',
    'En la Edad Moderna, Cehegín creció en lo alto de la colina con casas señoriales y templos que hoy forman su conjunto histórico.',
    'En 1725 llegó desde Nápoles la imagen de la Virgen de las Maravillas, que se convirtió en patrona de la ciudad. En 2025 se celebró el tercer centenario de su llegada con un Año Jubilar.'
  ],
  gastronomia = array[
    'Aceite de oliva de la comarca.',
    'Embutidos artesanos.',
    'Vinos de la DOP Bullas, que también se elaboran en Cehegín.'
  ],
  textos_revisados = false
where slug = 'cehegin';

update public.municipios set
  descripcion = 'Bullas es la capital del vino del Noroeste. Entre viñedos de Monastrell, el pueblo guarda bodegas tradicionales, un Museo del Vino en una bodega del siglo XIX y parajes como el Salto del Usero.',
  historia = array[
    'En la zona se cultiva vid desde la Antigüedad, y las bodegas tradicionales formaban parte de muchas casas del pueblo.',
    'Bullas dependió de Cehegín hasta el siglo XVII. Tras años de pleitos, el 19 de diciembre de 1689 un decreto de Carlos II le concedió el título de villa independiente.',
    'La Denominación de Origen Bullas protege desde los años noventa los vinos de la zona, hechos sobre todo con uva Monastrell.'
  ],
  gastronomia = array[
    'Vinos de la DOP Bullas, de uva Monastrell.',
    'Arroz con conejo y caracoles.'
  ],
  textos_revisados = false
where slug = 'bullas';

commit;
