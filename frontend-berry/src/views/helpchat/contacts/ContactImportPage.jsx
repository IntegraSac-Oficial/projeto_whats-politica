import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { read, utils } from 'xlsx';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import useAuth from 'hooks/useAuth';
import api from 'services/api';

// assets
import { IconUpload, IconArrowLeft } from '@tabler/icons-react';

const CONTACT_FIELDS = [
  { id: 'name', label: 'Nome', required: true },
  { id: 'number', label: 'Número', required: true },
  { id: 'email', label: 'E-mail', required: false },
  { id: 'tags', label: 'Tags', required: false }
];

function parseWorksheet(ws) {
  const rows = utils.sheet_to_json(ws, { header: 1, defval: '' });
  const range = utils.decode_range(ws['!ref'] || 'A1');
  const columns = Array.from({ length: range.e.c + 1 }, (_, i) => ({
    key: String(i),
    name: utils.encode_col(i)
  }));
  return { rows, columns };
}

export default function ContactImportPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, socket } = useAuth();

  const [rows, setRows] = useState(null);
  const [columns, setColumns] = useState(null);
  const [columnValue, setColumnValue] = useState({});
  const [selectedFields, setSelectedFields] = useState({});
  const [selection, setSelection] = useState({});
  const [selectedRows, setSelectedRows] = useState({});
  const [validateContact, setValidateContact] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [imported, setImported] = useState(false);
  const [countCreated, setCountCreated] = useState(0);
  const [countIgnored, setCountIgnored] = useState(0);
  const [error, setError] = useState(null);

  const [importProgress, setImportProgress] = useState({
    processed: 0, total: 0, created: 0, updated: 0, failed: 0,
    progress: 0, message: '', speed: 0, estimatedTimeRemaining: 0
  });
  const progressStartRef = useRef(null);
  const socketSetupRef = useRef(false);

  // Socket listeners for real-time progress
  useEffect(() => {
    if (!socket || !user || socketSetupRef.current) return;
    socketSetupRef.current = true;

    const handleProgress = (data) => {
      if (data.action === 'started') {
        progressStartRef.current = Date.now();
        setImportProgress({ processed: 0, total: data.total || 0, created: 0, updated: 0, failed: 0, progress: 0, message: 'Iniciando importação...', speed: 0, estimatedTimeRemaining: 0 });
      } else if (data.action === 'progress') {
        const elapsed = (Date.now() - (progressStartRef.current || Date.now())) / 1000;
        const speed = elapsed > 0 ? data.processed / elapsed : 0;
        const remaining = data.total - data.processed;
        setImportProgress({
          processed: data.processed || 0, total: data.total || 0,
          created: data.created || 0, updated: data.updated || 0, failed: data.failed || 0,
          progress: data.progress || 0, message: 'Processando contatos...',
          speed: Math.round(speed * 10) / 10,
          estimatedTimeRemaining: speed > 0 ? Math.round(remaining / speed) : 0
        });
      } else if (data.action === 'completed') {
        setImportProgress(prev => ({ ...prev, processed: data.total || prev.total, created: data.created || 0, updated: data.updated || 0, failed: data.failed || 0, progress: 100, message: 'Importação concluída!', speed: 0, estimatedTimeRemaining: 0 }));
        progressStartRef.current = null;
      } else if (data.action === 'error') {
        setImportProgress(prev => ({ ...prev, message: `Erro: ${data.error || 'Erro desconhecido'}` }));
        progressStartRef.current = null;
      }
    };

    const eventName = `company-${user.companyId}-contact-import`;
    socket.on(eventName, handleProgress);
    return () => { socket.off(eventName, handleProgress); socketSetupRef.current = false; };
  }, [socket, user]);

  // File drop handler
  const onDrop = useCallback((acceptedFiles) => {
    if (!acceptedFiles.length) return;
    setImported(false);
    setUploading(false);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = read(e.target.result);
        const ws = wb.Sheets[wb.SheetNames[0]];
        const { rows, columns } = parseWorksheet(ws);
        setRows(rows);
        setColumns(columns);
        // Auto-select all rows (except header)
        const sel = {};
        for (let i = 1; i < rows.length; i++) sel[i] = true;
        setSelectedRows(sel);
      } catch {
        setError('Arquivo inválido');
      }
    };
    reader.readAsArrayBuffer(acceptedFiles[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, maxFiles: 1, accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'application/vnd.ms-excel': ['.xls'], 'text/csv': ['.csv'] } });

  // Column mapping
  const handleSelectChange = (e) => {
    const { name: colKey, value: newVal } = e.target;
    // Remove old mapping
    if (columnValue[colKey]) {
      const old = columnValue[colKey];
      setSelectedFields(prev => { const n = { ...prev }; delete n[old]; return n; });
    }
    if (!newVal) {
      setColumnValue(prev => { const n = { ...prev }; delete n[colKey]; return n; });
      setSelection(prev => { const n = { ...prev }; Object.keys(n).forEach(k => { if (n[k] === colKey) delete n[k]; }); return n; });
      return;
    }
    if (selectedFields[newVal]) return; // already used
    setSelection(prev => ({ ...prev, [newVal]: colKey }));
    setSelectedFields(prev => ({ ...prev, [newVal]: colKey }));
    setColumnValue(prev => ({ ...prev, [colKey]: newVal }));
  };

  // Process import
  const processImport = async () => {
    if (!selection.number) { setError('Selecione o campo de Número'); return; }
    if (!selection.name) { setError('Selecione o campo de Nome'); return; }
    if (!Object.keys(selectedRows).some(k => selectedRows[k])) { setError('Nenhum contato selecionado'); return; }

    setUploading(true);
    setError(null);
    let ignored = 0;
    const contactsToImport = [];

    for (let i = 1; i < rows.length; i++) {
      if (!selectedRows[i]) continue;
      const item = rows[i];
      const contactData = {};
      columns.forEach(col => {
        const field = columnValue[col.key];
        if (field) contactData[field] = item[parseInt(col.key)];
      });
      const missing = CONTACT_FIELDS.some(f => f.required && !contactData[f.id]);
      if (missing) { ignored++; continue; }
      contactsToImport.push(contactData);
    }

    if (!contactsToImport.length) { setError('Nenhum contato válido para importar'); setUploading(false); return; }

    setImportProgress({ processed: 0, total: contactsToImport.length, created: 0, updated: 0, failed: 0, progress: 0, message: 'Enviando para processamento...', speed: 0, estimatedTimeRemaining: 0 });

    try {
      const { data } = await api.post('/contactsImport/bulk', { contacts: contactsToImport, validateContact });
      await new Promise(r => setTimeout(r, 1000));
      setCountCreated(data.created || 0);
      setCountIgnored(ignored + (data.failed || 0) + (data.updated || 0));
      setImported(true);
      setUploading(false);
    } catch (err) {
      console.error('Erro na importação:', err);
      setError('Erro ao importar contatos. Tente novamente.');
      setUploading(false);
      setImportProgress({ processed: 0, total: 0, created: 0, updated: 0, failed: 0, progress: 0, message: '', speed: 0, estimatedTimeRemaining: 0 });
    }
  };

  const toggleAllRows = (checked) => {
    const sel = {};
    if (checked) for (let i = 1; i < rows.length; i++) sel[i] = true;
    setSelectedRows(sel);
  };

  const allSelected = rows ? Object.keys(selectedRows).filter(k => selectedRows[k]).length === rows.length - 1 : false;

  // ---- RENDER ----
  return (
    <MainCard title="Importar Contatos de Arquivo" secondary={
      <Button startIcon={<IconArrowLeft size={18} />} onClick={() => navigate('/helpchat/contacts')}>Voltar</Button>
    }>
      {/* Result summary */}
      {imported && (
        <Paper sx={{ p: 2, mb: 2, bgcolor: 'success.light' }}>
          <Typography variant="h4" gutterBottom>Importação concluída</Typography>
          <Typography>• {countCreated} contatos criados</Typography>
          <Typography>• {countIgnored} contatos ignorados (inválidos ou não selecionados)</Typography>
          <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
            <Button variant="contained" onClick={() => { setRows(null); setColumns(null); setImported(false); setColumnValue({}); setSelectedFields({}); setSelection({}); setSelectedRows({}); }}>Importar mais</Button>
            <Button variant="outlined" onClick={() => navigate('/helpchat/contacts')}>Voltar aos contatos</Button>
          </Box>
        </Paper>
      )}

      {/* Dropzone */}
      {!rows && !imported && (
        <Box
          {...getRootProps()}
          sx={{
            border: '3px dashed',
            borderColor: isDragActive ? 'primary.main' : 'divider',
            borderRadius: 3,
            p: 5,
            textAlign: 'center',
            cursor: 'pointer',
            maxWidth: 500,
            mx: 'auto',
            my: 4,
            transition: 'border-color 0.2s',
            '&:hover': { borderColor: 'primary.main' }
          }}
        >
          <input {...getInputProps()} />
          <IconUpload size={64} stroke={1} color={theme.palette.primary.main} />
          <Typography variant="h4" sx={{ mt: 2 }}>Clique ou arraste um arquivo</Typography>
          <Typography variant="body2" color="error" sx={{ mt: 1, fontWeight: 600 }}>
            * Arquivos aceitos: .xls, .xlsx, .csv
          </Typography>
        </Box>
      )}

      {error && <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>}

      {/* Data table + import controls */}
      {rows && columns && !imported && (
        <>
          {/* Options */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <FormControlLabel
              control={<Switch checked={validateContact} onChange={(e) => setValidateContact(e.target.checked)} color="primary" />}
              label="Validar contatos no WhatsApp"
            />
          </Paper>

          {/* Table */}
          <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 'calc(100vh - 380px)', mb: 2 }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox checked={allSelected} onChange={(e) => toggleAllRows(e.target.checked)} />
                  </TableCell>
                  {columns.map(col => <TableCell key={col.key} sx={{ fontWeight: 700 }}>{col.name}</TableCell>)}
                </TableRow>
                <TableRow>
                  <TableCell />
                  {columns.map(col => (
                    <TableCell key={col.key}>
                      <Select size="small" fullWidth value={columnValue[col.key] || ''} name={col.key} onChange={handleSelectChange} displayEmpty sx={{ minWidth: 120 }}>
                        <MenuItem value=""><em>—</em></MenuItem>
                        {CONTACT_FIELDS.map(f => (
                          <MenuItem key={f.id} value={f.id} disabled={!!selectedFields[f.id] && selectedFields[f.id] !== col.key}>
                            {f.label}{f.required ? ' *' : ''}
                          </MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.slice(1).map((row, idx) => {
                  const rowIdx = idx + 1;
                  return (
                    <TableRow key={rowIdx} selected={!!selectedRows[rowIdx]}>
                      <TableCell padding="checkbox">
                        <Checkbox checked={!!selectedRows[rowIdx]} onChange={() => setSelectedRows(prev => ({ ...prev, [rowIdx]: !prev[rowIdx] }))} />
                      </TableCell>
                      {row.map((cell, ci) => <TableCell key={ci}>{cell}</TableCell>)}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Progress */}
          {uploading && (
            <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
              <Typography variant="body1" gutterBottom>{importProgress.message || 'Importando contatos...'}</Typography>
              <LinearProgress variant="determinate" value={importProgress.progress} sx={{ height: 8, borderRadius: 1, my: 1 }} />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="textSecondary">{importProgress.processed} de {importProgress.total} contatos</Typography>
                <Typography variant="body2" color="textSecondary">{importProgress.progress}%</Typography>
              </Stack>
              {importProgress.speed > 0 && (
                <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>
                  Velocidade: ~{importProgress.speed} contatos/s
                  {importProgress.estimatedTimeRemaining > 0 && <> • Tempo restante: ~{importProgress.estimatedTimeRemaining}s</>}
                </Typography>
              )}
              <Stack direction="row" justifyContent="space-around" sx={{ mt: 1.5 }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="textSecondary">Criados</Typography>
                  <Typography variant="h4" color="success.main">{importProgress.created}</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="textSecondary">Atualizados</Typography>
                  <Typography variant="h4" color="info.main">{importProgress.updated}</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="textSecondary">Falhas</Typography>
                  <Typography variant="h4" color="error.main">{importProgress.failed}</Typography>
                </Box>
              </Stack>
            </Paper>
          )}

          {/* Action buttons */}
          <Stack direction="row" spacing={2} justifyContent="center">
            <Button variant="contained" disabled={uploading} onClick={processImport} sx={{ minWidth: 180 }}>
              Importar contatos
            </Button>
            <Button variant="outlined" color="secondary" disabled={uploading} onClick={() => { setRows(null); setColumns(null); setColumnValue({}); setSelectedFields({}); setSelection({}); setSelectedRows({}); }}>
              Cancelar
            </Button>
          </Stack>
        </>
      )}
    </MainCard>
  );
}
