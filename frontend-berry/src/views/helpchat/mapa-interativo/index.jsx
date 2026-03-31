import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import { enqueueSnackbar } from 'notistack';
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import { IconFilter, IconSettings, IconMaximize, IconMinimize, IconMapPin, IconUsers, IconHeadset, IconUrgent, IconFileDescription, IconCalendarEvent, IconStack2, IconPencil, IconX, IconFlame, IconMapPinFilled, IconChartBar, IconEye, IconTarget, IconCalendar, IconFileSpreadsheet, IconList } from '@tabler/icons-react';
import buffer from '@turf/buffer';
import { union } from '@turf/union';
import { difference } from '@turf/difference';
import { bbox } from '@turf/bbox';
import bboxPolygon from '@turf/bbox-polygon';
import { featureCollection, point } from '@turf/helpers';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import centroid from '@turf/centroid';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw';
import 'leaflet-draw/dist/leaflet.draw.css';
import 'leaflet.heat';

const DEFAULT_CENTER = [-15.78, -47.93];
const DEFAULT_ZOOM = 5;
const BLIND_ZONE_BUFFER_RADIUS_KM = 0.5;
const PIPELINE_STAGES = [{ label: 'Novo Contato', color: '#9e9e9e' }, { label: 'Primeiro Contato', color: '#2196f3' }, { label: 'Em Relacionamento', color: '#1976d2' }, { label: 'Engajado', color: '#ff9800' }, { label: 'Conquistado', color: '#4caf50' }, { label: 'Fidelizado', color: '#9c27b0' }];
const LAYER_DEFINITIONS = [
  { id: 'contacts', label: 'Contatos', icon: IconUsers, defaultOn: true },
  { id: 'atendimentos', label: 'Atendimentos', icon: IconHeadset, defaultOn: false },
  { id: 'eventos', label: 'Eventos/Agenda', icon: IconCalendar, defaultOn: false },
  { id: 'influencia', label: 'Raio de Influência', icon: IconTarget, defaultOn: false },
  { id: 'zonasCegas', label: 'Zonas Cegas', icon: IconEye, defaultOn: false },
  { id: 'metasZona', label: 'Metas por Zona', icon: IconTarget, defaultOn: false },
  { id: 'heatmap', label: 'Mapa de Calor', icon: IconFlame, defaultOn: false },
  { id: 'zonasEleitorais', label: 'Zonas Eleitorais', icon: IconMapPinFilled, defaultOn: false },
  { id: 'proposicoes', label: 'Proposições', icon: IconFileDescription, defaultOn: false }
];
const PRIORITY_LEVELS = [{ label: 'Baixa', color: '#4caf50' }, { label: 'Média', color: '#2196f3' }, { label: 'Alta', color: '#ff9800' }, { label: 'Urgente', color: '#f44336' }];
const COVERAGE_LEVELS = [{ label: '> 100% (meta atingida)', color: '#4caf50' }, { label: '75-99%', color: '#2196f3' }, { label: '50-74%', color: '#ff9800' }, { label: '25-49%', color: '#ffb74d' }, { label: '< 25% (crítico)', color: '#ef5350' }];
const PROPOSICAO_CATEGORIES = [{ label: 'Saúde', color: '#4caf50' }, { label: 'Educação', color: '#2196f3' }, { label: 'Infraestrutura', color: '#ff9800' }, { label: 'Social', color: '#e91e63' }, { label: 'Outros', color: '#9e9e9e' }];
const STATE_COORDS = { SP: [-23.55, -46.63], RJ: [-22.91, -43.17], MG: [-19.92, -43.94], BA: [-12.97, -38.51], PR: [-25.43, -49.27], RS: [-30.03, -51.23], PE: [-8.05, -34.87], CE: [-3.72, -38.52], PA: [-1.46, -48.50], GO: [-16.68, -49.25], SC: [-27.59, -48.55], ES: [-20.32, -40.34], MT: [-15.60, -56.10], MS: [-20.44, -54.65], DF: [-15.78, -47.93] };
const MUNICIPAL_ROLES = ['Vereador', 'Prefeito', 'Vice-Prefeito'];
const tagMatchesType = (tag, type) => tag?.name?.toLowerCase().includes(type);
const generateContactsCSV = (list) => {
  const rows = [['Nome', 'Telefone', 'Email', 'Bairro', 'Tags'].join(';')];
  list.forEach(c => { const tags = (c.tags || []).map(t => t.name).join(', '); rows.push([`"${(c.name || '').replace(/"/g, '""')}"`, `"${c.number || ''}"`, `"${c.email || ''}"`, `"${c.neighborhood || ''}"`, `"${tags}"`].join(';')); });
  return '\uFEFF' + rows.join('\n');
};

