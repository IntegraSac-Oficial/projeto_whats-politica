import { useState, useEffect } from 'react';

// material-ui
import Checkbox from '@mui/material/Checkbox';
import ControlPanel from 'ui-component/third-party/map/ControlPanel';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Box from '@mui/material/Box';

// third party
import { MapContainer, TileLayer, ZoomControl, ScaleControl, useMap } from 'react-leaflet';

const interactionList = [
  { key: 'dragging', label: 'Drag Pan' },
  { key: 'scrollWheelZoom', label: 'Scroll Zoom' },
  { key: 'boxZoom', label: 'Box Zoom' },
  { key: 'doubleClickZoom', label: 'Double Click Zoom' },
  { key: 'touchZoom', label: 'Touch Zoom' },
  { key: 'keyboard', label: 'Keyboard Navigation' }
];

// ==============================|| LEAFLET - INTERACTION ||============================== //

function InteractionHandler({ interactions }) {
  const map = useMap();

  useEffect(() => {
    interactionList.forEach(({ key }) => {
      const handler = map[key];
      if (handler) {
        if (interactions[key]) {
          handler.enable();
        } else {
          handler.disable();
        }
      }
    });
  }, [map, interactions]);

  return null;
}

export default function InteractionMap() {
  const [interactions, setInteractions] = useState(Object.fromEntries(interactionList.map((i) => [i.key, true])));

  const toggle = (key) => {
    setInteractions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Box sx={{ height: 1 }}>
      <MapContainer center={[21.1, 72.8]} zoom={4} zoomControl={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ZoomControl position="topleft" />
        <ScaleControl position="bottomleft" />
        <InteractionHandler interactions={interactions} />
      </MapContainer>

      <ControlPanel>
        <FormGroup>
          {interactionList.map((item) => (
            <FormControlLabel
              key={item.key}
              control={<Checkbox checked={interactions[item.key]} onChange={() => toggle(item.key)} />}
              label={item.label}
            />
          ))}
        </FormGroup>
      </ControlPanel>
    </Box>
  );
}
