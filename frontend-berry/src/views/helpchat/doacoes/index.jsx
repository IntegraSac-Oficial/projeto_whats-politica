import { useEffect, useState, useCallback } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';
import { enqueueSnackbar } from 'notistack';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import CardContent from '@mui/material/CardContent';
import Tooltip from '@mui/material/Tooltip';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Autocomplete from '@mui/material/Autocomplete';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import MetricCard from 'views/helpchat/dashboard/components/MetricCard';
import api from 'services/api';

// assets
import {
  IconCash,
  IconTrendingDown,
  IconScale,
  IconClock,
  IconPlus,
  IconFileText,
  IconFileTypePdf,
  IconEdit,
  IconTrash,
  IconSearch,
  IconUpload
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const formatCurrency = (value) =>
  Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const donationStatusConfig = {
  recebido: { label: 'Recebido', color: 'success' },
  prometido: { label: 'Prometido', color: 'warning' },
  aguardando: { label: 'Aguardando', color: 'info' }
};

const expenseStatusConfig = {
  paga: { label: 'Paga', color: 'success' },
  pendente: { label: 'Pendente', color: 'warning' },
  cancelada: { label: 'Cancelada', color: 'error' }
};

// ==============================|| DONATION FORM DIALOG ||============================== //

function DonationFormDialog({ open, onClose, donation, onSaved }) {
  const [form, setForm] = useState({ value: '', status: 'recebido', date: '', paymentMethod: 'pix', donor: '', notes: '', contactId: null });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [linkContact, setLinkContact] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(false);

  useEffect(() => {
    if (donation) {
      setForm({
        value: donation.value || '',
        status: donation.status || 'recebido',
        date: donation.date || '',
        paymentMethod: donation.paymentMethod || 'pix',
        donor: donation.donor || '',
        notes: donation.notes || '',
        contactId: donation.contactId || null
      });
      setLinkContact(!!donation.contactId);
    } else {
      setForm({ value: '', status: 'recebido', date: moment().format('YYYY-MM-DD'), paymentMethod: 'pix', donor: '', notes: '', contactId: null });
      setLinkContact(false);
    }
    setErrors({});
  }, [donation, open]);

  useEffect(() => {
    if (!linkContact || !contactSearch || contactSearch.length < 2) return;
    const timer = setTimeout(async () => {
      setLoadingContacts(true);
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: contactSearch, pageNumber: 1 } });
        setContacts(data.contacts || []);
      } catch { setContacts([]); }
      finally { setLoadingContacts(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearch, linkContact]);

  const validate = () => {
    const errs = {};
    if (!form.value || Number(form.value) <= 0) errs.value = 'Valor deve ser maior que zero';
    if (!linkContact && !form.donor?.trim()) errs.donor = 'Doador é obrigatório';
    if (linkContact && !form.contactId) errs.donor = 'Selecione um contato';
    if (!form.date) errs.date = 'Data é obrigatória';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, value: Number(form.value) };
      if (donation?.id) {
        await api.put(`/donations/${donation.id}`, payload);
        enqueueSnackbar('Doação atualizada com sucesso', { variant: 'success' });
      } else {
        await api.post('/donations', payload);
        enqueueSnackbar('Doação criada com sucesso', { variant: 'success' });
      }
      onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving donation:', err);
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao salvar doação', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack spacing={0.5}>
          <Typography variant="h3">{donation?.id ? 'Editar Doação' : 'Registrar Nova Doação'}</Typography>
          <Typography variant="caption" color="text.secondary">Adicione uma nova doação recebida ou prometida.</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Valor (R$)"
              type="number"
              value={form.value}
              onChange={handleChange('value')}
              error={!!errors.value}
              helperText={errors.value}
              fullWidth
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="Data"
              type="date"
              value={form.date}
              onChange={handleChange('date')}
              error={!!errors.date}
              helperText={errors.date}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Status"
              select
              value={form.status}
              onChange={handleChange('status')}
              fullWidth
            >
              <MenuItem value="recebido">✅ Recebido</MenuItem>
              <MenuItem value="prometido">🤝 Prometido</MenuItem>
              <MenuItem value="aguardando">⏳ Aguardando</MenuItem>
            </TextField>
            <TextField
              label="Forma de Pagamento"
              select
              value={form.paymentMethod}
              onChange={handleChange('paymentMethod')}
              fullWidth
            >
              <MenuItem value="pix">PIX</MenuItem>
              <MenuItem value="dinheiro">Dinheiro</MenuItem>
              <MenuItem value="cartao_credito">Cartão de Crédito</MenuItem>
              <MenuItem value="cartao_debito">Cartão de Débito</MenuItem>
              <MenuItem value="transferencia">Transferência</MenuItem>
              <MenuItem value="cheque">Cheque</MenuItem>
              <MenuItem value="boleto">Boleto</MenuItem>
            </TextField>
          </Stack>

          {/* Doador section */}
          <Box sx={{ bgcolor: '#f8f9fa', borderRadius: 2, p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
              <Typography variant="subtitle2">Doador</Typography>
              <FormControlLabel
                control={<Switch size="small" checked={linkContact} onChange={(e) => { setLinkContact(e.target.checked); if (!e.target.checked) setForm(p => ({ ...p, contactId: null })); }} />}
                label={<Typography variant="caption">Vincular a contato</Typography>}
                labelPlacement="start"
                sx={{ mr: 0 }}
              />
            </Stack>
            {linkContact ? (
              <Autocomplete
                size="small"
                options={contacts}
                getOptionLabel={(opt) => opt.name || ''}
                loading={loadingContacts}
                onInputChange={(_, val) => setContactSearch(val)}
                onChange={(_, val) => setForm(p => ({ ...p, contactId: val?.id || null, donor: val?.name || '' }))}
                value={contacts.find(c => c.id === form.contactId) || null}
                renderInput={(params) => (
                  <TextField {...params} placeholder="Buscar contato..." error={!!errors.donor} helperText={errors.donor} />
                )}
              />
            ) : (
              <>
                <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
                  Doador avulso: Digite qualquer nome (Anônimo, Empresa, etc.)
                </Typography>
                <TextField
                  placeholder="Ex: Anônimo, João da Silva, Empresa ABC"
                  value={form.donor}
                  onChange={handleChange('donor')}
                  error={!!errors.donor}
                  helperText={errors.donor}
                  fullWidth
                  size="small"
                />
              </>
            )}
          </Box>

          <TextField
            label="Observações"
            placeholder="Informações adicionais sobre a doação"
            value={form.notes}
            onChange={handleChange('notes')}
            fullWidth
            multiline
            rows={3}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined">Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Salvando...' : 'Registrar Doação'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| EXPENSE FORM DIALOG ||============================== //

function ExpenseFormDialog({ open, onClose, expense, onSaved }) {
  const [form, setForm] = useState({ value: '', status: 'pendente', date: '', category: '', supplier: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [newSupplierOpen, setNewSupplierOpen] = useState(false);
  const [newSupplierForm, setNewSupplierForm] = useState({ name: '', document: '' });

  useEffect(() => {
    if (expense) {
      setForm({
        value: expense.value || '',
        status: expense.status || 'pendente',
        date: expense.date || '',
        category: expense.category || '',
        supplier: expense.supplier || '',
        notes: expense.notes || ''
      });
    } else {
      setForm({ value: '', status: 'pendente', date: moment().format('YYYY-MM-DD'), category: '', supplier: '', notes: '' });
    }
    setErrors({});
  }, [expense, open]);

  // Load saved suppliers from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('expense_suppliers') || '[]');
      setSuppliers(saved);
    } catch { setSuppliers([]); }
  }, [open]);

  const handleAddSupplier = () => {
    if (!newSupplierForm.name?.trim()) return;
    const entry = { name: newSupplierForm.name.trim(), document: newSupplierForm.document?.trim() || '' };
    const updated = [...suppliers, entry];
    setSuppliers(updated);
    localStorage.setItem('expense_suppliers', JSON.stringify(updated));
    setForm(p => ({ ...p, supplier: entry.name }));
    setNewSupplierForm({ name: '', document: '' });
    setNewSupplierOpen(false);
  };

  const validate = () => {
    const errs = {};
    if (!form.value || Number(form.value) <= 0) errs.value = 'Valor deve ser maior que zero';
    if (!form.supplier?.trim()) errs.supplier = 'Fornecedor é obrigatório';
    if (!form.date) errs.date = 'Data é obrigatória';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, value: Number(form.value) };
      if (expense?.id) {
        await api.put(`/expenses/${expense.id}`, payload);
        enqueueSnackbar('Despesa atualizada com sucesso', { variant: 'success' });
      } else {
        await api.post('/expenses', payload);
        enqueueSnackbar('Despesa criada com sucesso', { variant: 'success' });
      }
      onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving expense:', err);
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao salvar despesa', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack spacing={0.5}>
          <Typography variant="h3">{expense?.id ? 'Editar Despesa' : 'Nova Despesa'}</Typography>
          <Typography variant="caption" color="text.secondary">Registre uma nova despesa da campanha.</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Valor (R$) *"
              type="number"
              value={form.value}
              onChange={handleChange('value')}
              error={!!errors.value}
              helperText={errors.value}
              fullWidth
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="Data *"
              type="date"
              value={form.date}
              onChange={handleChange('date')}
              error={!!errors.date}
              helperText={errors.date}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Stack>

          <TextField
            label="Categoria"
            select
            value={form.category}
            onChange={handleChange('category')}
            fullWidth
          >
            <MenuItem value="">Sem categoria</MenuItem>
            <MenuItem value="material_grafico">Material Gráfico</MenuItem>
            <MenuItem value="transporte">Transporte</MenuItem>
            <MenuItem value="alimentacao">Alimentação</MenuItem>
            <MenuItem value="aluguel">Aluguel</MenuItem>
            <MenuItem value="pessoal">Pessoal / Equipe</MenuItem>
            <MenuItem value="publicidade">Publicidade</MenuItem>
            <MenuItem value="eventos">Eventos</MenuItem>
            <MenuItem value="juridico">Jurídico / Contábil</MenuItem>
            <MenuItem value="tecnologia">Tecnologia</MenuItem>
            <MenuItem value="outros">Outros</MenuItem>
          </TextField>

          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Autocomplete
              freeSolo
              size="small"
              fullWidth
              options={suppliers.map(s => s.name)}
              value={form.supplier}
              onInputChange={(_, val) => { setForm(p => ({ ...p, supplier: val })); if (errors.supplier) setErrors(p => ({ ...p, supplier: undefined })); }}
              renderInput={(params) => (
                <TextField {...params} label="Fornecedor *" placeholder="Sem fornecedor" error={!!errors.supplier} helperText={errors.supplier} />
              )}
            />
            <IconButton onClick={() => setNewSupplierOpen(true)} sx={{ mt: 0.5, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
              <IconPlus size={18} />
            </IconButton>
          </Stack>

          {/* New Supplier Mini-Dialog */}
          <Dialog open={newSupplierOpen} onClose={() => setNewSupplierOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle>
              <Stack spacing={0.5}>
                <Typography variant="h4">Novo Fornecedor</Typography>
                <Typography variant="caption" color="text.secondary">Adicione um novo fornecedor para suas despesas.</Typography>
              </Stack>
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <TextField label="Nome *" placeholder="Nome do fornecedor ou empresa" value={newSupplierForm.name} onChange={(e) => setNewSupplierForm(p => ({ ...p, name: e.target.value }))} fullWidth size="small" />
                <TextField label="CPF/CNPJ (opcional)" placeholder="000.000.000-00 ou 00.000.000/0000-00" value={newSupplierForm.document} onChange={(e) => setNewSupplierForm(p => ({ ...p, document: e.target.value }))} fullWidth size="small" />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => setNewSupplierOpen(false)} variant="outlined">Cancelar</Button>
              <Button variant="contained" onClick={handleAddSupplier} disabled={!newSupplierForm.name?.trim()}>Adicionar</Button>
            </DialogActions>
          </Dialog>

          <TextField
            label="Status"
            select
            value={form.status}
            onChange={handleChange('status')}
            fullWidth
          >
            <MenuItem value="pendente">⏳ Pendente</MenuItem>
            <MenuItem value="paga">✅ Paga</MenuItem>
            <MenuItem value="cancelada">❌ Cancelada</MenuItem>
          </TextField>

          <TextField
            label="Descrição"
            placeholder="Detalhes sobre a despesa..."
            value={form.notes}
            onChange={handleChange('notes')}
            fullWidth
            multiline
            rows={3}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined">Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Salvando...' : 'Registrar Despesa'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| DOACOES PAGE ||============================== //

export default function DoacoesPage() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [dataInicial, setDataInicial] = useState(moment().startOf('month').format('YYYY-MM-DD'));
  const [dataFinal, setDataFinal] = useState(moment().format('YYYY-MM-DD'));

  // KPIs
  const [kpis, setKpis] = useState({ totalDonations: 0, totalExpenses: 0, netBalance: 0, totalPromises: 0 });

  // Campaign Goal
  const [goal, setGoal] = useState(null);
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [goalForm, setGoalForm] = useState({ goalValue: '', description: '' });
  const [savingGoal, setSavingGoal] = useState(false);

  // Donations
  const [donations, setDonations] = useState([]);
  const [donationsCount, setDonationsCount] = useState(0);
  const [donationsPage, setDonationsPage] = useState(0);
  const [donationsSearch, setDonationsSearch] = useState('');
  const [donationDialogOpen, setDonationDialogOpen] = useState(false);
  const [editingDonation, setEditingDonation] = useState(null);

  // Expenses
  const [expenses, setExpenses] = useState([]);
  const [expensesCount, setExpensesCount] = useState(0);
  const [expensesPage, setExpensesPage] = useState(0);
  const [expensesSearch, setExpensesSearch] = useState('');
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  // OFX
  const [ofxTransactions, setOfxTransactions] = useState([]);
  const [ofxLoading, setOfxLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [ofxDialogOpen, setOfxDialogOpen] = useState(false);
  const [ofxSelected, setOfxSelected] = useState([]);

  // ===== FETCH =====
  const fetchKPIs = useCallback(async () => {
    try {
      const { data } = await api.get('/financial/kpis', { params: { dataInicial, dataFinal } });
      setKpis(data);
    } catch (err) { console.error('Error fetching KPIs:', err); }
  }, [dataInicial, dataFinal]);

  const fetchGoal = useCallback(async () => {
    try {
      const { data } = await api.get('/campaign-goals');
      setGoal(data);
    } catch (err) { console.error('Error fetching goal:', err); }
  }, []);

  const fetchDonations = useCallback(async () => {
    try {
      const { data } = await api.get('/donations', {
        params: { dataInicial, dataFinal, searchParam: donationsSearch, pageNumber: donationsPage + 1 }
      });
      setDonations(data.records || []);
      setDonationsCount(data.count || 0);
    } catch (err) { console.error('Error fetching donations:', err); }
  }, [dataInicial, dataFinal, donationsSearch, donationsPage]);

  const fetchExpenses = useCallback(async () => {
    try {
      const { data } = await api.get('/expenses', {
        params: { dataInicial, dataFinal, searchParam: expensesSearch, pageNumber: expensesPage + 1 }
      });
      setExpenses(data.records || []);
      setExpensesCount(data.count || 0);
    } catch (err) { console.error('Error fetching expenses:', err); }
  }, [dataInicial, dataFinal, expensesSearch, expensesPage]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    await Promise.allSettled([fetchKPIs(), fetchGoal(), fetchDonations(), fetchExpenses()]);
    setLoading(false);
  }, [fetchKPIs, fetchGoal, fetchDonations, fetchExpenses]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const refreshData = () => { fetchKPIs(); fetchDonations(); fetchExpenses(); };

  // ===== HANDLERS =====
  const handleDeleteDonation = async (id) => {
    try {
      await api.delete(`/donations/${id}`);
      enqueueSnackbar('Doação removida', { variant: 'success' });
      refreshData();
    } catch (err) { enqueueSnackbar('Erro ao remover doação', { variant: 'error' }); }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      enqueueSnackbar('Despesa removida', { variant: 'success' });
      refreshData();
    } catch (err) { enqueueSnackbar('Erro ao remover despesa', { variant: 'error' }); }
  };

  const handleSaveGoal = async () => {
    if (!goalForm.goalValue || Number(goalForm.goalValue) <= 0) {
      enqueueSnackbar('Valor da meta deve ser maior que zero', { variant: 'warning' });
      return;
    }
    setSavingGoal(true);
    try {
      await api.post('/campaign-goals', { goalValue: Number(goalForm.goalValue), description: goalForm.description });
      enqueueSnackbar('Meta salva com sucesso', { variant: 'success' });
      setGoalDialogOpen(false);
      fetchGoal();
      fetchKPIs();
    } catch (err) { enqueueSnackbar('Erro ao salvar meta', { variant: 'error' }); }
    finally { setSavingGoal(false); }
  };

  const handleOFXUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.ofx')) {
      enqueueSnackbar('Apenas arquivos OFX são aceitos', { variant: 'error' });
      return;
    }
    setOfxLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/financial/ofx', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setOfxTransactions(data.transactions || []);
      setOfxSelected((data.transactions || []).map((_, i) => i));
      enqueueSnackbar(`${data.transactions?.length || 0} transações encontradas`, { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao processar arquivo OFX', { variant: 'error' });
    } finally { setOfxLoading(false); }
    e.target.value = '';
  };

  const handleImportOFX = async () => {
    const toImport = ofxTransactions.filter((_, i) => ofxSelected.includes(i));
    if (!toImport.length) return;
    setImporting(true);
    try {
      let created = 0;
      for (const txn of toImport) {
        if (txn.type === 'credit') {
          await api.post('/donations', { value: txn.value, date: txn.date, donor: txn.description || 'Importação OFX', status: 'confirmada', paymentMethod: 'OFX', notes: `FITID: ${txn.fitId}` });
        } else {
          await api.post('/expenses', { value: txn.value, date: txn.date, supplier: txn.description || 'Importação OFX', status: 'paga', category: 'OFX', notes: `FITID: ${txn.fitId}` });
        }
        created++;
      }
      enqueueSnackbar(`${created} registros importados com sucesso`, { variant: 'success' });
      setOfxTransactions([]);
      setOfxSelected([]);
      setOfxDialogOpen(false);
      refreshData();
    } catch (err) { enqueueSnackbar('Erro ao importar transações', { variant: 'error' }); }
    finally { setImporting(false); }
  };

  const handleExportPDF = async () => {
    try {
      const response = await api.get('/financial/report', { params: { dataInicial, dataFinal }, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `fluxo-de-caixa-${dataInicial}-${dataFinal}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) { enqueueSnackbar('Erro ao gerar relatório PDF', { variant: 'error' }); }
  };

  // ===== COMPUTED =====
  const goalPercentage = goal?.goalValue > 0 ? Math.min(100, (kpis.totalDonations / Number(goal.goalValue)) * 100) : 0;
  const goalRemaining = goal?.goalValue > 0 ? Math.max(0, Number(goal.goalValue) - kpis.totalDonations) : 0;

  // ===== RENDER =====
  return (
    <>
      {/* HEADER */}
      <MainCard sx={{ mb: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h3" fontWeight={700}>Dashboard Financeiro</Typography>
            <Typography variant="body2" color="text.secondary">Acompanhe a arrecadação, despesas e contribuições financeiras da campanha</Typography>
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <TextField label="Data Inicial" type="date" size="small" value={dataInicial} onChange={(e) => setDataInicial(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField label="Data Final" type="date" size="small" value={dataFinal} onChange={(e) => setDataFinal(e.target.value)} InputLabelProps={{ shrink: true }} />
            <Button variant="outlined" size="small" startIcon={<IconFileTypePdf size={16} />} onClick={handleExportPDF}>Fluxo de Caixa PDF</Button>
          </Stack>
        </Stack>
      </MainCard>

      {/* KPI CARDS */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Arrecadação Total" value={formatCurrency(kpis.totalDonations)} icon={IconCash} gradient="#4caf50" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Despesas Pagas" value={formatCurrency(kpis.totalExpenses)} icon={IconTrendingDown} gradient="#f44336" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Saldo Líquido" value={formatCurrency(kpis.netBalance)} icon={IconScale} gradient="#2196f3" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Promessas" value={formatCurrency(kpis.totalPromises)} icon={IconClock} gradient="#ff9800" loading={loading} />
        </Grid>
      </Grid>

      {/* CAMPAIGN GOAL */}
      <SubCard title="Meta de Campanha" sx={{ mb: 2 }} secondary={
        <Button size="small" startIcon={<IconEdit size={14} />} onClick={() => { setGoalForm({ goalValue: goal?.goalValue || '', description: goal?.description || '' }); setGoalDialogOpen(true); }}>
          {goal ? 'Editar' : 'Configurar'}
        </Button>
      }>
        {goal ? (
          <Stack spacing={1.5}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">Acompanhe o progresso da arrecadação</Typography>
              <Typography variant="h4" color={goalPercentage >= 100 ? 'success.main' : 'primary.main'}>{goalPercentage.toFixed(1)}%</Typography>
            </Stack>
            <LinearProgress variant="determinate" value={goalPercentage} sx={{ height: 10, borderRadius: 5, bgcolor: '#e0e0e0', '& .MuiLinearProgress-bar': { borderRadius: 5, bgcolor: goalPercentage >= 100 ? '#4caf50' : '#1976d2' } }} />
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="caption" color="text.secondary">{formatCurrency(kpis.totalDonations)} arrecadados</Typography>
              <Typography variant="caption" color="text.secondary">Meta: {formatCurrency(goal.goalValue)}</Typography>
            </Stack>
            {goalRemaining > 0 && (
              <Typography variant="caption" color="warning.main" align="center">Faltam {formatCurrency(goalRemaining)} para atingir a meta</Typography>
            )}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 3 }}>
            Nenhuma meta configurada. Clique em "Configurar" para definir a meta de arrecadação.
          </Typography>
        )}
      </SubCard>

      {/* TABS */}
      <MainCard>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Receitas (Doações)" />
            <Tab label="Despesas (Gastos)" />
          </Tabs>
          <Button variant="contained" startIcon={<IconUpload size={16} />} onClick={() => setOfxDialogOpen(true)} sx={{ bgcolor: '#5c6bc0', '&:hover': { bgcolor: '#3f51b5' } }}>
            Importar Extrato (OFX)
          </Button>
        </Stack>

        {/* TAB 0: DONATIONS */}
        {activeTab === 0 && (
          <Stack spacing={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <TextField size="small" placeholder="Buscar doações..." value={donationsSearch} onChange={(e) => { setDonationsSearch(e.target.value); setDonationsPage(0); }}
                InputProps={{ startAdornment: <InputAdornment position="start"><IconSearch size={18} /></InputAdornment> }} sx={{ minWidth: 250 }} />
              <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => { setEditingDonation(null); setDonationDialogOpen(true); }}>Nova Doação</Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Valor</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Data</TableCell>
                    <TableCell>Método</TableCell>
                    <TableCell>Doador</TableCell>
                    <TableCell>Observações</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {donations.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center"><Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>Nenhuma doação encontrada</Typography></TableCell></TableRow>
                  ) : donations.map((d) => (
                    <TableRow key={d.id} hover>
                      <TableCell>{formatCurrency(d.value)}</TableCell>
                      <TableCell><Chip label={donationStatusConfig[d.status]?.label || d.status} color={donationStatusConfig[d.status]?.color || 'default'} size="small" /></TableCell>
                      <TableCell>{d.date ? moment(d.date).format('DD/MM/YYYY') : '-'}</TableCell>
                      <TableCell>{d.paymentMethod || '-'}</TableCell>
                      <TableCell>{d.donor || '-'}</TableCell>
                      <TableCell>{d.notes || '-'}</TableCell>
                      <TableCell align="right">
                        <Tooltip title="Editar"><IconButton size="small" onClick={() => { setEditingDonation(d); setDonationDialogOpen(true); }}><IconEdit size={16} /></IconButton></Tooltip>
                        <Tooltip title="Excluir"><IconButton size="small" color="error" onClick={() => handleDeleteDonation(d.id)}><IconTrash size={16} /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination component="div" count={donationsCount} page={donationsPage} onPageChange={(_, p) => setDonationsPage(p)} rowsPerPage={10} rowsPerPageOptions={[10]} />
          </Stack>
        )}

        {/* TAB 1: EXPENSES */}
        {activeTab === 1 && (
          <Stack spacing={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <TextField size="small" placeholder="Buscar despesas..." value={expensesSearch} onChange={(e) => { setExpensesSearch(e.target.value); setExpensesPage(0); }}
                InputProps={{ startAdornment: <InputAdornment position="start"><IconSearch size={18} /></InputAdornment> }} sx={{ minWidth: 250 }} />
              <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => { setEditingExpense(null); setExpenseDialogOpen(true); }}>Nova Despesa</Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Valor</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Data</TableCell>
                    <TableCell>Categoria</TableCell>
                    <TableCell>Fornecedor</TableCell>
                    <TableCell>Observações</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {expenses.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center"><Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>Nenhuma despesa encontrada</Typography></TableCell></TableRow>
                  ) : expenses.map((d) => (
                    <TableRow key={d.id} hover>
                      <TableCell>{formatCurrency(d.value)}</TableCell>
                      <TableCell><Chip label={expenseStatusConfig[d.status]?.label || d.status} color={expenseStatusConfig[d.status]?.color || 'default'} size="small" /></TableCell>
                      <TableCell>{d.date ? moment(d.date).format('DD/MM/YYYY') : '-'}</TableCell>
                      <TableCell>{d.category || '-'}</TableCell>
                      <TableCell>{d.supplier || '-'}</TableCell>
                      <TableCell>{d.notes || '-'}</TableCell>
                      <TableCell align="right">
                        <Tooltip title="Editar"><IconButton size="small" onClick={() => { setEditingExpense(d); setExpenseDialogOpen(true); }}><IconEdit size={16} /></IconButton></Tooltip>
                        <Tooltip title="Excluir"><IconButton size="small" color="error" onClick={() => handleDeleteExpense(d.id)}><IconTrash size={16} /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination component="div" count={expensesCount} page={expensesPage} onPageChange={(_, p) => setExpensesPage(p)} rowsPerPage={10} rowsPerPageOptions={[10]} />
          </Stack>
        )}

      </MainCard>

      {/* OFX IMPORT DIALOG */}
      <Dialog open={ofxDialogOpen} onClose={() => { setOfxDialogOpen(false); setOfxTransactions([]); setOfxSelected([]); }} maxWidth="md" fullWidth>
        <DialogTitle>
          <Stack spacing={0.5}>
            <Typography variant="h3">Importar Extrato Bancário (OFX)</Typography>
            <Typography variant="body2" color="text.secondary">
              Envie um arquivo OFX do seu banco para importar transações automaticamente.
            </Typography>
            <Stack direction="row" spacing={0.5}>
              <Typography variant="caption" color="success.main">Créditos → Receitas (Doações)</Typography>
              <Typography variant="caption" color="text.secondary">|</Typography>
              <Typography variant="caption" color="error.main">Débitos → Despesas (Gastos)</Typography>
            </Stack>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3}>
            <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1 }}>
              <input type="file" accept=".ofx" onChange={handleOFXUpload} disabled={ofxLoading} />
            </Box>

            {ofxTransactions.length > 0 ? (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={ofxSelected.length === ofxTransactions.length}
                          indeterminate={ofxSelected.length > 0 && ofxSelected.length < ofxTransactions.length}
                          onChange={(e) => setOfxSelected(e.target.checked ? ofxTransactions.map((_, i) => i) : [])}
                        />
                      </TableCell>
                      <TableCell>Tipo</TableCell>
                      <TableCell>Valor</TableCell>
                      <TableCell>Data</TableCell>
                      <TableCell>Descrição</TableCell>
                      <TableCell>FITID</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ofxTransactions.map((txn, i) => (
                      <TableRow key={i} hover selected={ofxSelected.includes(i)}>
                        <TableCell padding="checkbox">
                          <Checkbox checked={ofxSelected.includes(i)} onChange={() => setOfxSelected(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])} />
                        </TableCell>
                        <TableCell><Chip label={txn.type === 'credit' ? 'Crédito' : 'Débito'} color={txn.type === 'credit' ? 'success' : 'error'} size="small" /></TableCell>
                        <TableCell>{formatCurrency(txn.value)}</TableCell>
                        <TableCell>{txn.date ? moment(txn.date).format('DD/MM/YYYY') : '-'}</TableCell>
                        <TableCell>{txn.description || '-'}</TableCell>
                        <TableCell><Typography variant="caption" color="text.secondary">{txn.fitId || '-'}</Typography></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Stack alignItems="center" spacing={1.5} sx={{ py: 4 }}>
                <IconUpload size={40} stroke={1} color="#bdbdbd" />
                <Typography variant="body2" color="text.secondary">Selecione um arquivo OFX para visualizar as transações</Typography>
                <Typography variant="caption" color="text.secondary">O arquivo será processado automaticamente</Typography>
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" onClick={() => { setOfxDialogOpen(false); setOfxTransactions([]); setOfxSelected([]); }}>Cancelar</Button>
          <Button variant="contained" startIcon={<IconUpload size={16} />} onClick={handleImportOFX} disabled={importing || ofxSelected.length === 0}
            sx={{ bgcolor: '#5c6bc0', '&:hover': { bgcolor: '#3f51b5' } }}>
            {importing ? 'Importando...' : `Importar Selecionados${ofxSelected.length > 0 ? ` (${ofxSelected.length})` : ''}`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DIALOGS */}
      <DonationFormDialog open={donationDialogOpen} onClose={() => setDonationDialogOpen(false)} donation={editingDonation} onSaved={refreshData} />
      <ExpenseFormDialog open={expenseDialogOpen} onClose={() => setExpenseDialogOpen(false)} expense={editingExpense} onSaved={refreshData} />

      {/* GOAL DIALOG */}
      <Dialog open={goalDialogOpen} onClose={() => setGoalDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{goal ? 'Editar Meta' : 'Configurar Meta'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Valor da Meta (R$)" type="number" value={goalForm.goalValue} onChange={(e) => setGoalForm(p => ({ ...p, goalValue: e.target.value }))} fullWidth inputProps={{ min: 0, step: '0.01' }} />
            <TextField label="Descrição (opcional)" value={goalForm.description} onChange={(e) => setGoalForm(p => ({ ...p, description: e.target.value }))} fullWidth multiline rows={2} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGoalDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSaveGoal} disabled={savingGoal}>{savingGoal ? 'Salvando...' : 'Salvar'}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
