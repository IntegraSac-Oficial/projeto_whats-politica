import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Autocomplete from '@mui/material/Autocomplete';

// third-party
import { enqueueSnackbar } from 'notistack';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';

// assets
import {
  IconMapPin, IconGavel, IconStack2, IconCheck, IconArrowLeft,
  IconDeviceFloppy, IconRefresh, IconMap2, IconSettings,
  IconWorld, IconZoomIn, IconUpload, IconUserStar
} from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const ESTADOS = [
  'AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT',
  'PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'
];

const CARGOS_POLITICOS = [
  { value: 'vereador', label: 'Vereador(a)' },
  { value: 'prefeito', label: 'Prefeito(a)' },
  { value: 'deputado_estadual', label: 'Deputado(a) Estadual' },
  { value: 'deputado_federal', label: 'Deputado(a) Federal' },
  { value: 'senador', label: 'Senador(a)' }
];

const CIDADES_PRESET = {
  SP: ['São Paulo', 'Campinas', 'Santos', 'Ribeirão Preto'],
  RJ: ['Rio de Janeiro', 'Niterói', 'Petrópolis'],
  MG: ['Belo Horizonte', 'Uberlândia', 'Juiz de Fora'],
  DF: ['Brasília']
};

const CAMADAS = [
  { key: 'contatos', label: 'Contatos' },
  { key: 'atendimentos', label: 'Atendimentos' },
  { key: 'raioInfluencia', label: 'Raio de Influência' },
  { key: 'zonasCegas', label: 'Zonas Cegas' },
  { key: 'metasPorZona', label: 'Metas por Zona' },
  { key: 'mapaDeCor', label: 'Mapa de Cor' },
  { key: 'mapaPorZona', label: 'Mapa por Zona' },
  { key: 'zonasEleitorais', label: 'Zonas Eleitorais' },
  { key: 'comparativoEleitoral', label: 'Comparativo Eleitoral' },
  { key: 'proposicoes', label: 'Proposições' },
  { key: 'rotas', label: 'Rotas' }
];

const METRICAS_TABS = ['Contatos', 'Lideranças', 'Atendimentos', 'Proposições', 'Urgentes'];

const PROVEDORES_MAPA = [
  { key: 'osm', label: 'OpenStreetMap', desc: 'Mapa padrão, gratuito e colaborativo', color: '#ff9800' },
  { key: 'cartodb-claro', label: 'CartoDB Claro', desc: 'Visualização em fundo claro, limpo e discreto', color: '#e0e0e0' },
  { key: 'cartodb-escuro', label: 'CartoDB Escuro', desc: 'Visual noturno em fundo escuro, contraste alto', color: '#424242' },
  { key: 'esri-satellite', label: 'Esri Satellite', desc: 'Imagem de satélite via satélite e fotografia', color: '#2196f3' },
  { key: 'google-maps', label: 'Google Maps', desc: 'Tiles do Google Maps (uso não oficial — em testes)', color: '#4caf50' }
];

// ==============================|| SECTION HEADER ||============================== //

const SectionHeader = ({ icon: Icon, title, subtitle, color = 'primary.main' }) => (
  <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 2 }}>
    <Box sx={{ mt: 0.3 }}><Icon size={22} color="inherit" /></Box>
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 600 }}>{title}</Typography>
      {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
    </Box>
  </Stack>
);

// ==============================|| MAPA CONFIG PAGE ||============================== //

