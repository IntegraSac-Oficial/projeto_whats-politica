// third party
import { MapContainer, TileLayer, ZoomControl, ScaleControl } from 'react-leaflet';

// ==============================|| LEAFLET - REGIONAL MAP ||============================== //

export default function RegionalMap() {
  return (
    <MapContainer center={[21.2335611, 72.8636084]} zoom={1} zoomControl={false} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ZoomControl position="topleft" />
      <ScaleControl position="bottomleft" />
    </MapContainer>
  );
}
