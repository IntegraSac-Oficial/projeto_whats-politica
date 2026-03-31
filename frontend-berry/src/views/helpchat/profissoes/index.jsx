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
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import { IconSearch, IconPlus, IconTrash, IconPencil, IconRefresh, IconBriefcase } from '@tabler/icons-react';

// ==============================|| DEFAULT PROFESSIONS ||============================== //

const DEFAULT_PROFESSIONS = [
  'Administrador(a)', 'Advogado', 'Agente Comunitário de Saúde', 'Agente de Defesa Sanitária',
  'Agente Penitenciário', 'Agricultor(a)', 'Agrônomo(a)', 'Ambulante', 'Analista de Sistemas',
  'Arquiteto(a)', 'Arquivista', 'Assistente Social', 'Atleta', 'Auditor(a)', 'Bancário(a)',
  'Bibliotecário(a)', 'Biólogo(a)', 'Biomédico(a)', 'Bombeiro(a)', 'Cabeleireiro(a)',
  'Caminhoneiro(a)', 'Carpinteiro(a)', 'Carteiro(a)', 'Cientista', 'Comerciante',
  'Comissário(a) de Bordo', 'Comunicador(a) Social', 'Contador(a)', 'Cozinheiro(a)',
  'Delegado(a)', 'Dentista', 'Designer', 'Economista', 'Eletricista', 'Empresário(a)',
  'Enfermeiro(a)', 'Engenheiro(a)', 'Escritor(a)', 'Estagiário(a)', 'Estudante',
  'Farmacêutico(a)', 'Fisioterapeuta', 'Fotógrafo(a)', 'Funcionário(a) Público(a)',
  'Garçom/Garçonete', 'Geógrafo(a)', 'Geólogo(a)', 'Jornalista', 'Juiz(a)',
  'Mecânico(a)', 'Médico(a)', 'Militar', 'Motorista', 'Músico(a)',
  'Nutricionista', 'Operador(a) de Máquinas', 'Padeiro(a)', 'Pastor(a)',
  'Pedagogo(a)', 'Pedreiro(a)', 'Pescador(a)', 'Piloto', 'Pintor(a)',
  'Policial', 'Político(a)', 'Professor(a)', 'Programador(a)', 'Promotor(a)',
  'Psicólogo(a)', 'Publicitário(a)', 'Químico(a)', 'Radialista', 'Recepcionista',
  'Secretário(a)', 'Segurança', 'Servidor(a) Público(a)', 'Sociólogo(a)',
  'Soldador(a)', 'Técnico(a) de Enfermagem', 'Técnico(a) em Informática',
  'Telefonista', 'Terapeuta Ocupacional', 'Torneiro(a) Mecânico(a)',
  'Tradutor(a)', 'Vendedor(a)', 'Vereador(a)', 'Veterinário(a)', 'Vigilante',
  'Zelador(a)', 'Zootecnista', 'Aposentado(a)', 'Autônomo(a)',
  'Desempregado(a)', 'Do Lar', 'Menor Aprendiz', 'Outro(a)'
];

// ==============================|| PROFISSÕES PAGE ||============================== //

const ProfissoesPage = () => {
  const theme = useTheme();
  const [professions, setProfessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newProfession, setNewProfession] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchProfessions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/settings/professions');
      const list = data?.value ? JSON.parse(data.value) : DEFAULT_PROFESSIONS;
      setProfessions(Array.isArray(list) ? list.sort() : DEFAULT_PROFESSIONS.sort());
    } catch {
      setProfessions(DEFAULT_PROFESSIONS.sort());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProfessions(); }, [fetchProfessions]);

  const saveProfessions = useCallback(async (list) => {
    try {
      await api.put('/settings/professions', { value: JSON.stringify(list) });
    } catch (err) {
      console.error('Error saving professions:', err);
    }
  }, []);

  const handleAdd = async () => {
    const trimmed = newProfession.trim();
    if (!trimmed || professions.includes(trimmed)) return;
    setSaving(true);
    const updated = [...professions, trimmed].sort();
    setProfessions(updated);
    setNewProfession('');
    await saveProfessions(updated);
    setSaving(false);
  };

  const handleDelete = async (item) => {
    const updated = professions.filter(p => p !== item);
    setProfessions(updated);
    await saveProfessions(updated);
  };

  const handleRestore = async () => {
    setSaving(true);
    const sorted = [...DEFAULT_PROFESSIONS].sort();
    setProfessions(sorted);
    await saveProfessions(sorted);
    setSaving(false);
  };

  const filtered = useMemo(() => {
    if (!search) return professions;
    return professions.filter(p => p.toLowerCase().includes(search.toLowerCase()));
  }, [professions, search]);

  return (
    <Grid container spacing={gridSpacing}>
      <Grid size={12}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <IconBriefcase size={28} stroke={1.5} color={theme.palette.primary.main} />
            <Box>
              <Typography variant="h3">Profissões</Typography>
              <Typography variant="body2" color="textSecondary">Gerencie as profissões disponíveis para cadastro de contatos</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={2} alignItems="center">
            <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 600 }}>{professions.length} profissões</Typography>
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
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>Adicionar profissão</Typography>
              <Stack direction="row" spacing={1.5}>
                <TextField
                  fullWidth size="small" placeholder="Nome da nova profissão..."
                  value={newProfession} onChange={(e) => setNewProfession(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                />
                <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={handleAdd} disabled={saving || !newProfession.trim()}>
                  Adicionar
                </Button>
              </Stack>
            </Box>

            <Divider />

            {/* Search */}
            <TextField
              fullWidth size="small" placeholder="Buscar profissão..."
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
                  <ListItem key={item} divider={idx < filtered.length - 1} sx={{ py: 1, px: 1 }}>
                    <ListItemText
                      primary={
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="caption" color="textSecondary" sx={{ minWidth: 24 }}>{idx + 1}.</Typography>
                          <Typography variant="body1">{item}</Typography>
                        </Stack>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Tooltip title="Remover">
                        <IconButton size="small" color="error" onClick={() => handleDelete(item)}>
                          <IconTrash size={16} stroke={1.5} />
                        </IconButton>
                      </Tooltip>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            )}

            <Typography variant="caption" color="textSecondary" align="center">
              {filtered.length} profissões cadastradas
            </Typography>
          </Stack>
        </MainCard>
      </Grid>
    </Grid>
  );
};

export default ProfissoesPage;
