import { useEffect, useState, useCallback } from 'react';
import { enqueueSnackbar } from 'notistack';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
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
import api from 'services/api';

// assets
import { IconPlus, IconEdit, IconTrash, IconPlant } from '@tabler/icons-react';

export default function AttendanceCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', color: '#2196f3' });
  const [saving, setSaving] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/attendance-categories');
      setCategories(data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleSeed = async () => {
    try {
      const { data } = await api.post('/attendance-categories/seed');
      setCategories(Array.isArray(data) ? data : []);
      enqueueSnackbar('Categorias padrão criadas', { variant: 'success' });
    } catch (err) { enqueueSnackbar('Erro ao criar categorias padrão', { variant: 'error' }); }
  };

  const handleSave = async () => {
    if (!form.name?.trim()) { enqueueSnackbar('Nome é obrigatório', { variant: 'warning' }); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/attendance-categories/${editing.id}`, form);
        enqueueSnackbar('Categoria atualizada', { variant: 'success' });
      } else {
        await api.post('/attendance-categories', form);
        enqueueSnackbar('Categoria criada', { variant: 'success' });
      }
      setDialogOpen(false);
      setEditing(null);
      fetchCategories();
    } catch (err) { enqueueSnackbar(err?.response?.data?.error || 'Erro ao salvar', { variant: 'error' }); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/attendance-categories/${id}`);
      enqueueSnackbar('Categoria removida', { variant: 'success' });
      fetchCategories();
    } catch (err) { enqueueSnackbar(err?.response?.data?.error || 'Erro ao remover', { variant: 'error' }); }
  };

  const openNew = () => { setEditing(null); setForm({ name: '', color: '#2196f3' }); setDialogOpen(true); };
  const openEdit = (cat) => { setEditing(cat); setForm({ name: cat.name, color: cat.color || '#2196f3' }); setDialogOpen(true); };

  return (
    <MainCard
      title="Categorias de Atendimento"
      secondary={
        <Stack direction="row" spacing={1}>
          {categories.length === 0 && (
            <Button size="small" startIcon={<IconPlant size={16} />} onClick={handleSeed}>Criar Padrão</Button>
          )}
          <Button variant="contained" size="small" startIcon={<IconPlus size={16} />} onClick={openNew}>Nova Categoria</Button>
        </Stack>
      }
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Gerencie as categorias usadas nos atendimentos. Essas categorias aparecem no filtro e no cadastro de atendimentos.
      </Typography>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Cor</TableCell>
              <TableCell>Nome</TableCell>
              <TableCell>Padrão</TableCell>
              <TableCell align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 4 }}>
                    Nenhuma categoria cadastrada. Clique em "Criar Padrão" para adicionar as categorias iniciais.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : categories.map((cat) => (
              <TableRow key={cat.id} hover>
                <TableCell>
                  <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: cat.color || '#9e9e9e' }} />
                </TableCell>
                <TableCell><Typography variant="body2" fontWeight={500}>{cat.name}</Typography></TableCell>
                <TableCell>{cat.isDefault ? <Chip label="Padrão" size="small" color="info" /> : '-'}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Editar"><IconButton size="small" onClick={() => openEdit(cat)}><IconEdit size={16} /></IconButton></Tooltip>
                  {!cat.isDefault && (
                    <Tooltip title="Excluir"><IconButton size="small" color="error" onClick={() => handleDelete(cat.id)}><IconTrash size={16} /></IconButton></Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editing ? 'Editar Categoria' : 'Nova Categoria'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Nome *" value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))} fullWidth size="small" />
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField label="Cor" type="color" value={form.color} onChange={(e) => setForm(p => ({ ...p, color: e.target.value }))} sx={{ width: 100 }} size="small" />
              <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: form.color, border: '2px solid #e0e0e0' }} />
              <Typography variant="caption" color="text.secondary">{form.color}</Typography>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)} variant="outlined">Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
}
