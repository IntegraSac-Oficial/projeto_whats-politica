import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Box,
  Tabs,
  Tab,
  Paper,
  Chip,
  IconButton,
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Add, Delete } from '@material-ui/icons';
import ConfirmationTicketIcon from '@material-ui/icons/ConfirmationNumber';
import { toast } from 'react-toastify';
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '90vw',
      width: '800px',
      maxHeight: '90vh',
    },
  },
  tabPanel: {
    padding: theme.spacing(2, 0),
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    padding: theme.spacing(1),
    borderRadius: theme.spacing(0.5),
  },
  formRow: {
    display: 'flex',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  tagContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(0.5),
    marginTop: theme.spacing(1),
  },
  tagInput: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'center',
    marginBottom: theme.spacing(1),
  },
  customFieldRow: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'center',
    marginBottom: theme.spacing(1),
  },
  testResult: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    borderRadius: theme.spacing(0.5),
    maxHeight: '300px',
    overflow: 'auto',
  },
}));

const TICKET_ACTIONS = [
  { value: 'create', label: 'Criar Ticket' },
  { value: 'update', label: 'Atualizar Ticket' },
  { value: 'close', label: 'Fechar Ticket' },
  { value: 'assign', label: 'Atribuir Ticket' },
  { value: 'comment', label: 'Adicionar Comentário' },
  { value: 'status', label: 'Alterar Status' },
];

const PRIORITIES = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
  { value: 'urgent', label: 'Urgente' },
];