const KpiCard = ({ title, value, color, icon: Icon, loading: ld }) => {
  const theme = useTheme();
  return (
    <Card sx={{ borderRadius: 2, overflow: 'hidden', boxShadow: theme.shadows[2], transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-2px)' } }}>
      <Box sx={{ bgcolor: color, px: 1.5, py: 0.75, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="caption" sx={{ color: '#fff', fontWeight: 600, fontSize: '0.75rem' }}>{title}</Typography>
        <Icon size={16} color="#fff" />
      </Box>
      <Box sx={{ px: 1.5, py: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {ld ? <CircularProgress size={20} /> : <Typography variant="h4" sx={{ fontWeight: 700 }}>{value}</Typography>}
      </Box>
    </Card>
  );
};
const LegendDot = ({ color, label }) => (<Stack direction="row" spacing={1} alignItems="center"><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} /><Typography variant="caption" sx={{ fontSize: '0.75rem' }}>{label}</Typography></Stack>);
const LegendSquare = ({ color, label }) => (<Stack direction="row" spacing={1} alignItems="center"><Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: color, flexShrink: 0 }} /><Typography variant="caption" sx={{ fontSize: '0.75rem' }}>{label}</Typography></Stack>);

function LayersPanel({ open, onClose, layers, onToggle, raioColor, onRaioColorChange, raioKm, onRaioKmChange }) {
  const theme = useTheme();
  if (!open) return null;
  return (
    <Box sx={{ position: 'absolute', top: 50, right: 16, zIndex: 1100, width: 280, bgcolor: 'background.paper', borderRadius: 2, boxShadow: theme.shadows[8], maxHeight: 600, overflowY: 'auto' }}>
      <Box sx={{ px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1} alignItems="center"><IconStack2 size={18} /><Typography variant="subtitle1" fontWeight={600}>Camadas do Mapa</Typography></Stack>
        <IconButton size="small" onClick={onClose}><IconX size={16} /></IconButton>
      </Box>
      <Divider />
      <Box sx={{ px: 1, py: 1 }}>
        {LAYER_DEFINITIONS.map(def => { const Ic = def.icon; return (
          <Box key={def.id}>
            <FormControlLabel control={<Checkbox checked={!!layers[def.id]} onChange={() => onToggle(def.id)} size="small" />}
              label={<Stack direction="row" spacing={1} alignItems="center"><Ic size={16} /><Typography variant="body2">{def.label}</Typography></Stack>}
              sx={{ display: 'flex', mx: 0, py: 0.3 }} />
            {/* Controles do Raio de Influência */}
            {def.id === 'influencia' && layers.influencia && (
              <Box sx={{ pl: 4, pr: 1, pb: 1.5, pt: 0.5 }}>
                <Stack spacing={1.5}>
                  <Box>
                    <Typography variant="caption" color="textSecondary" sx={{ mb: 0.5, display: 'block' }}>Cor do raio</Typography>
                    <Stack direction="row" spacing={0.5} flexWrap="wrap">
                      {['#4caf50','#2196f3','#ff9800','#f44336','#9c27b0','#00bcd4','#ff5722','#607d8b'].map(c => (
                        <Box key={c} onClick={() => onRaioColorChange(c)} sx={{
                          width: 24, height: 24, borderRadius: '50%', bgcolor: c, cursor: 'pointer',
                          border: raioColor === c ? '3px solid' : '2px solid transparent',
                          borderColor: raioColor === c ? 'text.primary' : 'transparent',
                          transition: 'all 0.15s', '&:hover': { transform: 'scale(1.2)' }
                        }} />
                      ))}
                    </Stack>
                  </Box>
                  <Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" color="textSecondary">Raio: {raioKm} km</Typography>
                    </Stack>
                    <input type="range" min="0.2" max="5" step="0.1" value={raioKm}
                      onChange={(e) => onRaioKmChange(parseFloat(e.target.value))}
                      style={{ width: '100%', accentColor: raioColor, cursor: 'pointer' }} />
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem' }}>200m</Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem' }}>5km</Typography>
                    </Stack>
                  </Box>
                </Stack>
              </Box>
            )}
          </Box>
        ); })}
      </Box>
    </Box>
  );
}

// ==============================|| MAPA INTERATIVO PAGE ||============================== //

export default function MapaInterativoPage() {
  const theme = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupsRef = useRef({});
  const drawnItemsRef = useRef(null);
  const drawControlRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawnArea, setDrawnArea] = useState(null);
  const [contactsInArea, setContactsInArea] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState([]);
  const [bairroFilter, setBairroFilter] = useState('');
  const [onlyDonors, setOnlyDonors] = useState(false);
  const [onlySupporters, setOnlySupporters] = useState(false);
  const [onlyUndecided, setOnlyUndecided] = useState(false);
  const [votoFilter, setVotoFilter] = useState('');
  const [filterLoading, setFilterLoading] = useState(false);
  const [pipelineStages, setPipelineStages] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [zoneGoals, setZoneGoals] = useState([]);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [listName, setListName] = useState('');
  const [creatingList, setCreatingList] = useState(false);
  const [areaOfOperation, setAreaOfOperation] = useState(null);

  const [layers, setLayers] = useState(() => { const init = {}; LAYER_DEFINITIONS.forEach(d => { init[d.id] = d.defaultOn; }); return init; });
  const toggleLayer = useCallback((id) => setLayers(prev => ({ ...prev, [id]: !prev[id] })), []);

  // Raio de Influência settings
  const [raioColor, setRaioColor] = useState('#4caf50');
  const [raioKm, setRaioKm] = useState(1);

  const kpis = useMemo(() => {
    const total = contacts.length;
    const liderancas = contacts.filter(c => c.pipelineStage?.name === 'Fidelizado' || c.pipelineStage?.name === 'Conquistado').length;
    const atendimentos = contacts.filter(c => c.tags?.some(t => tagMatchesType(t, 'atendimento'))).length;
    const urgentes = contacts.filter(c => c.tags?.some(t => tagMatchesType(t, 'urgente'))).length;
    const proposicoes = contacts.filter(c => c.tags?.some(t => tagMatchesType(t, 'proposição') || tagMatchesType(t, 'proposicao'))).length;
    const eventos = contacts.filter(c => c.tags?.some(t => tagMatchesType(t, 'evento'))).length;
    return { total, liderancas, atendimentos, urgentes, proposicoes, eventos };
  }, [contacts]);

  // Lista de bairros únicos para filtro
  const availableBairros = useMemo(() => {
    return [...new Set(contacts.map(c => c.neighborhood).filter(Boolean))].sort();
  }, [contacts]);

  // Contagem de contatos filtrados
  const filteredCount = useMemo(() => {
    let filtered = contacts;
    if (statusFilter) filtered = filtered.filter(c => c.pipelineStage?.id === statusFilter);
    if (categoryFilter.length > 0) filtered = filtered.filter(c => c.tags?.some(t => categoryFilter.includes(t.id)));
    if (bairroFilter) filtered = filtered.filter(c => c.neighborhood === bairroFilter);
    if (onlyDonors) filtered = filtered.filter(c => c.tags?.some(t => tagMatchesType(t, 'doador') || tagMatchesType(t, 'doação')));
    if (onlySupporters) filtered = filtered.filter(c => c.pipelineStage?.name === 'Fidelizado' || c.pipelineStage?.name === 'Conquistado');
    if (onlyUndecided) filtered = filtered.filter(c => !c.pipelineStage || c.pipelineStage?.name === 'Novo' || c.pipelineStage?.name === 'Contato');
    if (votoFilter) filtered = filtered.filter(c => c.voto === votoFilter);
    return filtered.length;
  }, [contacts, statusFilter, categoryFilter, bairroFilter, onlyDonors, onlySupporters, onlyUndecided, votoFilter]);

  const getLayerGroup = useCallback((name) => { if (!layerGroupsRef.current[name]) layerGroupsRef.current[name] = L.layerGroup(); return layerGroupsRef.current[name]; }, []);
  const clearLayerGroup = useCallback((name) => { if (layerGroupsRef.current[name]) { layerGroupsRef.current[name].clearLayers(); layerGroupsRef.current[name].remove(); } }, []);

  const createPinIcon = useCallback((color) => L.divIcon({ className: '', html: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="36" viewBox="0 0 24 36"><path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="${color}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="12" r="5" fill="#fff"/></svg>`, iconSize: [24, 36], iconAnchor: [12, 36], popupAnchor: [0, -36] }), []);

  const buildPopupHtml = useCallback((contact) => {
    const initials = (contact.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const sc = contact.pipelineStage?.color || '#9e9e9e';
    const sn = contact.pipelineStage?.name || '';
    const tagsH = (contact.tags || []).map(t => `<span style="display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px;color:${t.color || '#666'};background:${t.color ? t.color + '18' : '#f0f0f0'};border:1px solid ${t.color || '#ddd'};margin-right:4px;">${t.name}</span>`).join('');
    
    // Formatar número para WhatsApp (remover caracteres especiais)
    const cleanNumber = contact.number ? contact.number.replace(/\D/g, '') : '';
    const hasWhatsApp = cleanNumber.length >= 10; // Número válido para WhatsApp
    
    // Botão do WhatsApp
    const whatsappButton = hasWhatsApp ? `
      <a 
        href="https://wa.me/${cleanNumber}" 
        target="_blank"
        style="
          display:flex;
          align-items:center;
          justify-content:center;
          gap:8px;
          width:100%;
          padding:10px 0;
          border:2px solid #25D366;
          border-radius:10px;
          background:#25D366;
          color:#fff;
          font-size:14px;
          font-weight:700;
          text-decoration:none;
          margin-bottom:8px;
          transition:all 0.2s;
        "
        onmouseover="this.style.background='#128C7E'; this.style.borderColor='#128C7E';"
        onmouseout="this.style.background='#25D366'; this.style.borderColor='#25D366';"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        Abrir WhatsApp
      </a>
    ` : '';
    
    return `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;min-width:230px;padding:6px 2px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
          <div style="width:48px;height:48px;border-radius:50%;background:${sc};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:17px;flex-shrink:0;">
            ${initials}
          </div>
          <div style="font-size:16px;font-weight:700;color:#111;">
            ${contact.name || 'Sem nome'}
          </div>
        </div>
        ${sn || tagsH ? `
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;">
            ${sn ? `<span style="display:inline-block;padding:3px 12px;border-radius:14px;font-size:12px;color:${sc};background:${sc}15;border:1px solid ${sc}40;font-weight:600;">${sn}</span>` : ''}
            ${tagsH}
          </div>
        ` : ''}
        ${contact.number ? `
          <div style="margin-bottom:6px;font-size:14px;color:#555;display:flex;align-items:center;gap:6px;">
            📞 <span style="font-weight:500;">${contact.number}</span>
          </div>
        ` : ''}
        ${contact.email ? `
          <div style="margin-bottom:12px;font-size:14px;color:#555;display:flex;align-items:center;gap:6px;">
            ✉️ <span style="font-weight:500;">${contact.email}</span>
          </div>
        ` : ''}
        ${whatsappButton}
        <button 
          onclick="window.__mapContactDetail(${contact.id})" 
          style="
            width:100%;
            padding:10px 0;
            border:2px solid #3F51B5;
            border-radius:10px;
            background:#3F51B5;
            color:#fff;
            font-size:14px;
            font-weight:700;
            cursor:pointer;
            transition:all 0.2s;
          "
          onmouseover="this.style.background='#303F9F'; this.style.borderColor='#303F9F';"
          onmouseout="this.style.background='#3F51B5'; this.style.borderColor='#3F51B5';"
        >
          Ver detalhes
        </button>
      </div>
    `;
  }, []);

  // ==============================|| DATA FETCHING ||============================== //

  const fetchMapData = useCallback(async (filters = {}) => {
    setFilterLoading(true); setLoading(true);
    try {
      const params = { limit: 1000, includeAll: 'true' };
      if (filters.pipelineStageId) params.pipelineStageId = filters.pipelineStageId;
      if (filters.tagIds?.length > 0) params.tagIds = JSON.stringify(filters.tagIds);
      
      let contactsList = [];
      
      // Buscar contatos com coordenadas
      try {
        const res = await api.get('/geo-kpis/map-contacts', { params });
        contactsList = res.data?.contacts || [];
        console.log(`Contatos com coordenadas: ${contactsList.length}`);
      } catch (err) {
        console.error('Erro ao buscar contatos com coordenadas:', err);
      }
      
      // Se não houver contatos com coordenadas, buscar TODOS os contatos
      // e tentar geocodificar por cidade/bairro para exibir no mapa
      if (contactsList.length === 0) {
        console.log('Nenhum contato com coordenadas. Buscando todos os contatos...');
        try {
          const res = await api.get('/contacts', { params: { searchParam: '', pageNumber: 1, limit: 1000 } });
          const allContacts = res.data?.contacts || [];
          console.log(`Total de contatos no sistema: ${allContacts.length}`);
          
          // Adicionar contatos que já têm coordenadas
          const withCoords = allContacts.filter(c => c.latitude && c.longitude);
          contactsList.push(...withCoords);
          console.log(`Contatos com coordenadas: ${withCoords.length}`);
          
          // Para contatos sem coordenadas, tentar geocodificar por cidade
          const withoutCoords = allContacts.filter(c => (!c.latitude || !c.longitude) && (c.cep || c.city || c.neighborhood || c.street));
          console.log(`Contatos sem coordenadas mas com endereço: ${withoutCoords.length}`);
          
          if (withoutCoords.length > 0) {
            const cityCache = {};
            let geocodedCount = 0;
            
            for (const c of withoutCoords.slice(0, 50)) { // Limitar a 50 para não demorar muito
              const cityKey = (c.city || c.neighborhood || '').trim();
              if (!cityKey) continue;
              
              if (!cityCache[cityKey]) {
                try {
                  const q = encodeURIComponent(cityKey + ', ' + (c.state || 'SP') + ', Brazil');
                  const resp = await fetch('https://nominatim.openstreetmap.org/search?q=' + q + '&format=json&limit=1');
                  const r = await resp.json();
                  if (r.length > 0) {
                    cityCache[cityKey] = { lat: parseFloat(r[0].lat), lng: parseFloat(r[0].lon) };
                  }
                  await new Promise(r => setTimeout(r, 1100)); // Nominatim rate limit
                } catch (err) {
                  console.error(`Erro ao geocodificar ${cityKey}:`, err);
                }
              }
              
              if (cityCache[cityKey]) {
                const offset = () => (Math.random() - 0.5) * 0.008;
                const lat = cityCache[cityKey].lat + offset();
                const lng = cityCache[cityKey].lng + offset();
                
                contactsList.push({ ...c, latitude: lat, longitude: lng });
                
                // Salvar coordenadas no banco em background
                api.put('/contacts/' + c.id + '/coordinates', { latitude: lat, longitude: lng }).catch(() => {});
                geocodedCount++;
              }
            }
            
            if (geocodedCount > 0) {
              console.log(`Geocodificados ${geocodedCount} contatos por cidade`);
              enqueueSnackbar(`${geocodedCount} contatos geocodificados e salvos`, { variant: 'success' });
            }
          }
        } catch (err) { 
          console.error('Erro ao buscar todos os contatos:', err); 
        }
      }
      
      console.log(`Total de contatos para exibir no mapa: ${contactsList.length}`);
      setContacts(contactsList);
    } catch (err) { 
      console.error('Erro geral em fetchMapData:', err); 
      enqueueSnackbar('Erro ao carregar dados do mapa', { variant: 'error' });
    }
    finally { setLoading(false); setFilterLoading(false); }
  }, []);

  const fetchFilterOptions = useCallback(async () => {
    try {
      const [stagesRes, tagsRes] = await Promise.all([api.get('/pipeline-stages/contacts-count'), api.get('/tags/list')]);
      setPipelineStages(Array.isArray(stagesRes.data) ? stagesRes.data : []);
      setAvailableTags(Array.isArray(tagsRes.data) ? tagsRes.data : (tagsRes.data?.tags || []));
    } catch (err) { console.error('Error fetching filter options:', err); }
  }, []);

  useEffect(() => { if (user?.id) fetchFilterOptions(); }, [user?.id, fetchFilterOptions]);

  // Carregar área de operação
  useEffect(() => {
    if (user?.id) {
      api.get('/geo-kpis/area-of-operation')
        .then(({ data }) => {
          setAreaOfOperation(data);
          console.log('Área de operação carregada:', data);
        })
        .catch(err => console.error('Erro ao carregar área de operação:', err));
    }
  }, [user?.id]);

  // Carregar dados do mapa ao montar o componente
  useEffect(() => { 
    if (user?.id) {
      console.log('Carregando dados do mapa...');
      fetchMapData(); 
    }
  }, [user?.id, fetchMapData]);

  const fetchZoneGoals = useCallback(async () => { try { const res = await api.get('/geo-kpis/zone-goals'); setZoneGoals(res.data || []); } catch { setZoneGoals([]); } }, []);
  useEffect(() => { if (user?.id && layers.metasZona) fetchZoneGoals(); }, [user?.id, layers.metasZona, fetchZoneGoals]);
  useEffect(() => { window.__mapContactDetail = (id) => navigate(`/helpchat/contacts/${id}/edit`); return () => { delete window.__mapContactDetail; }; }, [navigate]);

  // ==============================|| MAP INIT (LEAFLET) ||============================== //

  useEffect(() => {
    const map = L.map(mapContainerRef.current, { zoomControl: true, scrollWheelZoom: true }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map);
    mapRef.current = map;
    const drawnItems = new L.FeatureGroup(); map.addLayer(drawnItems); drawnItemsRef.current = drawnItems;
    const drawControl = new L.Control.Draw({ position: 'topright', draw: { polygon: { allowIntersection: false, shapeOptions: { color: '#3F51B5', weight: 2.5, fillColor: '#3F51B5', fillOpacity: 0.15 } }, polyline: false, rectangle: false, circle: false, circlemarker: false, marker: false }, edit: { featureGroup: drawnItems } });
    drawControlRef.current = drawControl;
    map.on(L.Draw.Event.CREATED, (e) => { drawnItems.clearLayers(); drawnItems.addLayer(e.layer); if (window.__filterContactsInPolygon) window.__filterContactsInPolygon(e.layer.toGeoJSON()); });
    
    // Auto-center baseado na configuração de área de operação
    (async () => {
      try {
        console.log('🗺️ Carregando configuração de área de operação...');
        const { data } = await api.get('/geo-kpis/area-of-operation');
        
        console.log('📍 Configuração recebida:', data);
        
        // Verificar se é cargo municipal (Vereador ou Prefeito)
        const isMunicipal = MUNICIPAL_ROLES.includes(data.politicalRole);
        console.log(`🏛️ Cargo municipal? ${isMunicipal ? 'SIM' : 'NÃO'} (${data.politicalRole})`);
        
        // PRIORIDADE 1: Se tiver cidade configurada (independente do cargo), centralizar na cidade
        if (data.operationCity && data.operationState) {
          console.log(`🎯 Tentando centralizar na cidade: ${data.operationCity}, ${data.operationState}`);
          
          try {
            const cityQuery = `${data.operationCity}, ${data.operationState}, Brazil`;
            console.log(`🔍 Buscando coordenadas para: "${cityQuery}"`);
            
            const query = encodeURIComponent(cityQuery);
            const response = await fetch(
              `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
              {
                headers: {
                  'User-Agent': 'HelpChats-CRM/1.0 (map-interface)'
                },
                timeout: 10000
              }
            );
            
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const results = await response.json();
            console.log(`📡 Resposta Nominatim:`, results);
            
            if (results && results.length > 0) {
              const lat = parseFloat(results[0].lat);
              const lon = parseFloat(results[0].lon);
              
              console.log(`✅ SUCESSO! Cidade encontrada:`);
              console.log(`   � Coordenadas: (${lat}, ${lon})`);
              console.log(`   🔍 Zoom: 13 (nível municipal)`);
              console.log(`   📌 Display name: ${results[0].display_name}`);
              
              // Centralizar no município com zoom apropriado (13 = cidade completa)
              map.setView([lat, lon], 13);
              
              // Adicionar animação suave
              setTimeout(() => {
                map.flyTo([lat, lon], 13, {
                  duration: 1.5,
                  easeLinearity: 0.25
                });
              }, 100);
              
              enqueueSnackbar(`Mapa centralizado em ${data.operationCity}, ${data.operationState}`, { 
                variant: 'success',
                autoHideDuration: 3000
              });
              
              console.log(`✨ Mapa centralizado com sucesso!`);
              return; // IMPORTANTE: Retornar aqui para não executar o fallback
            } else {
              console.warn(`⚠️ Nenhum resultado encontrado para: ${data.operationCity}`);
              console.warn(`   Tentando fallback para o estado...`);
            }
          } catch (err) {
            console.error('❌ Erro ao geocodificar cidade:', err);
            console.error('   Detalhes:', err.message);
            console.warn('   Tentando fallback para o estado...');
          }
        } else {
          console.log(`ℹ️ Cidade não configurada. Cidade: "${data.operationCity}", Estado: "${data.operationState}"`);
        }
        
        // PRIORIDADE 2 (Fallback): Se tiver estado configurado, centralizar no estado
        if (data.operationState) {
          const stateCoords = STATE_COORDS[data.operationState];
          
          if (stateCoords) {
            const zoom = isMunicipal ? 10 : 7; // Zoom menor para cargos estaduais
            console.log(`📍 Centralizando no estado: ${data.operationState} (zoom: ${zoom})`);
            console.log(`   Coordenadas: (${stateCoords[0]}, ${stateCoords[1]})`);
            
            map.setView(stateCoords, zoom);
            
            setTimeout(() => {
              map.flyTo(stateCoords, zoom, {
                duration: 1.5,
                easeLinearity: 0.25
              });
            }, 100);
            
            enqueueSnackbar(`Mapa centralizado no estado de ${data.operationState}`, { 
              variant: 'info',
              autoHideDuration: 3000
            });
          } else {
            console.warn(`⚠️ Coordenadas não encontradas para o estado: ${data.operationState}`);
          }
        } else {
          console.log('ℹ️ Nenhuma área de operação configurada, usando centro padrão');
        }
      } catch (err) {
        console.error('❌ Erro ao carregar área de operação:', err);
        console.error('   Detalhes:', err.message);
        console.log('ℹ️ Usando centro padrão do mapa');
      }
    })();
    
    setLoading(false);
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  // ==============================|| MARKERS ||============================== //

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    clearLayerGroup('contacts'); clearLayerGroup('atendimentos'); clearLayerGroup('eventos'); clearLayerGroup('proposicoes'); clearLayerGroup('zonasEleitorais');
    const gc = contacts.filter(c => !isNaN(parseFloat(c.latitude)) && !isNaN(parseFloat(c.longitude)));
    const addM = (contact, color, lgName) => { const lat = parseFloat(contact.latitude); const lng = parseFloat(contact.longitude); const m = L.marker([lat, lng], { icon: createPinIcon(color) }); m.bindPopup(buildPopupHtml(contact), { maxWidth: 300, closeButton: true }); getLayerGroup(lgName).addLayer(m); };
    if (layers.contacts) { gc.forEach(c => addM(c, c.pipelineStage?.color || '#4254cb', 'contacts')); getLayerGroup('contacts').addTo(map); }
    if (layers.atendimentos) { gc.filter(c => c.tags?.some(t => tagMatchesType(t, 'atendimento'))).forEach(c => addM(c, '#2196f3', 'atendimentos')); getLayerGroup('atendimentos').addTo(map); }
    if (layers.eventos) { gc.filter(c => c.tags?.some(t => tagMatchesType(t, 'evento'))).forEach(c => addM(c, '#9c27b0', 'eventos')); getLayerGroup('eventos').addTo(map); }
    if (layers.proposicoes) { gc.filter(c => c.tags?.some(t => tagMatchesType(t, 'proposicao') || tagMatchesType(t, 'proposição'))).forEach(c => addM(c, '#ff9800', 'proposicoes')); getLayerGroup('proposicoes').addTo(map); }
  }, [contacts, layers.contacts, layers.atendimentos, layers.eventos, layers.proposicoes, buildPopupHtml, createPinIcon, getLayerGroup, clearLayerGroup]);

  // ==============================|| VOTING LOCATIONS LAYER ||============================== //

  useEffect(() => {
    const map = mapRef.current; if (!map) return;
    clearLayerGroup('zonasEleitorais');
    if (!layers.zonasEleitorais) return;

    console.log('🗳️ Carregando locais de votação...');

    // Buscar locais de votação da API
    (async () => {
      try {
        // Obter bounds do mapa visível para passar como bbox
        const bounds = map.getBounds();
        const bbox = {
          west: bounds.getWest(),
          south: bounds.getSouth(),
          east: bounds.getEast(),
          north: bounds.getNorth()
        };

        console.log('📦 BBox do mapa:', bbox);

        const { data } = await api.get('/geo-kpis/voting-locations/geojson', {
          params: bbox
        });
        console.log(`📍 Locais de votação encontrados: ${data?.features?.length || 0}`);

        if (!data || !data.features || data.features.length === 0) {
          console.warn('⚠️ Nenhum local de votação encontrado');
          enqueueSnackbar('Nenhum local de votação cadastrado. Configure em "Locais de Votação".', { 
            variant: 'warning',
            autoHideDuration: 5000
          });
          return;
        }

        const lg = getLayerGroup('zonasEleitorais');

        // Ícone personalizado para locais de votação (urna)
        const votingIcon = L.divIcon({ 
          className: '', 
          html: `
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="30" viewBox="0 0 24 36">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="#e53935" stroke="#fff" stroke-width="1.5"/>
              <circle cx="12" cy="12" r="5" fill="#fff"/>
              <text x="12" y="15" text-anchor="middle" font-size="10" font-weight="bold" fill="#e53935">🗳️</text>
            </svg>
          `, 
          iconSize: [24, 30], 
          iconAnchor: [12, 30],
          popupAnchor: [0, -30]
        });

        // Adicionar marcadores para cada local de votação
        data.features.forEach(feature => {
          const coords = feature.geometry.coordinates;
          const props = feature.properties;

          if (coords && coords.length === 2) {
            const [lng, lat] = coords;

            // Criar popup com informações do local
            const popupContent = `
              <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;min-width:200px;padding:8px;">
                <div style="font-size:16px;font-weight:700;color:#e53935;margin-bottom:8px;display:flex;align-items:center;gap:6px;">
                  🗳️ ${props.localNome || 'Local de Votação'}
                </div>
                ${props.zonaNumero ? `
                  <div style="margin-bottom:4px;font-size:13px;color:#555;">
                    <strong>Zona:</strong> ${props.zonaNumero}
                  </div>
                ` : ''}
                ${props.secao ? `
                  <div style="margin-bottom:4px;font-size:13px;color:#555;">
                    <strong>Seção:</strong> ${props.secao}
                  </div>
                ` : ''}
                ${props.endereco ? `
                  <div style="margin-bottom:4px;font-size:13px;color:#555;">
                    <strong>Endereço:</strong> ${props.endereco}
                  </div>
                ` : ''}
                ${props.bairro ? `
                  <div style="margin-bottom:4px;font-size:13px;color:#555;">
                    <strong>Bairro:</strong> ${props.bairro}
                  </div>
                ` : ''}
                ${props.municipio ? `
                  <div style="margin-bottom:4px;font-size:13px;color:#555;">
                    <strong>Município:</strong> ${props.municipio}/${props.uf || ''}
                  </div>
                ` : ''}
              </div>
            `;

            const marker = L.marker([lat, lng], { icon: votingIcon });
            marker.bindPopup(popupContent, { maxWidth: 300, closeButton: true });
            lg.addLayer(marker);
          }
        });

        lg.addTo(map);
        console.log(`✅ ${data.features.length} locais de votação adicionados ao mapa`);
        enqueueSnackbar(`${data.features.length} locais de votação carregados`, { 
          variant: 'success',
          autoHideDuration: 3000
        });

      } catch (err) {
        console.error('❌ Erro ao carregar locais de votação:', err);
        enqueueSnackbar('Erro ao carregar locais de votação', { variant: 'error' });
      }
    })();

  }, [layers.zonasEleitorais, getLayerGroup, clearLayerGroup]);

  // ==============================|| INFLUENCE LAYER ||============================== //

  useEffect(() => {
    const map = mapRef.current; if (!map) return; clearLayerGroup('influencia'); if (!layers.influencia) return;
    const gc = contacts.filter(c => !isNaN(parseFloat(c.latitude)) && !isNaN(parseFloat(c.longitude)));
    const leaders = gc.filter(c => c.pipelineStage?.name === 'Fidelizado' || c.pipelineStage?.name === 'Conquistado' || c.functionRole === 'Líder' || c.worksForPolitician === true);
    if (leaders.length === 0) return;
    const lg = getLayerGroup('influencia');
    leaders.forEach(c => { const buf = buffer(point([parseFloat(c.longitude), parseFloat(c.latitude)]), raioKm, { units: 'kilometers', steps: 32 }); if (buf) L.geoJSON(buf, { style: { color: raioColor, weight: 1.5, fillColor: raioColor, fillOpacity: 0.15 } }).addTo(lg); });
    lg.addTo(map);
  }, [contacts, layers.influencia, raioColor, raioKm, getLayerGroup, clearLayerGroup]);

  // ==============================|| HEATMAP LAYER ||============================== //

  useEffect(() => {
    const map = mapRef.current; if (!map) return; clearLayerGroup('heatmap'); if (!layers.heatmap) return;
    const gc = contacts.filter(c => !isNaN(parseFloat(c.latitude)) && !isNaN(parseFloat(c.longitude)));
    if (gc.length === 0) return;
    const lg = getLayerGroup('heatmap');
    try { const heat = L.heatLayer(gc.map(c => [parseFloat(c.latitude), parseFloat(c.longitude), 1]), { radius: 25, blur: 15, maxZoom: 15, gradient: { 0.2: 'blue', 0.4: 'cyan', 0.6: 'lime', 0.8: 'yellow', 1.0: 'red' } }); lg.addLayer(heat); lg.addTo(map); } catch (err) { console.error('Heatmap error:', err); }
  }, [contacts, layers.heatmap, getLayerGroup, clearLayerGroup]);

  // ==============================|| ZONAS CEGAS LAYER ||============================== //

  const calculateBlindZones = useCallback((gc) => {
    if (gc.length === 0) return null;
    try { const pts = featureCollection(gc.map(c => point([parseFloat(c.longitude), parseFloat(c.latitude)]))); const b = bbox(pts); const p = 0.01; const ta = bboxPolygon([b[0]-p, b[1]-p, b[2]+p, b[3]+p]); const bufs = gc.map(c => buffer(point([parseFloat(c.longitude), parseFloat(c.latitude)]), BLIND_ZONE_BUFFER_RADIUS_KM, { units: 'kilometers', steps: 16 })).filter(Boolean); if (bufs.length === 0) return null; const merged = bufs.length === 1 ? bufs[0] : union(featureCollection(bufs)); if (!merged) return null; return difference(featureCollection([ta, merged])); } catch { return null; }
  }, []);

  useEffect(() => {
    const map = mapRef.current; if (!map) return; clearLayerGroup('zonasCegas'); if (!layers.zonasCegas) return;
    const gc = contacts.filter(c => !isNaN(parseFloat(c.latitude)) && !isNaN(parseFloat(c.longitude)));
    if (gc.length === 0) return; const bz = calculateBlindZones(gc); if (!bz) return;
    const lg = getLayerGroup('zonasCegas'); L.geoJSON(bz, { style: { color: '#f44336', weight: 1.5, dashArray: '6 4', fillColor: '#f44336', fillOpacity: 0.2 } }).addTo(lg); lg.addTo(map);
  }, [contacts, layers.zonasCegas, calculateBlindZones, getLayerGroup, clearLayerGroup]);

  // ==============================|| METAS POR ZONA LAYER ||============================== //

  useEffect(() => {
    const map = mapRef.current; if (!map) return; clearLayerGroup('metasZona');
    if (!layers.metasZona || zoneGoals.length === 0) return;
    const lg = getLayerGroup('metasZona');
    const getZC = (r) => { if (r >= 1.0) return '#4caf50'; if (r >= 0.75) return '#2196f3'; if (r >= 0.50) return '#ff9800'; if (r >= 0.25) return '#ffb74d'; return '#ef5350'; };
    const extractCoords = (poly) => { if (poly?.type === 'Polygon' && poly.coordinates) return poly.coordinates; if (Array.isArray(poly) && poly.length >= 3) { const ring = (poly[poly.length-1][0] === poly[0][0] && poly[poly.length-1][1] === poly[0][1]) ? poly : [...poly, poly[0]]; return [ring]; } return null; };
    zoneGoals.forEach(zone => {
      const coords = extractCoords(zone.polygon); if (!coords) return;
      const gj = { type: 'Feature', geometry: { type: 'Polygon', coordinates: coords }, properties: {} };
      const color = zone.targetContacts > 0 ? getZC(zone.ratio) : '#9e9e9e';
      const pct = Math.round((zone.ratio || 0) * 100);
      L.geoJSON(gj, { style: { color, weight: 2.5, dashArray: '8 4', fillColor: color, fillOpacity: 0.15 } }).addTo(lg);
      try {
        const c = centroid(gj); const [lng, lat] = c.geometry.coordinates;
        const label = zone.targetContacts > 0 ? '<div style="background:rgba(255,255,255,0.95);backdrop-filter:blur(8px);border-radius:12px;padding:10px 14px;box-shadow:0 4px 16px rgba(0,0,0,0.12);text-align:left;min-width:140px;border:1px solid rgba(0,0,0,0.06);"><div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;"><div style="width:8px;height:8px;border-radius:50%;background:' + color + ';flex-shrink:0;"></div><div style="font-size:12px;font-weight:700;color:#1a1a2e;">' + zone.zoneName + '</div></div><div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;"><span style="font-size:18px;font-weight:800;color:' + color + ';">' + zone.conqueredContacts + '</span><span style="font-size:11px;color:#888;">/ ' + zone.targetContacts + '</span><span style="font-size:10px;font-weight:700;color:#fff;background:' + color + ';border-radius:10px;padding:2px 8px;">' + pct + '%</span></div><div style="background:rgba(0,0,0,0.06);border-radius:6px;height:6px;overflow:hidden;"><div style="background:' + color + ';height:100%;width:' + Math.min(pct, 100) + '%;border-radius:6px;"></div></div></div>' : '<div style="background:rgba(255,255,255,0.9);border-radius:10px;padding:8px 12px;box-shadow:0 2px 8px rgba(0,0,0,0.1);text-align:center;min-width:120px;"><div style="font-size:11px;font-weight:600;color:#555;">' + zone.zoneName + '</div><div style="font-size:9px;color:#999;margin-top:2px;">Meta nao configurada</div></div>';
        L.marker([lat, lng], { icon: L.divIcon({ className: '', html: label, iconSize: [160, 80], iconAnchor: [80, 40] }), interactive: false }).addTo(lg);
      } catch {}
    });
    lg.addTo(map);
  }, [layers.metasZona, zoneGoals, getLayerGroup, clearLayerGroup]);

  // ==============================|| DRAW AREA ||============================== //

  const filterContactsInPolygon = useCallback((polygonFeature) => {
    const inside = contacts.filter(c => { const lat = parseFloat(c.latitude); const lng = parseFloat(c.longitude); if (isNaN(lat) || isNaN(lng)) return false; return booleanPointInPolygon(point([lng, lat]), polygonFeature); });
    setContactsInArea(inside); setDrawnArea(polygonFeature); setIsDrawing(false);
  }, [contacts]);
  useEffect(() => { window.__filterContactsInPolygon = filterContactsInPolygon; return () => { delete window.__filterContactsInPolygon; }; }, [filterContactsInPolygon]);

  const startDrawing = useCallback(() => {
    const map = mapRef.current; if (!map) return;
    if (drawnItemsRef.current) drawnItemsRef.current.clearLayers();
    setDrawnArea(null); setContactsInArea([]); setIsDrawing(true);
    if (drawControlRef.current && !map.hasLayer(drawControlRef.current)) map.addControl(drawControlRef.current);
    new L.Draw.Polygon(map, { shapeOptions: { color: '#3F51B5', weight: 2.5, fillColor: '#3F51B5', fillOpacity: 0.15 } }).enable();
  }, []);

  const cancelDrawing = useCallback(() => {
    if (drawnItemsRef.current) drawnItemsRef.current.clearLayers();
    if (drawControlRef.current && mapRef.current) { try { mapRef.current.removeControl(drawControlRef.current); } catch {} }
    setIsDrawing(false); setDrawnArea(null); setContactsInArea([]);
  }, []);

  const handleExportCSV = useCallback(() => {
    if (!contactsInArea.length) return;
    const csv = generateContactsCSV(contactsInArea);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'contatos-area.csv'; a.click(); URL.revokeObjectURL(url);
    enqueueSnackbar('CSV exportado', { variant: 'success' });
  }, [contactsInArea]);

  const handleCreateContactList = useCallback(async () => {
    if (!listName.trim()) return;
    setCreatingList(true);
    try { const { data: list } = await api.post('/contact-lists', { name: listName.trim() }); await api.post('/contact-lists/' + list.id + '/contacts', { contactIds: contactsInArea.map(c => c.id) }); enqueueSnackbar('Lista criada', { variant: 'success' }); setListDialogOpen(false); }
    catch { enqueueSnackbar('Erro ao criar lista', { variant: 'error' }); }
    finally { setCreatingList(false); }
  }, [contactsInArea, listName]);

  const containerSx = isFullscreen ? { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1300, bgcolor: 'background.default', p: 2, overflow: 'auto' } : {};
  const toggleFullscreen = () => setIsFullscreen(p => !p);
  useEffect(() => { const h = (e) => { if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [isFullscreen]);

  return (
    <Box sx={containerSx}>
      <MainCard content={false} sx={{ mb: 2 }}>
        <Box sx={{ px: 2.5, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 700 }}>Centro de Inteligência Territorial</Typography>
            <Typography variant="body2" color="text.secondary">Visualize e analise dados territoriais em mapas interativos</Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
              <Typography variant="caption" color="success.main" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <IconMapPin size={14} /> Contatos são geocodificados automaticamente ao cadastrar
              </Typography>
              {areaOfOperation?.operationCity && (
                <Typography variant="caption" color="primary.main" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  📍 Área: {areaOfOperation.operationCity}, {areaOfOperation.operationState}
                </Typography>
              )}
              {areaOfOperation?.operationState && !areaOfOperation?.operationCity && (
                <Typography variant="caption" color="primary.main" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  📍 Área: {areaOfOperation.operationState}
                </Typography>
              )}
            </Stack>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" size="small" startIcon={<IconFilter size={16} />} onClick={() => setShowFilters(p => !p)}>Filtros</Button>
            <Button variant="outlined" size="small" startIcon={<IconSettings size={16} />} href="/helpchat/mapa-config">Configurações</Button>
            <Button variant="outlined" size="small" startIcon={isFullscreen ? <IconMinimize size={16} /> : <IconMaximize size={16} />} onClick={toggleFullscreen}>{isFullscreen ? 'Sair' : 'Expandir Mapa'}</Button>
          </Stack>
        </Box>
      </MainCard>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}><KpiCard title="Contatos no Mapa" value={kpis.total} color={theme.palette.primary.main} icon={IconMapPin} loading={loading} /></Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}><KpiCard title="Liderancas" value={kpis.liderancas} color={theme.palette.success.main} icon={IconUsers} loading={loading} /></Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}><KpiCard title="Atendimentos" value={kpis.atendimentos} color={theme.palette.info.main} icon={IconHeadset} loading={loading} /></Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}><KpiCard title="Urgentes" value={kpis.urgentes} color={theme.palette.error.main} icon={IconUrgent} loading={loading} /></Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}><KpiCard title="Proposicoes" value={kpis.proposicoes} color={theme.palette.warning.main} icon={IconFileDescription} loading={loading} /></Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}><KpiCard title="Eventos" value={kpis.eventos} color={theme.palette.secondary.main} icon={IconCalendarEvent} loading={loading} /></Grid>
      </Grid>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {/* Painel de Filtros - lado esquerdo */}
        {showFilters && (
          <Grid size={{ xs: 12, md: 3 }}>
            <MainCard content={false} sx={{ height: isFullscreen ? 'calc(100vh - 300px)' : 500, overflowY: 'auto' }}>
              <Box sx={{ p: 2 }}>
                {/* Header */}
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <IconFilter size={18} />
                    <Typography variant="subtitle1" fontWeight={700}>Filtros</Typography>
                  </Stack>
                  <IconButton size="small" onClick={() => setShowFilters(false)}><IconX size={16} /></IconButton>
                </Stack>

                {/* Contagem */}
                <Box sx={{ bgcolor: alpha(theme.palette.primary.main, 0.08), borderRadius: 1.5, px: 1.5, py: 1, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <IconUsers size={16} color={theme.palette.primary.main} />
                  <Typography variant="caption"><strong>{filteredCount}</strong> de <strong>{contacts.length}</strong> contatos</Typography>
                  {filterLoading && <CircularProgress size={14} sx={{ ml: 'auto' }} />}
                </Box>

                {/* Categoria */}
                <Typography variant="caption" fontWeight={600} color="textSecondary" sx={{ mb: 0.5, display: 'block' }}>Categoria</Typography>
                <TextField select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} size="small" fullWidth sx={{ mb: 2 }}>
                  <MenuItem value="">Todas as categorias</MenuItem>
                  {pipelineStages.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                </TextField>

                {/* Bairro */}
                <Typography variant="caption" fontWeight={600} color="textSecondary" sx={{ mb: 0.5, display: 'block' }}>Bairro</Typography>
                <TextField select value={bairroFilter} onChange={e => setBairroFilter(e.target.value)} size="small" fullWidth sx={{ mb: 2 }}>
                  <MenuItem value="">Todos os bairros</MenuItem>
                  {availableBairros.map(b => <MenuItem key={b} value={b}>{b}</MenuItem>)}
                </TextField>

                {/* Toggles */}
                <Stack spacing={0.5}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: alpha(theme.palette.warning.main, 0.06), borderRadius: 1.5, px: 1.5, py: 0.75 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography sx={{ fontSize: '1rem' }}>💰</Typography>
                      <Typography variant="caption">Apenas Doadores</Typography>
                    </Stack>
                    <Switch checked={onlyDonors} onChange={(e) => setOnlyDonors(e.target.checked)} size="small" />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: alpha(theme.palette.primary.main, 0.06), borderRadius: 1.5, px: 1.5, py: 0.75 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography sx={{ fontSize: '1rem' }}>👍</Typography>
                      <Typography variant="caption">Apenas Apoiadores</Typography>
                    </Stack>
                    <Switch checked={onlySupporters} onChange={(e) => setOnlySupporters(e.target.checked)} size="small" />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: alpha(theme.palette.grey[500], 0.06), borderRadius: 1.5, px: 1.5, py: 0.75 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography sx={{ fontSize: '1rem' }}>❓</Typography>
                      <Typography variant="caption">Apenas Indecisos</Typography>
                    </Stack>
                    <Switch checked={onlyUndecided} onChange={(e) => setOnlyUndecided(e.target.checked)} size="small" />
                  </Box>
                </Stack>

                {/* Posicionamento Político */}
                <Stack spacing={0.5}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: alpha('#8bc34a', 0.06), borderRadius: 1.5, px: 1.5, py: 0.75 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography sx={{ fontSize: '1rem' }}>👍</Typography>
                      <Typography variant="caption">Simpatizante</Typography>
                    </Stack>
                    <Switch checked={votoFilter === 'simpatizante'} onChange={() => setVotoFilter(votoFilter === 'simpatizante' ? '' : 'simpatizante')} size="small" />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: alpha('#9e9e9e', 0.06), borderRadius: 1.5, px: 1.5, py: 0.75 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography sx={{ fontSize: '1rem' }}>—</Typography>
                      <Typography variant="caption">Neutro</Typography>
                    </Stack>
                    <Switch checked={votoFilter === 'neutro'} onChange={() => setVotoFilter(votoFilter === 'neutro' ? '' : 'neutro')} size="small" />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: alpha('#f44336', 0.06), borderRadius: 1.5, px: 1.5, py: 0.75 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Typography sx={{ fontSize: '1rem' }}>👎</Typography>
                      <Typography variant="caption">Oposição</Typography>
                    </Stack>
                    <Switch checked={votoFilter === 'oposicao'} onChange={() => setVotoFilter(votoFilter === 'oposicao' ? '' : 'oposicao')} size="small" />
                  </Box>
                </Stack>

                {(statusFilter || categoryFilter.length > 0 || bairroFilter || onlyDonors || onlySupporters || onlyUndecided || votoFilter) && (
                  <Button variant="outlined" color="error" size="small" fullWidth onClick={() => { setStatusFilter(''); setCategoryFilter([]); setBairroFilter(''); setOnlyDonors(false); setOnlySupporters(false); setOnlyUndecided(false); setVotoFilter(''); }} sx={{ mt: 1.5 }}>
                    Limpar Filtros
                  </Button>
                )}
              </Box>
            </MainCard>
          </Grid>
        )}

        {/* Mapa */}
        <Grid size={{ xs: 12, md: showFilters ? 9 : 12 }}>
          <MainCard content={false} sx={{ position: 'relative' }}>
            <Box ref={mapContainerRef} sx={{ width: '100%', height: isFullscreen ? 'calc(100vh - 300px)' : 500, borderRadius: 1 }} />
            {!isDrawing && !drawnArea && <Button variant="contained" size="small" startIcon={<IconPencil size={14} />} onClick={startDrawing} sx={{ position: 'absolute', bottom: 16, left: 16, zIndex: 1000, textTransform: 'none' }}>Desenhar Area</Button>}
            {isDrawing && <Stack spacing={0.5} sx={{ position: 'absolute', bottom: 16, left: 16, zIndex: 1000 }}><Box sx={{ bgcolor: 'rgba(0,0,0,0.7)', color: '#fff', px: 1.5, py: 0.5, borderRadius: 1, fontSize: '0.75rem' }}>Clique no mapa para desenhar</Box><Button variant="contained" size="small" color="error" onClick={cancelDrawing}>Cancelar</Button></Stack>}
            {drawnArea && <Button variant="outlined" size="small" color="error" onClick={cancelDrawing} startIcon={<IconX size={14} />} sx={{ position: 'absolute', bottom: 16, left: 16, zIndex: 1000, bgcolor: 'rgba(255,255,255,0.9)' }}>Limpar</Button>}
            <Tooltip title="Camadas"><IconButton onClick={() => setShowLayers(p => !p)} sx={{ position: 'absolute', top: 16, right: 16, zIndex: 1000, bgcolor: alpha(theme.palette.background.paper, 0.9), boxShadow: theme.shadows[2] }}><IconStack2 size={20} /></IconButton></Tooltip>
            <LayersPanel open={showLayers} onClose={() => setShowLayers(false)} layers={layers} onToggle={toggleLayer} raioColor={raioColor} onRaioColorChange={setRaioColor} raioKm={raioKm} onRaioKmChange={setRaioKm} />
            {loading && <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 1000 }}><CircularProgress /></Box>}
          </MainCard>
        </Grid>
      </Grid>
      {drawnArea && contactsInArea.length > 0 && (
        <MainCard sx={{ mb: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h4" fontWeight={700}>Analise da Area</Typography>
            <Stack direction="row" spacing={1}><Button size="small" variant="outlined" startIcon={<IconFileSpreadsheet size={14} />} onClick={handleExportCSV}>CSV</Button><Button size="small" variant="contained" startIcon={<IconList size={14} />} onClick={() => { setListName(''); setListDialogOpen(true); }}>Criar Lista</Button><Button size="small" color="error" variant="outlined" onClick={cancelDrawing} startIcon={<IconX size={14} />}>Limpar</Button></Stack>
          </Stack>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 6, sm: 3 }}><Card variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}><Typography variant="h3" fontWeight={700} color="primary">{contactsInArea.length}</Typography><Typography variant="caption" color="text.secondary">Contatos</Typography></Card></Grid>
            <Grid size={{ xs: 6, sm: 3 }}><Card variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}><Typography variant="h3" fontWeight={700} color="success.main">{contactsInArea.filter(c => c.pipelineStage?.name === 'Fidelizado' || c.pipelineStage?.name === 'Conquistado').length}</Typography><Typography variant="caption" color="text.secondary">Liderancas</Typography></Card></Grid>
            <Grid size={{ xs: 6, sm: 3 }}><Card variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}><Typography variant="h3" fontWeight={700} color="info.main">{[...new Set(contactsInArea.map(c => c.neighborhood).filter(Boolean))].length}</Typography><Typography variant="caption" color="text.secondary">Bairros</Typography></Card></Grid>
            <Grid size={{ xs: 6, sm: 3 }}><Card variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}><Typography variant="h3" fontWeight={700} color="warning.main">{contactsInArea.filter(c => c.tags?.length > 0).length}</Typography><Typography variant="caption" color="text.secondary">Com Tags</Typography></Card></Grid>
          </Grid>
          <Stack spacing={0.5} sx={{ maxHeight: 250, overflowY: 'auto' }}>
            {contactsInArea.map(c => (<Stack key={c.id} direction="row" spacing={1.5} alignItems="center" sx={{ py: 0.75, px: 1.5, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}><Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: c.pipelineStage?.color || '#9e9e9e', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 700 }}>{(c.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}</Box><Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="body2" fontWeight={600} noWrap>{c.name}</Typography><Typography variant="caption" color="text.secondary">{c.number}</Typography></Box>{c.neighborhood && <Chip label={c.neighborhood} size="small" variant="outlined" sx={{ height: 22, fontSize: '0.65rem' }} />}</Stack>))}
          </Stack>
        </MainCard>
      )}
      {drawnArea && contactsInArea.length === 0 && <MainCard sx={{ mb: 2 }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="body2" color="text.secondary">Nenhum contato nesta regiao</Typography><Button size="small" color="error" variant="outlined" onClick={cancelDrawing} startIcon={<IconX size={14} />}>Limpar</Button></Stack></MainCard>}
      <MainCard title="Legendas" sx={{ mb: 2 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Pipeline</Typography><Stack spacing={0.5}>{PIPELINE_STAGES.map(s => <LegendDot key={s.label} color={s.color} label={s.label} />)}</Stack></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Prioridade</Typography><Stack spacing={0.5}>{PRIORITY_LEVELS.map(p => <LegendDot key={p.label} color={p.color} label={p.label} />)}</Stack></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Cobertura</Typography><Stack spacing={0.5}>{COVERAGE_LEVELS.map(c => <LegendDot key={c.label} color={c.color} label={c.label} />)}</Stack></Grid>
          <Grid size={{ xs: 12 }}><Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Proposicoes</Typography><Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>{PROPOSICAO_CATEGORIES.map(c => <LegendSquare key={c.label} color={c.color} label={c.label} />)}</Stack></Grid>
        </Grid>
      </MainCard>
      <Dialog open={listDialogOpen} onClose={() => !creatingList && setListDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Criar Lista</DialogTitle>
        <DialogContent><TextField autoFocus label="Nome" fullWidth size="small" value={listName} onChange={e => setListName(e.target.value)} disabled={creatingList} sx={{ mt: 1 }} /></DialogContent>
        <DialogActions><Button onClick={() => setListDialogOpen(false)} disabled={creatingList}>Cancelar</Button><Button variant="contained" onClick={handleCreateContactList} disabled={creatingList || !listName.trim()}>{creatingList ? <CircularProgress size={20} /> : 'Criar'}</Button></DialogActions>
      </Dialog>
    </Box>
  );
}
