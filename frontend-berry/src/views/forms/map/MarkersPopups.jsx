import PropTypes from 'prop-types';
import { useState } from 'react';

// material-ui
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// third party
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// project imports
import SubCard from 'ui-component/cards/SubCard';

// Fix default marker icon for Leaflet + bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// ==============================|| LEAFLET - MARKERS AND POPUP ||============================== //

export default function MarkersPopups({ data }) {
  const [popupInfo, setPopupInfo] = useState(null);

  return (
    <MapContainer center={[20.59, 78.96]} zoom={3} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {data.map((city, index) => (
        <Marker
          key={`marker-${index}`}
          position={[city.latlng[0], city.latlng[1]]}
          eventHandlers={{
            click: () => setPopupInfo(city)
          }}
        />
      ))}

      {popupInfo && (
        <Popup position={[popupInfo.latlng[0], popupInfo.latlng[1]]} onClose={() => setPopupInfo(null)}>
          <SubCard title={popupInfo.name}>
            <Stack>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Typography variant="subtitle1">Capital:</Typography>
                <Typography variant="body1">{popupInfo.capital}</Typography>
              </Stack>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Typography variant="subtitle1">Timezones:</Typography>
                <Typography variant="body1">{popupInfo.timezones}</Typography>
              </Stack>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Typography variant="subtitle1">Lat:</Typography>
                <Typography variant="body1">{popupInfo.latlng[0]}</Typography>
              </Stack>
              <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                <Typography variant="subtitle1">Lng:</Typography>
                <Typography variant="body1">{popupInfo.latlng[1]}</Typography>
              </Stack>
            </Stack>
          </SubCard>
        </Popup>
      )}
    </MapContainer>
  );
}

MarkersPopups.propTypes = { data: PropTypes.array };
