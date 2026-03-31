import { useEffect, useState, useCallback, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import { IconSearch, IconPlus, IconTrash, IconRefresh, IconCrown } from '@tabler/icons-react';

// ==============================|| DEFAULT TREATMENTS ||============================== //

const DEFAULT_TREATMENTS = [
  { abbr: 'Sr.', desc: 'Senhor' },
  { abbr: 'Sra.', desc: 'Senhora' },
  { abbr: 'Dr.', desc: 'Doutor' },
  { abbr: 'Dra.', desc: 'Doutora' },
  { abbr: 'Prof.', desc: 'Professor(a)' },
  { abbr: 'D.', desc: 'Dom / Dona' },
  { abbr: 'Ilmo.', desc: 'Ilustríssimo' },
  { abbr: 'Ilma.', desc: 'Ilustríssima' },
  { abbr: 'M. Juiz', desc: 'Meritíssimo Juiz' },
  { abbr: 'V. Ex.ª', desc: 'Vossa Excelência' },
  { abbr: 'V. S.ª', desc: 'Vossa Senhoria' },
  { abbr: 'V. Mag.ª', desc: 'Vossa Magnificência' },
  { abbr: 'V. Rev.ª', desc: 'Vossa Reverendíssima' },
  { abbr: 'V. Em.ª', desc: 'Vossa Eminência' },
  { abbr: 'V. A.', desc: 'Vossa Alteza' },
  { abbr: 'V. M.', desc: 'Vossa Majestade' },
  { abbr: 'Exmo.', desc: 'Excelentíssimo' },
  { abbr: 'Exma.', desc: 'Excelentíssima' },
  { abbr: 'Eng.', desc: 'Engenheiro(a)' },
  { abbr: 'Arq.', desc: 'Arquiteto(a)' },
  { abbr: 'Cel.', desc: 'Coronel' },
  { abbr: 'Cap.', desc: 'Capitão' },
  { abbr: 'Ten.', desc: 'Tenente' },
  { abbr: 'Sgt.', desc: 'Sargento' },
  { abbr: 'Dep.', desc: 'Deputado(a)' },
  { abbr: 'Sen.', desc: 'Senador(a)' },
  { abbr: 'Ver.', desc: 'Vereador(a)' },
  { abbr: 'Gov.', desc: 'Governador(a)' },
  { abbr: 'Pref.', desc: 'Prefeito(a)' },
  { abbr: 'Min.', desc: 'Ministro(a)' },
];

const ABBR_COLORS = {
  'Sr.': '#1565c0', 'Sra.': '#1565c0', 'Dr.': '#6a1b9a', 'Dra.': '#6a1b9a',
  'Prof.': '#2e7d32', 'D.': '#00838f', 'Ilmo.': '#4527a0', 'Ilma.': '#4527a0',
  'M. Juiz': '#e65100', 'V. Ex.ª': '#e65100',
};
const getAbbrColor = (abbr) => ABBR_COLORS[abbr] || '#ef6c00';

// ==============================|| TRATAMENTOS PAGE ||============================== //

const TratamentosPage = () => {
  const theme = useTheme();
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newAbbr, setNewAbbr] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchTreatments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/settings/treatments');
      const list = data?.value ? JSON.parse(data.value) : DEFAULT_TREATMENTS;
      setTreatments(Array.isArray(list) ? list : DEFAULT_TREATMENTS);
    } catch {
      setTreatments(DEFAULT_TREATMENTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTreatments(); }, [fetchTreatments]);

  const saveTreatments = useCallback(async (list) => {
    try {
      await api.put('/settings/treatments', { value: JSON.stringify(list) });
    } catch (err) {
      console.error('Error saving treatments:', err);
    }
  }, []);

  const handleAdd = async () => {
    const abbr = newAbbr.trim();
    const desc = newDesc.trim();
    if (!abbr || !desc) return;
    if (treatments.some(t => t.abbr === abbr)) return;
    setSaving(true);
    const updated = [...treatments, { abbr, desc }];
    setTreatments(updated);
    setNewAbbr('');
    setNewDesc('');
    await saveTreatments(updated);
    setSaving(false);
  };

  const handleDelete = async (abbr) => {
    const updated = treatments.filter(t => t.abbr !== abbr);
    setTreatments(updated);
    await saveTreatments(updated);
  };

  const handleRestore = async () => {
    setSaving(true);
    setTreatments(DEFAULT_TREATMENTS);
    await saveTreatments(DEFAULT_TREATMENTS);
    setSaving(false);
  };

  const filtered = useMemo(() => {
    if (!search) return treatments;
    const s = search.toLowerCase();
    return treatments.filter(t => t.abbr.toLowerCase().includes(s) || t.desc.toLowerCase().includes(s));
  }, [treatments, search]);

  return (
    <Grid container spacing={gridSpacing}>
      <Grid size={12}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <IconCrown size={28} stroke={1.5} color={theme.palette.warning.main} />
            <Box>
              <Typography variant="h3">Tratamentos</Typography>
              <Typography variant="body2" color="textSecondary">Gerencie os pronomes de tratamento disponíveis para contatos</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={2} alignItems="center">
            <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 600 }}>{treatments.length} tratamentos</Typography>
            <Button variant="text" startIcon={<IconRefresh size={16} />} onClick={handleRestore} disabled={saving}>
              Restaurar padrão
            </Button>
          </Stack>
        </Stack>
      </Grid>

      <Grid size={{ xs: 12, md: 8 }} sx={{ mx: 'auto' }}>
        <MainCard>
          <Stack spacing={2.5}>
            {/* Add form */}
            <Box>
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>Adicionar tratamento</Typography>
              <Stack direction="row" spacing={1.5}>
                <TextField
                  size="small" placeholder="Abreviação (ex: Dr.)"
                  value={newAbbr} onChange={(e) => setNewAbbr(e.target.value)}
                  sx={{ width: 180 }}
                />
                <TextField
                  fullWidth size="small" placeholder="Descrição (ex: Doutor)"
                  value={newDesc} onChange={(e) => setNewDesc(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                />
                <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={handleAdd} disabled={saving || !newAbbr.trim() || !newDesc.trim()}>
                  Adicionar
                </Button>
              </Stack>
            </Box>

            <Divider />

            {/* Search */}
            <TextField
              fullWidth size="small" placeholder="Buscar tratamento..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start"><IconSearch size={18} stroke={1.5} /></InputAdornment>
              }}
            />

            {/* List */}
            {loading ? (
              <Stack alignItems="center" sx={{ py: 4 }}><CircularProgress size={30} /></Stack>
            ) : (
              <List disablePadding>
                {filtered.map((item, idx) => (
                  <ListItem key={item.abbr} divider={idx < filtered.length - 1} sx={{ py: 1.25, px: 1 }}>
                    <ListItemText
                      primary={
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Chip
                            label={item.abbr}
                            size="small"
                            sx={{
                              bgcolor: getAbbrColor(item.abbr),
                              color: '#fff',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              minWidth: 55,
                              justifyContent: 'center',
                            }}
                          />
                          <Typography variant="body1">{item.desc}</Typography>
                        </Stack>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Tooltip title="Remover">
                        <IconButton size="small" color="error" onClick={() => handleDelete(item.abbr)}>
                          <IconTrash size={16} stroke={1.5} />
                        </IconButton>
                      </Tooltip>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            )}

            <Typography variant="caption" color="textSecondary" align="center">
              {filtered.length} tratamentos cadastrados
            </Typography>
          </Stack>
        </MainCard>
      </Grid>
    </Grid>
  );
};

export default TratamentosPage;
