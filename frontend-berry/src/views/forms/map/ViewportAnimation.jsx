import { useState } from 'react';

// material-ui
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';

// third party
import { MapContainer, TileLayer, ZoomControl, ScaleControl, useMap } from 'react-leaflet';

// project imports
import ControlPanel from 'ui-component/third-party/map/ControlPanel';

const locations = {
  india: [20.5937, 78.9629],
  russia: [61.524, 105.3188],
  canada: [56.1304, -106.3468],
  america: [39.8283, -98.5795],
  australia: [-25.2744, 133.7751],
  africa: [1.9579, 21.7587],
  china: [35.8617, 104.1954]
};

// ==============================|| LEAFLET - VIEWPORT ANIMATION ||============================== //

function FlyToHandler({ target }) {
  const map = useMap();

  if (target) {
    map.flyTo(target, 4, {
      duration: 2
    });
  }

  return null;
}

export default function ViewportAnimation() {
  const [flyTarget, setFlyTarget] = useState(null);

  const handleChange = (event) => {
    const city = event.target.value;
    const coords = locations[city];
    if (!coords) return;
    setFlyTarget(coords);
  };

  return (
    <>
      <ControlPanel>
        <RadioGroup onChange={handleChange}>
          {Object.keys(locations).map((item) => (
            <FormControlLabel
              key={item}
              value={item}
              control={<Radio size="small" />}
              label={item}
              sx={{ textTransform: 'capitalize' }}
            />
          ))}
        </RadioGroup>
      </ControlPanel>

      <MapContainer center={[20.5937, 78.9629]} zoom={2} zoomControl={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ZoomControl position="topleft" />
        <ScaleControl position="bottomleft" />
        <FlyToHandler target={flyTarget} />
      </MapContainer>
    </>
  );
}
