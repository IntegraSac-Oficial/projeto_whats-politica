import { useEffect, useState, useCallback } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';
import { enqueueSnackbar } from 'notistack';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Autocomplete from '@mui/material/Autocomplete';
import Checkbox from '@mui/material/Checkbox';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import MetricCard from 'views/helpchat/dashboard/components/MetricCard';
import api from 'services/api';

// assets
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconChecklist,
  IconClock,
  IconAlertTriangle,
  IconCircleCheck
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const priorityConfig = {
  baixa: { label: 'Baixa', color: 'default' },
  media: { label: 'Média', color: 'info' },
  alta: { label: 'Alta', color: 'warning' },
  urgente: { label: 'Urgente', color: 'error' }
};

const statusConfig = {
  pendente: { label: 'Pendente', color: 'warning' },
  em_andamento: { label: 'Em Andamento', color: 'info' },
  concluida: { label: 'Concluída', color: 'success' },
  atrasada: { label: 'Atrasada', color: 'error' }
};

// ==============================|| TASK FORM DIALOG ||============================== //

function TaskFormDialog({ open, onClose, task, onSaved }) {
  const [form, setForm] = useState({
    title: '', description: '', dueDate: '', priority: 'media', status: 'pendente',
    userId: '', contactId: null, chamadoId: null, politicalEventId: null, items: []
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [chamados, setChamados] = useState([]);
  const [chamadoSearch, setChamadoSearch] = useState('');
  const [loadingChamados, setLoadingChamados] = useState(false);
  const [events, setEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState('');
  const [loadingEvents, setLoadingEvents] = useState(false);

  // Load users
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const { data } = await api.get('/users/', { params: { pageNumber: 1 } });
        setUsers(data.users || []);
      } catch { setUsers([]); }
    };
    if (open) loadUsers();
  }, [open]);

  // Populate form on open
  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        dueDate: task.dueDate || '',
        priority: task.priority || 'media',
        status: task.status || 'pendente',
        userId: task.userId || '',
        contactId: task.contactId || null,
        chamadoId: task.chamadoId || null,
        politicalEventId: task.politicalEventId || null,
        items: (task.items || []).map(i => ({ id: i.id, text: i.text, completed: i.completed, position: i.position }))
      });
      if (task.contact) setContacts([task.contact]);
      if (task.chamado) setChamados([task.chamado]);
      if (task.politicalEvent) setEvents([task.politicalEvent]);
    } else {
      setForm({
        title: '', description: '', dueDate: moment().format('YYYY-MM-DD'), priority: 'media',
        status: 'pendente', userId: '', contactId: null, chamadoId: null, politicalEventId: null, items: []
      });
      setContacts([]); setChamados([]); setEvents([]);
    }
    setErrors({});
  }, [task, open]);

  // Contact search
  useEffect(() => {
    if (!contactSearch || contactSearch.length < 2) return;
    const timer = setTimeout(async () => {
      setLoadingContacts(true);
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: contactSearch, pageNumber: 1 } });
        setContacts(data.contacts || []);
      } catch { setContacts([]); }
      finally { setLoadingContacts(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearch]);

  // Chamado search
  useEffect(() => {
    if (!chamadoSearch || chamadoSearch.length < 2) return;
    const timer = setTimeout(async () => {
      setLoadingChamados(true);
      try {
        const { data } = await api.get('/chamados', { params: { searchParam: chamadoSearch, pageNumber: 1 } });
        setChamados(data.records || []);
      } catch { setChamados([]); }
      finally { setLoadingChamados(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [chamadoSearch]);

  // Political event search
  useEffect(() => {
    if (!eventSearch || eventSearch.length < 2) return;
    const timer = setTimeout(async () => {
      setLoadingEvents(true);
      try {
        const { data } = await api.get('/political-events', { params: { searchParam: eventSearch, pageNumber: 1 } });
        setEvents(data.records || []);
      } catch { setEvents([]); }
      finally { setLoadingEvents(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [eventSearch]);

  const validate = () => {
    const errs = {};
    if (!form.title?.trim()) errs.title = 'Título é obrigatório';
    if (!form.dueDate) errs.dueDate = 'Prazo é obrigatório';
    if (!form.priority) errs.priority = 'Prioridade é obrigatória';
    if (!form.userId) errs.userId = 'Responsável é obrigatório';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        userId: Number(form.userId),
        items: form.items.map((item, idx) => ({
          ...(item.id ? { id: item.id } : {}),
          text: item.text,
          completed: item.completed || false,
          position: idx
        }))
      };
      if (task?.id) {
        await api.put(`/team-tasks/${task.id}`, payload);
        enqueueSnackbar('Tarefa atualizada com sucesso', { variant: 'success' });
      } else {
        await api.post('/team-tasks', payload);
        enqueueSnackbar('Tarefa criada com sucesso', { variant: 'success' });
      }
      onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving task:', err);
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao salvar tarefa', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const addItem = () => {
    setForm(prev => ({ ...prev, items: [...prev.items, { text: '', completed: false, position: prev.items.length }] }));
  };

  const removeItem = (idx) => {
    setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  };

  const updateItem = (idx, field, value) => {
    setForm(prev => ({
      ...prev,
      items: prev.items.map((item, i) => i === idx ? { ...item, [field]: value } : item)
    }));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack spacing={0.5}>
          <Typography variant="h3">{task?.id ? 'Editar Tarefa' : 'Nova Tarefa'}</Typography>
          <Typography variant="caption" color="text.secondary">Preencha os dados da tarefa da equipe.</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <TextField
            label="Título *"
            value={form.title}
            onChange={handleChange('title')}
            error={!!errors.title}
            helperText={errors.title}
            fullWidth
          />
          <TextField
            label="Descrição"
            value={form.description}
            onChange={handleChange('description')}
            fullWidth
            multiline
            rows={3}
          />
          <Stack direction="row" spacing={2}>
            <TextField
              label="Prazo *"
              type="date"
              value={form.dueDate}
              onChange={handleChange('dueDate')}
              error={!!errors.dueDate}
              helperText={errors.dueDate}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Prioridade *"
              select
              value={form.priority}
              onChange={handleChange('priority')}
              error={!!errors.priority}
              helperText={errors.priority}
              fullWidth
            >
              <MenuItem value="baixa">Baixa</MenuItem>
              <MenuItem value="media">Média</MenuItem>
              <MenuItem value="alta">Alta</MenuItem>
              <MenuItem value="urgente">Urgente</MenuItem>
            </TextField>
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Status"
              select
              value={form.status}
              onChange={handleChange('status')}
              fullWidth
            >
              <MenuItem value="pendente">Pendente</MenuItem>
              <MenuItem value="em_andamento">Em Andamento</MenuItem>
              <MenuItem value="concluida">Concluída</MenuItem>
              <MenuItem value="atrasada">Atrasada</MenuItem>
            </TextField>
            <TextField
              label="Responsável *"
              select
              value={form.userId}
              onChange={handleChange('userId')}
              error={!!errors.userId}
              helperText={errors.userId}
              fullWidth
            >
              {users.map(u => (
                <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
              ))}
            </TextField>
          </Stack>

          {/* Optional links */}
          <Autocomplete
            size="small"
            options={contacts}
            getOptionLabel={(opt) => opt.name || ''}
            loading={loadingContacts}
            onInputChange={(_, val) => setContactSearch(val)}
            onChange={(_, val) => setForm(p => ({ ...p, contactId: val?.id || null }))}
            value={contacts.find(c => c.id === form.contactId) || null}
            renderInput={(params) => <TextField {...params} label="Contato (opcional)" placeholder="Buscar contato..." />}
          />
          <Autocomplete
            size="small"
            options={chamados}
            getOptionLabel={(opt) => opt.title || opt.subject || ''}
            loading={loadingChamados}
            onInputChange={(_, val) => setChamadoSearch(val)}
            onChange={(_, val) => setForm(p => ({ ...p, chamadoId: val?.id || null }))}
            value={chamados.find(c => c.id === form.chamadoId) || null}
            renderInput={(params) => <TextField {...params} label="Chamado (opcional)" placeholder="Buscar chamado..." />}
          />
          <Autocomplete
            size="small"
            options={events}
            getOptionLabel={(opt) => opt.title || ''}
            loading={loadingEvents}
            onInputChange={(_, val) => setEventSearch(val)}
            onChange={(_, val) => setForm(p => ({ ...p, politicalEventId: val?.id || null }))}
            value={events.find(e => e.id === form.politicalEventId) || null}
            renderInput={(params) => <TextField {...params} label="Evento Político (opcional)" placeholder="Buscar evento..." />}
          />

          {/* Checklist section */}
          <Box sx={{ bgcolor: '#f8f9fa', borderRadius: 2, p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Typography variant="subtitle2">Checklist</Typography>
              <Button size="small" startIcon={<IconPlus size={14} />} onClick={addItem}>Adicionar</Button>
            </Stack>
            {form.items.length === 0 ? (
              <Typography variant="caption" color="text.secondary">Nenhuma subtarefa adicionada.</Typography>
            ) : (
              <Stack spacing={1}>
                {form.items.map((item, idx) => (
                  <Stack key={idx} direction="row" spacing={1} alignItems="center">
                    <Checkbox
                      size="small"
                      checked={item.completed || false}
                      onChange={(e) => updateItem(idx, 'completed', e.target.checked)}
                    />
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Descrição da subtarefa"
                      value={item.text}
                      onChange={(e) => updateItem(idx, 'text', e.target.value)}
                      sx={{ textDecoration: item.completed ? 'line-through' : 'none' }}
                    />
                    <IconButton size="small" color="error" onClick={() => removeItem(idx)}>
                      <IconTrash size={16} />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined">Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Salvando...' : (task?.id ? 'Salvar Alterações' : 'Criar Tarefa')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| TAREFAS PAGE ||============================== //

export default function TarefasPage() {
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [tasksCount, setTasksCount] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(10);

  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterUserId, setFilterUserId] = useState('');
  const [dueDateStart, setDueDateStart] = useState('');
  const [dueDateEnd, setDueDateEnd] = useState('');

  // KPIs
  const [kpis, setKpis] = useState({ total: 0, pending: 0, overdue: 0, completedThisWeek: 0 });

  // Users for filter
  const [users, setUsers] = useState([]);

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // Fetch users for filter
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const { data } = await api.get('/users/', { params: { pageNumber: 1 } });
        setUsers(data.users || []);
      } catch { setUsers([]); }
    };
    loadUsers();
  }, []);

  const fetchKPIs = useCallback(async () => {
    try {
      const { data } = await api.get('/team-tasks/kpis');
      setKpis(data);
    } catch (err) { console.error('Error fetching KPIs:', err); }
  }, []);

  const fetchTasks = useCallback(async () => {
    try {
      const params = { pageNumber: page + 1 };
      if (filterStatus) params.status = filterStatus;
      if (filterPriority) params.priority = filterPriority;
      if (filterUserId) params.userId = filterUserId;
      if (dueDateStart) params.dueDateStart = dueDateStart;
      if (dueDateEnd) params.dueDateEnd = dueDateEnd;
      const { data } = await api.get('/team-tasks', { params });
      setTasks(data.records || []);
      setTasksCount(data.count || 0);
    } catch (err) { console.error('Error fetching tasks:', err); }
  }, [page, filterStatus, filterPriority, filterUserId, dueDateStart, dueDateEnd]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    await Promise.allSettled([fetchKPIs(), fetchTasks()]);
    setLoading(false);
  }, [fetchKPIs, fetchTasks]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const refreshData = () => { fetchKPIs(); fetchTasks(); };

  const handleEdit = async (taskRow) => {
    try {
      const { data } = await api.get(`/team-tasks/${taskRow.id}`);
      setEditingTask(data);
      setDialogOpen(true);
    } catch (err) {
      enqueueSnackbar('Erro ao carregar tarefa', { variant: 'error' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/team-tasks/${id}`);
      enqueueSnackbar('Tarefa removida', { variant: 'success' });
      refreshData();
    } catch (err) {
      enqueueSnackbar('Erro ao remover tarefa', { variant: 'error' });
    }
  };

  return (
    <>
      {/* HEADER */}
      <MainCard sx={{ mb: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h3" fontWeight={700}>Tarefas da Equipe</Typography>
            <Typography variant="body2" color="text.secondary">Gerencie as tarefas internas da equipe</Typography>
          </Box>
          <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => { setEditingTask(null); setDialogOpen(true); }}>
            Nova Tarefa
          </Button>
        </Stack>
      </MainCard>

      {/* KPI CARDS */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Total de Tarefas" value={kpis.total} icon={IconChecklist} gradient="#2196f3" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Pendentes" value={kpis.pending} icon={IconClock} gradient="#ff9800" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Atrasadas" value={kpis.overdue} icon={IconAlertTriangle} gradient="#f44336" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Concluídas na Semana" value={kpis.completedThisWeek} icon={IconCircleCheck} gradient="#4caf50" loading={loading} />
        </Grid>
      </Grid>

      {/* FILTERS */}
      <SubCard sx={{ mb: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <TextField
            label="Status"
            select
            size="small"
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setPage(0); }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="pendente">Pendente</MenuItem>
            <MenuItem value="em_andamento">Em Andamento</MenuItem>
            <MenuItem value="concluida">Concluída</MenuItem>
            <MenuItem value="atrasada">Atrasada</MenuItem>
          </TextField>
          <TextField
            label="Prioridade"
            select
            size="small"
            value={filterPriority}
            onChange={(e) => { setFilterPriority(e.target.value); setPage(0); }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">Todas</MenuItem>
            <MenuItem value="baixa">Baixa</MenuItem>
            <MenuItem value="media">Média</MenuItem>
            <MenuItem value="alta">Alta</MenuItem>
            <MenuItem value="urgente">Urgente</MenuItem>
          </TextField>
          <TextField
            label="Responsável"
            select
            size="small"
            value={filterUserId}
            onChange={(e) => { setFilterUserId(e.target.value); setPage(0); }}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">Todos</MenuItem>
            {users.map(u => (
              <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
            ))}
          </TextField>
          <TextField
            label="Prazo Início"
            type="date"
            size="small"
            value={dueDateStart}
            onChange={(e) => { setDueDateStart(e.target.value); setPage(0); }}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="Prazo Fim"
            type="date"
            size="small"
            value={dueDateEnd}
            onChange={(e) => { setDueDateEnd(e.target.value); setPage(0); }}
            InputLabelProps={{ shrink: true }}
          />
        </Stack>
      </SubCard>

      {/* TABLE */}
      <MainCard>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Título</TableCell>
                <TableCell>Responsável</TableCell>
                <TableCell>Prazo</TableCell>
                <TableCell>Prioridade</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                      Nenhuma tarefa encontrada
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : tasks.map((t) => (
                <TableRow key={t.id} hover>
                  <TableCell>{t.title}</TableCell>
                  <TableCell>{t.user?.name || '-'}</TableCell>
                  <TableCell sx={{ color: t.status === 'atrasada' ? 'error.main' : 'inherit', fontWeight: t.status === 'atrasada' ? 600 : 400 }}>
                    {t.dueDate ? moment(t.dueDate).format('DD/MM/YYYY') : '-'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={priorityConfig[t.priority]?.label || t.priority}
                      color={priorityConfig[t.priority]?.color || 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={statusConfig[t.status]?.label || t.status}
                      color={statusConfig[t.status]?.color || 'default'}
                      size="small"
                      variant={t.status === 'atrasada' ? 'filled' : 'outlined'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Editar">
                      <IconButton size="small" onClick={() => handleEdit(t)}>
                        <IconEdit size={16} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Excluir">
                      <IconButton size="small" color="error" onClick={() => handleDelete(t.id)}>
                        <IconTrash size={16} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={tasksCount}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10]}
        />
      </MainCard>

      {/* TASK FORM DIALOG */}
      <TaskFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        task={editingTask}
        onSaved={refreshData}
      />
    </>
  );
}