const DEPARTMENTS = [
  'Suporte Técnico',
  'Vendas',
  'Financeiro',
  'Atendimento',
  'Desenvolvimento',
  'Marketing',
];

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`ticket-tabpanel-${index}`}
      aria-labelledby={`ticket-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export default function FlowBuilderAddTicketModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
  variables = {},
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);
  
  const [activeModal, setActiveModal] = useState(false);
  const [name, setName] = useState('Sistema de Tickets');
  const [action, setAction] = useState('create');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assignTo, setAssignTo] = useState('');
  const [tags, setTags] = useState([]);
  const [newTag, setNewTag] = useState('');
  const [customFields, setCustomFields] = useState([]);
  const [variablesTestValues, setVariablesTestValues] = useState({});
  const [setters, setSetters] = useState({});
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    if (open === 'edit' && data) {
      setName(data.data?.name || 'Sistema de Tickets');
      setAction(data.data?.action || 'create');
      setTitle(data.data?.title || '');
      setDescription(data.data?.description || '');
      setDepartment(data.data?.department || '');
      setPriority(data.data?.priority || 'medium');
      setAssignTo(data.data?.assignTo || '');
      setTags(data.data?.tags || []);
      setCustomFields(Object.entries(data.data?.customFields || {}).map(([key, value]) => ({ key, value })));
      setVariablesTestValues(data.data?.variablesTestValues || {});
      setSetters(data.data?.setters || {});
      setActiveModal(true);
    } else if (open === 'create') {
      setName('Sistema de Tickets');
      setAction('create');
      setTitle('');
      setDescription('');
      setDepartment('');
      setPriority('medium');
      setAssignTo('');
      setTags([]);
      setCustomFields([]);
      setVariablesTestValues({});
      setSetters({});
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }

    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  const handleSave = () => {
    if (action === 'create' && !title.trim()) {
      toast.error('Por favor, insira um título para o ticket');
      return;
    }

    const customFieldsObj = customFields.reduce((acc, field) => {
      if (field.key && field.value) {
        acc[field.key] = field.value;
      }
      return acc;
    }, {});

    const nodeData = {
      name,
      action,
      title: title.trim(),
      description: description.trim(),
      department,
      priority,
      assignTo,
      tags,
      customFields: customFieldsObj,
      variablesTestValues,
      setters,
    };

    if (open === 'edit') {
      onUpdate(data.id, nodeData);
    } else {
      onSave(nodeData);
    }

    handleClose();
  };

  const handleClose = () => {
    setActiveModal(false);
    close();
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleAddCustomField = () => {
    setCustomFields([...customFields, { key: '', value: '' }]);
  };

  const handleRemoveCustomField = (index) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  const handleCustomFieldChange = (index, field, value) => {
    const updated = [...customFields];
    updated[index][field] = value;
    setCustomFields(updated);
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      // Simulação de teste - em produção, isso faria uma chamada real para o backend
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockResult = {
        success: true,
        ticketId: 'TK-12345',
        status: 'created',
        message: 'Ticket criado com sucesso',
      };

      setTestResult(mockResult);
      toast.success('Ação de ticket executada com sucesso!');
    } catch (error) {
      setTestResult({
        success: false,
        error: error.message || 'Erro ao executar ação de ticket',
      });
      toast.error('Erro ao executar ação de ticket');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      className={classes.dialog}
      maxWidth={false}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <ConfirmationTicketIcon />
          {open === 'edit' ? 'Editar Sistema de Tickets' : 'Adicionar Sistema de Tickets'}
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box mb={2}>
          <TextField
            fullWidth
            label="Nome do Node"
            value={name}
            onChange={(e) => setName(e.target.value)}
            variant="outlined"
            size="small"
          />
        </Box>

        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab label="Configuração" />
          <Tab label="Campos Customizados" />
          <Tab label="Variáveis" />
          <Tab label="Teste" />
        </Tabs>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <div className={classes.formRow}>
            <FormControl variant="outlined" size="small" style={{ minWidth: 200 }}>
              <InputLabel>Ação</InputLabel>
              <Select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                label="Ação"
              >
                {TICKET_ACTIONS.map((actionItem) => (
                  <MenuItem key={actionItem.value} value={actionItem.value}>
                    {actionItem.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {action === 'create' && (
              <FormControl variant="outlined" size="small" style={{ minWidth: 150 }}>
                <InputLabel>Prioridade</InputLabel>
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  label="Prioridade"
                >
                  {PRIORITIES.map((priorityItem) => (
                    <MenuItem key={priorityItem.value} value={priorityItem.value}>
                      {priorityItem.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </div>

          {action === 'create' && (
            <>
              <TextField
                fullWidth
                label="Título do Ticket"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                variant="outlined"
                size="small"
                margin="normal"
                required
              />

              <TextField
                fullWidth
                label="Descrição"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                variant="outlined"
                size="small"
                margin="normal"
                multiline
                rows={3}
              />
            </>
          )}

          <div className={classes.formRow}>
            <FormControl variant="outlined" size="small" style={{ minWidth: 200 }}>
              <InputLabel>Departamento</InputLabel>
              <Select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                label="Departamento"
              >
                {DEPARTMENTS.map((dept) => (
                  <MenuItem key={dept} value={dept}>
                    {dept}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Atribuir para"
              value={assignTo}
              onChange={(e) => setAssignTo(e.target.value)}
              variant="outlined"
              size="small"
              style={{ flex: 1 }}
              placeholder="Nome do usuário ou ID"
            />
          </div>

          <Box mt={2}>
            <Typography variant="subtitle2" gutterBottom>
              Tags
            </Typography>
            <div className={classes.tagInput}>
              <TextField
                label="Nova tag"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                variant="outlined"
                size="small"
                onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
              />
              <Button onClick={handleAddTag} variant="outlined" size="small">
                Adicionar
              </Button>
            </div>
            <div className={classes.tagContainer}>
              {tags.map((tag, index) => (
                <Chip
                  key={index}
                  label={tag}
                  onDelete={() => handleRemoveTag(tag)}
                  color="primary"
                  size="small"
                />
              ))}
            </div>
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1} className={classes.tabPanel}>
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom>
              Campos Customizados
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Adicione campos personalizados para o ticket
            </Typography>
          </Box>

          {customFields.map((field, index) => (
            <div key={index} className={classes.customFieldRow}>
              <TextField
                label="Nome do Campo"
                value={field.key}
                onChange={(e) => handleCustomFieldChange(index, 'key', e.target.value)}
                variant="outlined"
                size="small"
                style={{ flex: 1 }}
              />
              <TextField
                label="Valor"
                value={field.value}
                onChange={(e) => handleCustomFieldChange(index, 'value', e.target.value)}
                variant="outlined"
                size="small"
                style={{ flex: 1 }}
              />
              <IconButton onClick={() => handleRemoveCustomField(index)} size="small">
                <Delete />
              </IconButton>
            </div>
          ))}

          <Button
            onClick={handleAddCustomField}
            startIcon={<Add />}
            variant="outlined"
            size="small"
          >
            Adicionar Campo
          </Button>
        </TabPanel>

        <TabPanel value={tabValue} index={2} className={classes.tabPanel}>
          <FlowBuilderJSONReturnVariableSetter
            setters={setters}
            setSetters={setSetters}
            variables={variables}
            setVariables={setVariables}
            title="Configurar Variáveis de Retorno"
            description="Configure as variáveis que receberão os dados do ticket"
          />
        </TabPanel>

        <TabPanel value={tabValue} index={3} className={classes.tabPanel}>
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom>
              Teste do Sistema de Tickets
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Execute a ação para verificar se está funcionando corretamente
            </Typography>
          </Box>

          <VariableInput
            variables={variables}
            variablesTestValues={variablesTestValues}
            setVariablesTestValues={setVariablesTestValues}
          />

          <Box mt={2}>
            <Button
              variant="contained"
              color="primary"
              onClick={handleTest}
              disabled={testing}
            >
              {testing ? 'Testando...' : 'Testar Ação'}
            </Button>
          </Box>

          {testResult && (
            <Paper className={classes.testResult}>
              <Typography variant="subtitle2" gutterBottom>
                Resultado do Teste:
              </Typography>
              <pre style={{ margin: 0, fontSize: '12px' }}>
                {JSON.stringify(testResult, null, 2)}
              </pre>
            </Paper>
          )}
        </TabPanel>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} color="secondary">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={action === 'create' && !title.trim()}
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}