export default function MapaConfigPage() {
  const theme = useTheme();
  const navigate = useNavigate();

  // ── State ──
  const [estado, setEstado] = useState('');
  const [cidade, setCidade] = useState('');
  const [usarIBGE, setUsarIBGE] = useState(true);
  const [territorioTipo, setTerritorioTipo] = useState('ibge');

  // Cargo Político e Área de Atuação
  const [politicalRole, setPoliticalRole] = useState('');
  const [operationState, setOperationState] = useState('');
  const [operationCity, setOperationCity] = useState('');
  const [focusCities, setFocusCities] = useState([]);
  const [municipios, setMunicipios] = useState([]);
  const [loadingMunicipios, setLoadingMunicipios] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);

  // Confirmation dialog for political role change
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState('');
  const previousRoleRef = useRef('');

  // Dados Eleitorais
  const [nomeCandidato, setNomeCandidato] = useState('Candidato');
  const [zonaEleitoral, setZonaEleitoral] = useState('');

  // Locais de Votação (TSE)
  const [votingStats, setVotingStats] = useState({ total: 0, pending: 0, success: 0, failed: 0 });
  const [fetchingTSE, setFetchingTSE] = useState(false);
  const [geocodingVoting, setGeocodingVoting] = useState(false);
  const [tseYear, setTseYear] = useState(2024);
  const [tseUf, setTseUf] = useState('');
  const [resultadoEleitoral, setResultadoEleitoral] = useState('');
  const [uploadingCSV, setUploadingCSV] = useState(false);
  const csvInputRef = useRef(null);

  // Camadas
  const [camadas, setCamadas] = useState({ contatos: true });

  // Métrica padrão
  const [metricaPadrao, setMetricaPadrao] = useState('Contatos');

  // Centro e Zoom
  const [centroPreset, setCentroPreset] = useState('Brasília');
  const [latitude, setLatitude] = useState('-23.6578');
  const [longitude, setLongitude] = useState('-46.6657');
  const [zoom, setZoom] = useState('13');

  // Provedor de Geocodificação
  const [provedorGeo, setProvedorGeo] = useState('nominatim');

  // Provedor do Mapa Base
  const [provedorMapa, setProvedorMapa] = useState('osm');

  const handleCamadaToggle = (key) => {
    setCamadas(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleAll = () => {
    const allOn = CAMADAS.every(c => camadas[c.key]);
    const newState = {};
    CAMADAS.forEach(c => { newState[c.key] = !allOn; });
    setCamadas(newState);
  };

  // Fetch voting location stats
  const fetchVotingStats = useCallback(async () => {
    try {
      const { data } = await api.get('/geo-kpis/voting-locations/stats');
      setVotingStats(data);
    } catch (err) {
      // silently fail
    }
  }, []);

  useEffect(() => { fetchVotingStats(); }, [fetchVotingStats]);

  const handleFetchTSE = useCallback(async () => {
    try {
      setFetchingTSE(true);
      const body = { year: tseYear };
      if (tseUf) body.uf = tseUf;
      await api.post('/geo-kpis/voting-locations/fetch-tse', body);
      enqueueSnackbar(`Importação do TSE iniciada (${tseYear}${tseUf ? ` — ${tseUf}` : ''})`, { variant: 'success' });
      // Poll stats
      let polls = 0;
      const interval = setInterval(async () => {
        polls++;
        await fetchVotingStats();
        if (polls >= 12) { clearInterval(interval); setFetchingTSE(false); }
      }, 10000);
    } catch (err) {
      enqueueSnackbar('Erro ao buscar dados do TSE', { variant: 'error' });
      setFetchingTSE(false);
    }
  }, [tseYear, tseUf, fetchVotingStats]);

  const handleGeocodeVoting = useCallback(async () => {
    try {
      setGeocodingVoting(true);
      const { data } = await api.post('/geo-kpis/voting-locations/geocode');
      enqueueSnackbar(`Geocodificação iniciada: ${data.pendingCount} pendentes`, { variant: 'success' });
      let polls = 0;
      const interval = setInterval(async () => {
        polls++;
        await fetchVotingStats();
        if (polls >= 12) { clearInterval(interval); setGeocodingVoting(false); }
      }, 5000);
    } catch (err) {
      enqueueSnackbar('Erro ao iniciar geocodificação', { variant: 'error' });
      setGeocodingVoting(false);
    }
  }, [fetchVotingStats]);

  const handleUploadCSV = useCallback(async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCSV(true);
      const formData = new FormData();
      formData.append('file', file);
      await api.post('/geo-kpis/voting-locations/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      enqueueSnackbar('CSV importado com sucesso', { variant: 'success' });
      await fetchVotingStats();
    } catch (err) {
      enqueueSnackbar('Erro ao importar CSV', { variant: 'error' });
    } finally {
      setUploadingCSV(false);
      if (csvInputRef.current) csvInputRef.current.value = '';
    }
  }, [fetchVotingStats]);

  const handleSave = useCallback(() => {
    // Save to localStorage for now
    const config = { estado, cidade, usarIBGE, territorioTipo, nomeCandidato, camadas, metricaPadrao, latitude, longitude, zoom, provedorGeo, provedorMapa };
    localStorage.setItem('mapaConfig', JSON.stringify(config));
    alert('Configurações salvas!');
  }, [estado, cidade, usarIBGE, territorioTipo, nomeCandidato, camadas, metricaPadrao, latitude, longitude, zoom, provedorGeo, provedorMapa]);

  const handleRestore = () => {
    setCamadas({ contatos: true });
    setMetricaPadrao('Contatos');
    setProvedorMapa('osm');
    setProvedorGeo('nominatim');
    setLatitude('-15.7801');
    setLongitude('-47.9292');
    setZoom('5');
  };

  // ── Carregar configuração de área de atuação ao montar ──
  useEffect(() => {
    let cancelled = false;
    setLoadingConfig(true);
    api.get('/geo-kpis/area-of-operation')
      .then(({ data }) => {
        if (cancelled) return;
        if (data.politicalRole) setPoliticalRole(data.politicalRole);
        if (data.operationState) setOperationState(data.operationState);
        if (data.operationCity) setOperationCity(data.operationCity);
        if (data.focusCities) setFocusCities(data.focusCities);
        previousRoleRef.current = data.politicalRole || '';
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Erro ao carregar configuração de área de atuação:', err);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingConfig(false);
      });
    return () => { cancelled = true; };
  }, []);

  // ── Salvar área de atuação via API ──
  const handleSaveAreaOfOperation = useCallback(async () => {
    // Frontend validation
    if (!politicalRole) {
      enqueueSnackbar('Selecione um cargo político', { variant: 'warning' });
      return;
    }
    if (!operationState) {
      enqueueSnackbar('Selecione um estado', { variant: 'warning' });
      return;
    }
    const isMunicipalRole = politicalRole === 'vereador' || politicalRole === 'prefeito';
    if (isMunicipalRole && !operationCity) {
      enqueueSnackbar('Cidade é obrigatória para o cargo selecionado', { variant: 'warning' });
      return;
    }

    setSavingConfig(true);
    try {
      await api.put('/geo-kpis/area-of-operation', {
        politicalRole,
        operationState,
        operationCity: operationCity || null,
        focusCities: focusCities.length > 0 ? focusCities : null
      });
      previousRoleRef.current = politicalRole;
      enqueueSnackbar('Área de atuação salva com sucesso!', { variant: 'success' });
      navigate('/helpchat/mapa-interativo');
    } catch (err) {
      const message = err?.response?.data?.error || 'Erro ao salvar área de atuação';
      enqueueSnackbar(message, { variant: 'error' });
    } finally {
      setSavingConfig(false);
    }
  }, [politicalRole, operationState, operationCity, focusCities, navigate]);

  // ── Handler para mudança de cargo político com confirmação ──
  const handlePoliticalRoleChange = useCallback((newRole) => {
    // If there's a previously saved role and it's different, show confirmation
    if (previousRoleRef.current && previousRoleRef.current !== newRole) {
      setPendingRole(newRole);
      setConfirmDialogOpen(true);
    } else {
      setPoliticalRole(newRole);
      setOperationCity('');
      setFocusCities([]);
    }
  }, []);

  const handleConfirmRoleChange = useCallback(() => {
    setPoliticalRole(pendingRole);
    setOperationState('');
    setOperationCity('');
    setFocusCities([]);
    setConfirmDialogOpen(false);
    setPendingRole('');
  }, [pendingRole]);

  const handleCancelRoleChange = useCallback(() => {
    setConfirmDialogOpen(false);
    setPendingRole('');
  }, []);

  // ── Carregar municípios via API IBGE quando estado da área de atuação muda ──
  useEffect(() => {
    if (!operationState) {
      setMunicipios([]);
      return;
    }
    let cancelled = false;
    setLoadingMunicipios(true);
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${operationState}/municipios?orderBy=nome`)
      .then(res => res.json())
      .then(data => {
        if (!cancelled) {
          setMunicipios(data.map(m => m.nome));
        }
      })
      .catch(() => {
        if (!cancelled) setMunicipios([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMunicipios(false);
      });
    return () => { cancelled = true; };
  }, [operationState]);

  // Determinar quais campos de área de atuação exibir
  const isMunicipal = politicalRole === 'vereador' || politicalRole === 'prefeito';
  const isEstadual = politicalRole === 'deputado_estadual' || politicalRole === 'deputado_federal';
  const isSenador = politicalRole === 'senador';
  const showCityField = isMunicipal;
  const showFocusCitiesField = isEstadual;

  return (
    <Box>
      {/* TOP BAR */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box>
          <Button size="small" startIcon={<IconArrowLeft size={16} />} onClick={() => navigate('/helpchat/mapa-interativo')} sx={{ mb: 0.5, textTransform: 'none' }}>
            Voltar ao Mapa
          </Button>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>Configurações do Mapa</Typography>
          <Typography variant="body2" color="text.secondary">Território, dados eleitorais, camadas padrão e conectividade</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" size="small" startIcon={<IconRefresh size={16} />} onClick={handleRestore}>
            Restaurar Padrões
          </Button>
          <Button variant="contained" size="small" startIcon={<IconDeviceFloppy size={16} />} onClick={handleSaveAreaOfOperation} disabled={savingConfig}>
            {savingConfig ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </Stack>
      </Box>

      {/* 0. CARGO POLÍTICO E ÁREA DE ATUAÇÃO */}
      <MainCard sx={{ mb: 2 }}>
        <SectionHeader icon={IconUserStar} title="Cargo Político e Área de Atuação" subtitle="Defina o cargo político e a área geográfica de atuação" />
        <Grid container spacing={2}>
          {/* Seletor de Cargo Político */}
          <Grid size={12}>
            <FormControl fullWidth size="small">
              <InputLabel id="political-role-label">Cargo Político</InputLabel>
              <Select
                labelId="political-role-label"
                value={politicalRole}
                label="Cargo Político"
                onChange={(e) => handlePoliticalRoleChange(e.target.value)}
              >
                <MenuItem value="">
                  <em>Selecione um cargo...</em>
                </MenuItem>
                {CARGOS_POLITICOS.map(c => (
                  <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Seletor de Estado (visível quando cargo selecionado) */}
          {politicalRole && (
            <Grid size={12}>
              <FormControl fullWidth size="small">
                <InputLabel id="operation-state-label">Estado</InputLabel>
                <Select
                  labelId="operation-state-label"
                  value={operationState}
                  label="Estado"
                  onChange={(e) => {
                    setOperationState(e.target.value);
                    setOperationCity('');
                    setFocusCities([]);
                  }}
                >
                  <MenuItem value="">
                    <em>Selecione um estado...</em>
                  </MenuItem>
                  {ESTADOS.map(uf => (
                    <MenuItem key={uf} value={uf}>{uf}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}

          {/* Seletor de Cidade (visível apenas para vereador/prefeito) */}
          {showCityField && operationState && (
            <Grid size={12}>
              <FormControl fullWidth size="small">
                <InputLabel id="operation-city-label">Cidade</InputLabel>
                <Select
                  labelId="operation-city-label"
                  value={operationCity}
                  label="Cidade"
                  disabled={loadingMunicipios}
                  endAdornment={loadingMunicipios ? <CircularProgress size={20} sx={{ mr: 2 }} /> : null}
                >
                  <MenuItem value="">
                    <em>{loadingMunicipios ? 'Carregando...' : 'Selecione uma cidade...'}</em>
                  </MenuItem>
                  {municipios.map(m => (
                    <MenuItem key={m} value={m} onClick={() => setOperationCity(m)}>{m}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}

          {/* Seletor múltiplo de Cidades de Foco (visível apenas para deputado_estadual/deputado_federal) */}
          {showFocusCitiesField && operationState && (
            <Grid size={12}>
              <Autocomplete
                multiple
                options={municipios}
                value={focusCities}
                onChange={(_, newValue) => setFocusCities(newValue)}
                loading={loadingMunicipios}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Cidades de Foco (opcional)"
                    size="small"
                    placeholder="Buscar cidades..."
                    slotProps={{
                      input: {
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {loadingMunicipios ? <CircularProgress size={20} /> : null}
                            {params.InputProps.endAdornment}
                          </>
                        )
                      }
                    }}
                  />
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip label={option} size="small" {...getTagProps({ index })} key={option} />
                  ))
                }
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                Selecione as cidades onde concentra sua atuação dentro do estado
              </Typography>
            </Grid>
          )}

          {/* Dica contextual */}
          {politicalRole && (
            <Grid size={12}>
              <Card variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette.info.main, 0.04) }}>
                <Typography variant="caption" color="text.secondary">
                  {isMunicipal && 'ℹ️ Para cargos municipais (vereador/prefeito), estado e cidade são obrigatórios.'}
                  {isEstadual && 'ℹ️ Para deputados, o estado é obrigatório. Cidades de foco são opcionais e ajudam a concentrar a visualização.'}
                  {isSenador && 'ℹ️ Para senador, apenas o estado é obrigatório. O escopo abrange todo o estado selecionado.'}
                </Typography>
              </Card>
            </Grid>
          )}
        </Grid>
      </MainCard>

      {/* 1. TERRITÓRIO DO MAPA */}
      <MainCard sx={{ mb: 2 }}>
        <SectionHeader icon={IconMapPin} title="Território do Mapa" subtitle="Município, estado ou configuração manual de limites do mapa" />
        <Grid container spacing={2}>
          <Grid size={12}>
            <TextField select label="Selecione um estado..." value={estado} onChange={(e) => { setEstado(e.target.value); setCidade(''); }} size="small" fullWidth>
              <MenuItem value="">Selecione um estado...</MenuItem>
              {ESTADOS.map(uf => <MenuItem key={uf} value={uf}>{uf}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={12}>
            <TextField label="Selecione uma cidade principal" value={cidade} onChange={(e) => setCidade(e.target.value)} size="small" fullWidth placeholder="Selecione uma cidade principal" />
          </Grid>
          <Grid size={12}>
            <FormControlLabel
              control={<Switch checked={usarIBGE} onChange={(e) => setUsarIBGE(e.target.checked)} size="small" />}
              label={<Typography variant="body2">Usar limites municipais/estaduais do IBGE (recomendado)</Typography>}
            />
          </Grid>
          <Grid size={12}>
            <Stack direction="row" spacing={1}>
              <Chip label="IBGE" color={territorioTipo === 'ibge' ? 'primary' : 'default'} onClick={() => setTerritorioTipo('ibge')} variant={territorioTipo === 'ibge' ? 'filled' : 'outlined'} size="small" />
              <Chip label="Zonas" color={territorioTipo === 'zonas' ? 'success' : 'default'} onClick={() => setTerritorioTipo('zonas')} variant={territorioTipo === 'zonas' ? 'filled' : 'outlined'} size="small" />
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              IBGE — Limites do município/estado | Zonas — contorno das zonas do TSE | IBGE + Zonas para opção combinada
            </Typography>
          </Grid>
        </Grid>
      </MainCard>

      {/* 2. DADOS ELEITORAIS (TSE) */}
      <MainCard sx={{ mb: 2 }}>
        <SectionHeader icon={IconGavel} title="Dados Eleitorais (TSE)" subtitle="Geolocalização de zonas e seções eleitorais para as camadas eleitorais" />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField label="Nome do Candidato" value={nomeCandidato} onChange={(e) => setNomeCandidato(e.target.value)} size="small" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>Zonas Eleitorais (GeoJSON)</Typography>
            <Button variant="outlined" size="small" startIcon={<IconUpload size={16} />}>Carregar arquivo</Button>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>Resultados Eleitorais (CSV)</Typography>
            <Button variant="outlined" size="small" startIcon={<IconUpload size={16} />}>Carregar .csv</Button>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        {/* Locais de Votação — Busca automática do TSE */}
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>📍 Locais de Votação</Typography>

        {/* Stats */}
        <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
          <Chip label={`Total: ${votingStats.total}`} size="small" color="primary" variant="outlined" />
          <Chip label={`Geocodificados: ${votingStats.success}`} size="small" color="success" variant="outlined" />
          <Chip label={`Pendentes: ${votingStats.pending}`} size="small" color="warning" variant="outlined" />
          {votingStats.failed > 0 && <Chip label={`Falhas: ${votingStats.failed}`} size="small" color="error" variant="outlined" />}
        </Stack>

        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 6, sm: 3 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>Ano</InputLabel>
              <Select value={tseYear} onChange={(e) => setTseYear(e.target.value)} label="Ano">
                {[2024, 2022, 2020, 2018, 2016, 2014].map((y) => (
                  <MenuItem key={y} value={y}>{y}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <FormControl size="small" fullWidth>
              <InputLabel>UF (opcional)</InputLabel>
              <Select value={tseUf} onChange={(e) => setTseUf(e.target.value)} label="UF (opcional)">
                <MenuItem value=""><em>Todas</em></MenuItem>
                {ESTADOS.map((u) => (
                  <MenuItem key={u} value={u}>{u}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Button
              variant="contained"
              size="small"
              fullWidth
              onClick={handleFetchTSE}
              disabled={fetchingTSE}
              startIcon={fetchingTSE ? <CircularProgress size={14} color="inherit" /> : <IconUpload size={16} />}
            >
              {fetchingTSE ? 'Buscando...' : 'Buscar do TSE'}
            </Button>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={handleUploadCSV}
            />
            <Button
              variant="outlined"
              size="small"
              fullWidth
              onClick={() => csvInputRef.current?.click()}
              disabled={uploadingCSV}
              startIcon={uploadingCSV ? <CircularProgress size={14} /> : <IconUpload size={16} />}
            >
              {uploadingCSV ? 'Enviando...' : 'Upload CSV'}
            </Button>
          </Grid>
        </Grid>
        <Grid container spacing={2} alignItems="center" sx={{ mt: 1 }}>
          <Grid size={{ xs: 6, sm: 3 }}>
            <Button
              variant="outlined"
              size="small"
              fullWidth
              onClick={handleGeocodeVoting}
              disabled={geocodingVoting || votingStats.pending === 0}
              startIcon={geocodingVoting ? <CircularProgress size={14} /> : <IconMapPin size={16} />}
            >
              {geocodingVoting ? 'Geocodificando...' : `Geocodificar (${votingStats.pending})`}
            </Button>
          </Grid>
        </Grid>

        {fetchingTSE && (
          <Box sx={{ mt: 1.5, p: 1.5, bgcolor: 'info.lighter', borderRadius: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={16} />
            <Typography variant="caption">Baixando e importando dados do TSE ({tseYear})... Isso pode levar alguns minutos.</Typography>
          </Box>
        )}
      </MainCard>

      {/* 3. CAMADAS PADRÃO */}
      <MainCard sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <SectionHeader icon={IconStack2} title="Camadas Padrão" subtitle="Quais camadas ficam visíveis ao abrir o mapa" />
          <Button variant="text" size="small" color="error" onClick={handleToggleAll}>Todas</Button>
        </Box>
        <Grid container spacing={1.5}>
          {CAMADAS.map(c => (
            <Grid size={{ xs: 6, sm: 4 }} key={c.key}>
              <Card
                variant="outlined"
                sx={{
                  p: 1, cursor: 'pointer', borderRadius: 2,
                  borderColor: camadas[c.key] ? 'primary.main' : 'divider',
                  bgcolor: camadas[c.key] ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
                  '&:hover': { borderColor: 'primary.light' }
                }}
                onClick={() => handleCamadaToggle(c.key)}
              >
                <FormControlLabel
                  control={<Checkbox checked={!!camadas[c.key]} size="small" sx={{ p: 0.5 }} />}
                  label={<Typography variant="body2" sx={{ fontWeight: camadas[c.key] ? 600 : 400 }}>{c.label}</Typography>}
                  sx={{ m: 0 }}
                />
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Métrica padrão */}
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>Métrica padrão do "Mapa por Zona"</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {METRICAS_TABS.map(m => (
              <Chip
                key={m}
                label={m}
                size="small"
                color={metricaPadrao === m ? 'success' : 'default'}
                variant={metricaPadrao === m ? 'filled' : 'outlined'}
                onClick={() => setMetricaPadrao(m)}
                sx={{ fontWeight: metricaPadrao === m ? 600 : 400 }}
              />
            ))}
          </Stack>
        </Box>
      </MainCard>

      {/* 4. CENTRO E ZOOM INICIAL */}
      <MainCard sx={{ mb: 2 }}>
        <SectionHeader icon={IconZoomIn} title="Centro e Zoom Inicial" subtitle="Posição e nível de zoom quando o mapa é aberto" />
        <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
          {['Brasília', 'São Paulo', 'Rio de Janeiro', 'Minas', 'Santo André', 'Campinas', 'Belo Horizonte'].map(c => (
            <Chip
              key={c}
              label={c}
              size="small"
              variant={centroPreset === c ? 'filled' : 'outlined'}
              color={centroPreset === c ? 'primary' : 'default'}
              onClick={() => setCentroPreset(c)}
            />
          ))}
        </Stack>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField label="Latitude" value={latitude} onChange={(e) => setLatitude(e.target.value)} size="small" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField label="Longitude" value={longitude} onChange={(e) => setLongitude(e.target.value)} size="small" fullWidth />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField label="Zoom (1-18)" value={zoom} onChange={(e) => setZoom(e.target.value)} size="small" fullWidth type="number" slotProps={{ htmlInput: { min: 1, max: 18 } }} />
          </Grid>
        </Grid>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
          Dica: abra o mapa, navegue até a posição desejada e anote as coordenadas no canto inferior.
        </Typography>
      </MainCard>

      {/* 5. PROVEDOR DE GEOCODIFICAÇÃO */}
      <MainCard sx={{ mb: 2 }}>
        <SectionHeader icon={IconWorld} title="Provedor de Geocodificação" subtitle="Escolha qual serviço será usado para converter endereços em coordenadas" />
        <Card
          variant="outlined"
          sx={{
            p: 2, borderRadius: 2, mb: 2,
            borderColor: provedorGeo === 'nominatim' ? 'success.main' : 'divider',
            bgcolor: provedorGeo === 'nominatim' ? alpha(theme.palette.success.main, 0.06) : 'transparent'
          }}
          onClick={() => setProvedorGeo('nominatim')}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Nominatim (OpenStreetMap)</Typography>
              {provedorGeo === 'nominatim' && <IconCheck size={18} color={theme.palette.success.main} />}
            </Stack>
            <Chip label="Gratuito" color="success" size="small" />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Geocodificação gratuita baseada em dados do OpenStreetMap.
          </Typography>
          <Stack spacing={0.3}>
            <Typography variant="caption" color="text.secondary">• Totalmente gratuito</Typography>
            <Typography variant="caption" color="text.secondary">• Sem necessidade de chave de API</Typography>
            <Typography variant="caption" color="text.secondary">• Boa cobertura global</Typography>
            <Typography variant="caption" color="text.secondary">• Pode ter precisão menor em algumas áreas</Typography>
          </Stack>
        </Card>
        <Card variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: alpha(theme.palette.info.main, 0.04) }}>
          <Typography variant="caption" color="text.secondary">
            ℹ️ Sobre o Nominatim: O Nominatim é um serviço de geocodificação gratuito baseado nos dados do OpenStreetMap. É indicado para uso em produção, mas pode ter limitações em áreas com menos dados mapeados.
          </Typography>
        </Card>
      </MainCard>

      {/* 6. PROVEDOR DO MAPA BASE */}
      <MainCard sx={{ mb: 2 }}>
        <SectionHeader icon={IconMap2} title="Provedor do Mapa Base" subtitle="Estilo visual do mapa — Tiles de camada de fundo" />
        <Grid container spacing={2}>
          {PROVEDORES_MAPA.map(p => (
            <Grid size={{ xs: 6, sm: 4 }} key={p.key}>
              <Card
                variant="outlined"
                sx={{
                  cursor: 'pointer', borderRadius: 2, overflow: 'hidden',
                  borderColor: provedorMapa === p.key ? 'primary.main' : 'divider',
                  borderWidth: provedorMapa === p.key ? 2 : 1,
                  '&:hover': { borderColor: 'primary.light' }
                }}
                onClick={() => setProvedorMapa(p.key)}
              >
                <Box sx={{ height: 60, bgcolor: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {provedorMapa === p.key && <IconCheck size={24} color="#fff" />}
                </Box>
                <Box sx={{ p: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{p.label}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>{p.desc}</Typography>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
        <Card variant="outlined" sx={{ p: 1.5, borderRadius: 2, mt: 2, bgcolor: alpha(theme.palette.success.main, 0.04) }}>
          <Typography variant="caption" color="text.secondary">
            🗺️ Sobre os provedores de mapa:<br />
            • <strong>OpenStreetMap, CartoDB, Esri</strong>: Totalmente gratuitos, com necessidade de chave de API<br />
            • <strong>Google Maps</strong>: Uso não oficial de tiles. Pode ser bloqueado. Não recomendado para produção
          </Typography>
        </Card>
      </MainCard>

      {/* BOTTOM BAR */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 3, mb: 2 }}>
        <Button size="small" startIcon={<IconArrowLeft size={16} />} onClick={() => navigate('/helpchat/mapa-interativo')} sx={{ textTransform: 'none' }}>
          Voltar ao Mapa
        </Button>
        <Button variant="contained" startIcon={<IconDeviceFloppy size={16} />} onClick={handleSaveAreaOfOperation} disabled={savingConfig}>
          {savingConfig ? 'Salvando...' : 'Salvar Configurações'}
        </Button>
      </Box>

      {/* DIALOG DE CONFIRMAÇÃO — ALTERAÇÃO DE CARGO POLÍTICO */}
      <Dialog open={confirmDialogOpen} onClose={handleCancelRoleChange}>
        <DialogTitle>Confirmar Alteração de Cargo</DialogTitle>
        <DialogContent>
          <Typography>
            Alterar o cargo político irá redefinir toda a configuração de área de atuação (estado, cidade e cidades de foco).
            Deseja continuar?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelRoleChange}>Cancelar</Button>
          <Button variant="contained" color="warning" onClick={handleConfirmRoleChange}>Confirmar Alteração</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
