import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { Marker as MarcadorLeaflet } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { icono } from '../MapaMunicipio';
import type { CategoriaLugar } from '../../types';

type Punto = [number, number];

/** Pulsar en el mapa coloca el lugar en ese punto. */
function AlPulsar({ onCambio }: { onCambio: (p: Punto) => void }) {
  useMapEvents({ click: (e) => onCambio([e.latlng.lat, e.latlng.lng]) });
  return null;
}

/**
 * El mapa se crea antes de que la ventana modal termine de abrirse y mide 0×0.
 * Cuando ya se ve, se le pide que vuelva a medirse.
 */
function AjustarTamano() {
  const map = useMap();
  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 50);
    return () => window.clearTimeout(id);
  }, [map]);
  return null;
}

/** Mapa para elegir dónde está un lugar: se pulsa o se arrastra el marcador. */
export function SelectorPosicion({
  centro,
  zoom,
  valor,
  categoria,
  onCambio,
}: {
  centro: Punto;
  zoom: number;
  valor: Punto | null;
  categoria: CategoriaLugar;
  onCambio: (p: Punto) => void;
}) {
  return (
    <MapContainer
      center={valor ?? centro}
      zoom={valor ? Math.max(zoom, 15) : zoom}
      className="admin-mapa"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AjustarTamano />
      <AlPulsar onCambio={onCambio} />
      {valor && (
        <Marker
          position={valor}
          icon={icono(categoria)}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const p = (e.target as MarcadorLeaflet).getLatLng();
              onCambio([p.lat, p.lng]);
            },
          }}
        />
      )}
    </MapContainer>
  );
}
