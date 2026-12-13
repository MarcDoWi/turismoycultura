import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { CategoriaLugar, Lugar } from '../types';

export const nombresCategoria: Record<CategoriaLugar, string> = {
  patrimonio: 'Patrimonio',
  religioso: 'Religioso',
  naturaleza: 'Naturaleza',
  museo: 'Museo',
  arqueologia: 'Arqueología',
  gastronomia: 'Gastronomía',
};

// Marcadores dibujados con CSS: evita el problema de rutas de las imágenes
// por defecto de Leaflet con Vite y encaja con la paleta de la web.
const iconos = new Map<CategoriaLugar, L.DivIcon>();
export function icono(categoria: CategoriaLugar) {
  let i = iconos.get(categoria);
  if (!i) {
    i = L.divIcon({
      className: `marcador marcador-${categoria}`,
      html: '<span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 26],
      popupAnchor: [0, -24],
    });
    iconos.set(categoria, i);
  }
  return i;
}

/** Cuánto se puede ver más allá del lugar más exterior del municipio, en km. */
const MARGEN_KM = 2;
const KM_POR_GRADO_LATITUD = 111.32;

/** Zona que se puede ver: todos los lugares del municipio más un margen fijo. */
function limitesDe(centro: [number, number], lugares: Lugar[]): L.LatLngBounds {
  const base = L.latLngBounds([centro, ...lugares.map((l) => l.coordenadas)]);
  const dLat = MARGEN_KM / KM_POR_GRADO_LATITUD;
  // Un grado de longitud mide menos cuanto más al norte: se corrige con el coseno de la latitud.
  const dLng = MARGEN_KM / (KM_POR_GRADO_LATITUD * Math.cos((base.getCenter().lat * Math.PI) / 180));
  return L.latLngBounds(
    [base.getSouth() - dLat, base.getWest() - dLng],
    [base.getNorth() + dLat, base.getEast() + dLng],
  );
}

/**
 * Encuadra los lugares y encierra el mapa en el municipio y sus alrededores:
 * no se puede arrastrar fuera de la zona ni alejar el zoom hasta ver más de ella.
 */
function Limites({ centro, lugares }: { centro: [number, number]; lugares: Lugar[] }) {
  const map = useMap();
  useEffect(() => {
    const limites = limitesDe(centro, lugares);
    // Zoom mínimo: el más alejado en el que la vista sigue cabiendo dentro de los límites.
    // Se recalcula si cambia el tamaño del mapa (giro del móvil, ventana...).
    const ajustarZoomMinimo = () => map.setMinZoom(map.getBoundsZoom(limites, true));

    map.setMaxBounds(limites);
    ajustarZoomMinimo();
    if (lugares.length > 1) {
      map.fitBounds(L.latLngBounds(lugares.map((l) => l.coordenadas)), { padding: [40, 40] });
    }
    map.on('resize', ajustarZoomMinimo);
    return () => {
      map.off('resize', ajustarZoomMinimo);
    };
  }, [map, centro, lugares]);
  return null;
}

/** Cuando se elige un lugar desde la lista, vuela hasta él y abre su ficha. */
function Seleccion({ lugar, marcadores }: { lugar: Lugar | null; marcadores: Map<string, L.Marker> }) {
  const map = useMap();
  useEffect(() => {
    if (!lugar) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zoom = Math.max(map.getZoom(), 15);
    if (reducido) map.setView(lugar.coordenadas, zoom);
    else map.flyTo(lugar.coordenadas, zoom, { duration: 0.8 });
    marcadores.get(lugar.id)?.openPopup();
  }, [lugar, map, marcadores]);
  return null;
}

interface Props {
  centro: [number, number];
  zoom: number;
  lugares: Lugar[];
  seleccionado: Lugar | null;
  onSeleccionar: (id: string) => void;
}

export function MapaMunicipio({ centro, zoom, lugares, seleccionado, onSeleccionar }: Props) {
  const marcadores = useRef(new Map<string, L.Marker>());

  return (
    <MapContainer
      center={centro}
      zoom={zoom}
      scrollWheelZoom={false}
      maxBoundsViscosity={1} // tope duro: no deja ni "estirar" el mapa fuera de los límites
      className="mapa-municipio"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Limites centro={centro} lugares={lugares} />
      <Seleccion lugar={seleccionado} marcadores={marcadores.current} />
      {lugares.map((lugar) => (
        <Marker
          key={lugar.id}
          position={lugar.coordenadas}
          icon={icono(lugar.categoria)}
          title={lugar.nombre}
          ref={(m) => {
            if (m) marcadores.current.set(lugar.id, m);
            else marcadores.current.delete(lugar.id);
          }}
          eventHandlers={{ click: () => onSeleccionar(lugar.id) }}
        >
          <Popup>
            <strong className="popup-titulo">{lugar.nombre}</strong>
            <span className="popup-categoria">{nombresCategoria[lugar.categoria]}</span>
            <p>{lugar.descripcion}</p>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
