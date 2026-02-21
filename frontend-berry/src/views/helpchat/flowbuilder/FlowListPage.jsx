import { useEffect, useState, useCallback, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import useConfig from 'hooks/useConfig';
import api from 'services/api';
import { useNavigate } from 'react-router-dom';

// assets
import { IconPlus, IconSearch, IconEdit, IconTrash, IconSitemap } from '@tabler/icons-react';

// ==============================|| FLOWBUILDER - LIST PAGE ||============================== //

export default function FlowListPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { state: { borderRadius } } = useConfig();

  const [flows, setFlows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newFlowName, setNewFlowName] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [flowToDelete, setFlowToDelete] = useState(null);

  const fetchFlows = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/flowbuilder');
      setFlows(data.flows || data || []);
    } catch (err) {
      console.error(err);
      setFlows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFlows(); }, [fetchFlows]);

  const filteredFlows = useMemo(() => {
    if (!search.trim()) return flows;
    const s = search.toLowerCase();
    return flows.filter(f => f.name?.toLowerCase().includes(s));
  }, [flows, search]);

  const stats = useMemo(() => {
    const total = flows.length;
    const active = flows.filter(f => f.isActive).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [flows]);

  const handleCreate = async () => {
    if (!newFlowName.trim()) return;
    try {
      const { data } = await api.post('/flowbuilder', { name: newFlowName.trim() });
      setNewFlowName('');
      setCreateDialogOpen(false);
      // Navigate directly to the new flow editor
      navigate(`/helpchat/flowbuilder/${data.id}`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!flowToDelete) return;
    try {
      await api.delete(`/flowbuilder/${flowToDelete.id}`);
      setFlows(prev => prev.filter(f => f.id !== flowToDelete.id));
    } catch (err) {
      console.error(err);
    } finally {
      setFlowToDelete(null);
      setDeleteConfirmOpen(false);
    }
  };

  const handleToggleActive = async (flow) => {
    try {
      await api.put(`/flowbuilder/${flow.id}`, { ...flow, isActive: !flow.isActive });
      setFlows(prev => prev.map(f => f.id === flow.id ? { ...f, isActive: !f.isActive } : f));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <MainCard
      title={
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Typography variant="h3">FlowBuilder</Typography>
          <Chip label={stats.total} size="small" color="primary" />
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            size="small"
            placeholder="Buscar fluxo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={18} stroke={1.5} />
                  </InputAdornment>
                )
              }
            }}
            sx={{ width: 220 }}
          />
          <Tooltip title="Novo Fluxo">
            <Avatar
              variant="rounded"
              sx={{
                width: 34,
                height: 34,
                bgcolor: 'primary.light',
                color: 'primary.dark',
                cursor: 'pointer',
                borderRadius: `${borderRadius}px`,
                '&:hover': { bgcolor: 'primary.dark', color: 'primary.light' }
              }}
              onClick={() => setCreateDialogOpen(true)}
            >
              <IconPlus size={20} stroke={1.5} />
            </Avatar>
          </Tooltip>
        </Stack>
      }
    >
      {/* Stats chips */}
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <Chip label={`${stats.active} Ativos`} size="small" color="success" variant="outlined" />
        <Chip label={`${stats.inactive} Inativos`} size="small" color="default" variant="outlined" />
      </Stack>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : filteredFlows.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <IconSitemap size={48} stroke={1} color={theme.palette.text.secondary} style={{ opacity: 0.4 }} />
          <Typography color="textSecondary" sx={{ mt: 1 }}>
            {flows.length === 0 ? 'Nenhum fluxo criado' : 'Nenhum fluxo encontrado'}
          </Typography>
          {flows.length === 0 && (
            <Button variant="contained" startIcon={<IconPlus size={18} />} sx={{ mt: 2 }} onClick={() => setCreateDialogOpen(true)}>
              Criar Primeiro Fluxo
            </Button>
          )}
        </Box>
      ) : (
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nome</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Ativo</TableCell>
                <TableCell align="center" sx={{ width: 120 }}>Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredFlows.map((flow) => (
                <TableRow
                  key={flow.id}
                  hover
                  sx={{ cursor: 'pointer', '&:last-child td': { border: 0 } }}
                  onClick={() => navigate(`/helpchat/flowbuilder/${flow.id}`)}
                >
                  <TableCell>
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 36,
                          height: 36,
                          bgcolor: flow.isActive ? 'primary.light' : 'grey.100',
                          color: flow.isActive ? 'primary.dark' : 'grey.500'
                        }}
                      >
                        <IconSitemap size={20} stroke={1.5} />
                      </Avatar>
                      <Typography variant="subtitle1" fontWeight={500}>{flow.name}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      size="small"
                      label={flow.isActive ? 'Ativo' : 'Inativo'}
                      color={flow.isActive ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                    <Switch
                      size="small"
                      checked={!!flow.isActive}
                      onChange={() => handleToggleActive(flow)}
                      color="success"
                    />
                  </TableCell>
                  <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                    <Stack direction="row" spacing={0.5} justifyContent="center">
                      <Tooltip title="Editar">
                        <IconButton size="small" color="primary" onClick={() => navigate(`/helpchat/flowbuilder/${flow.id}`)}>
                          <IconEdit size={18} stroke={1.5} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Excluir">
                        <IconButton size="small" color="error" onClick={() => { setFlowToDelete(flow); setDeleteConfirmOpen(true); }}>
                          <IconTrash size={18} stroke={1.5} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Novo Fluxo</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Nome do Fluxo"
            value={newFlowName}
            onChange={(e) => setNewFlowName(e.target.value)}
            sx={{ mt: 1 }}
            onKeyPress={(e) => e.key === 'Enter' && handleCreate()}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!newFlowName.trim()}>Criar</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Tem certeza que deseja excluir o fluxo "{flowToDelete?.name}"? Esta ação não pode ser desfeita.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
}
