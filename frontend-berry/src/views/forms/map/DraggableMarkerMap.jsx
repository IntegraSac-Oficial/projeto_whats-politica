import { useState, useRef, useMemo } from 'react';

import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';

// Fix default marker icon for Leaflet + bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// ==============================|| LEAFLET - DRAGGABLE MARKER MAP ||============================== //

function DraggableMarkerInner({ position, setPosition }) {
  const markerRef = useRef(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latlng = marker.getLatLng();
          setPosition({ latitude: latlng.lat, longitude: latlng.lng });
        }
      }
    }),
    [setPosition]
  );

  return <Marker draggable={true} eventHandlers={eventHandlers} position={[position.latitude, position.longitude]} ref={markerRef} />;
}

export default function DraggableMarker() {
  const [marker, setMarker] = useState({ latitude: 21.2335611, longitude: 72.8636084 });

  return (
    <MapContainer center={[marker.latitude, marker.longitude]} zoom={4} style={{ height: '100%', width: '100%' }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
      <DraggableMarkerInner position={marker} setPosition={setMarker} />
    </MapContainer>
  );
}
