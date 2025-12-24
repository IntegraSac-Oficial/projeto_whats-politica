import React, { useState, useEffect, useRef } from 'react';
import {
  makeStyles,
  Paper,
  Grid,
  TextField,
  Table,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
  IconButton,
  Typography,
  Box,
  Tabs,
  Tab,
  Button,
  LinearProgress,
  Chip,
  Tooltip,
} from '@material-ui/core';
import { Formik, Form, Field } from 'formik';
import { Edit as EditIcon, Add as AddIcon, Delete as DeleteIcon } from '@material-ui/icons';
import { HelpCircle } from 'lucide-react';
import ButtonWithSpinner from '../../components/ButtonWithSpinner';
import ConfirmationModal from '../../components/ConfirmationModal';
import MainContainer from '../../components/MainContainer';
import MainHeader from '../../components/MainHeader';
import MainHeaderButtonsWrapper from '../../components/MainHeaderButtonsWrapper';
import Title from '../../components/Title';
import useHelps from '../../hooks/useHelps';
import { toast } from 'react-toastify';
import { i18n } from '../../translate/i18n';
import ContentBlocksManager from '../../components/ContentBlocksManager';
import HelpPreview from '../../components/HelpPreview';
import StandardModal from '../../components/ui/StandardModal';

const useStyles = makeStyles((theme) => ({
  root: {
    width: '100%',
  },
  mainPaper: {
    width: '100%',
    flex: 1,
    padding: theme.spacing(2),
  },
  fullWidth: {
    width: '100%',
  },
  tableContainer: {
    width: '100%',
    overflowX: 'auto',
    ...theme.scrollbarStyles,
  },
  tabsContainer: {
    borderBottom: `1px solid ${theme.palette.divider}`,
    marginBottom: theme.spacing(2),
  },
  previewSection: {
    position: 'sticky',
    top: 0,
    zIndex: 1,
    marginTop: theme.spacing(2),
  },
  emptyState: {
    padding: theme.spacing(4),
    textAlign: 'center',
    color: theme.palette.text.secondary,
  },
  emptyStateIcon: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: theme.spacing(2),
    opacity: 0.3,
    '& svg': {
      width: 64,
      height: 64,
    },
  },
  tableRow: {
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
  },
  pageKeyChip: {
    marginRight: theme.spacing(0.5),
  },
  formContainer: {
    maxHeight: '70vh',
    overflowY: 'auto',
    ...theme.scrollbarStyles,
  },
}));

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`help-tabpanel-${index}`}
      aria-labelledby={`help-tab-${index}`}
      {...other}
    >
      {value === index && <Box style={{ padding: 16 }}>{children}</Box>}
    </div>
  );
}

// Mapeamento de pageKeys para nomes amigáveis
const PAGE_NAMES = {
  dashboard: 'Dashboard',
  tickets: 'Tickets',
  connections: 'Conexões',
  contacts: 'Contatos',
  queues: 'Filas',
  users: 'Usuários',
  settings: 'Configurações',
  reports: 'Relatórios',
  'quick-messages': 'Respostas Rápidas',
  tags: 'Tags',
  'messages-api': 'Mensagens API',
  helps: 'Ajuda',
  files: 'Arquivos',
  moments: 'Painel de Atendimentos',
  kanban: 'Kanban',
  prompts: 'Prompts',
  'all-connections': 'Todas as Conexões',
  flowbuilder: 'Construtor de Fluxo',
  schedules: 'Agendamentos',
  'queue-integration': 'Integração de Filas',
  announcements: 'Anúncios',
  'contact-lists': 'Lista de Contatos',
  campaigns: 'Campanhas',
  todolist: 'Lista de Tarefas',
};

const ContextualHelpsManager = ({ embedded = false }) => {
  const classes = useStyles();
  const { list, save, update, remove } = useHelps();
  const formikRef = useRef(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [record, setRecord] = useState({
    title: '',
    description: '',
    video: '',
    helpType: 'contextual',
    pageKey: '',
    imageUrl: '',
    textContent: '',
    textItems: [],
    imageItems: [],
    videoItems: [],
    contentBlocks: [],
  });
  const [tabValue, setTabValue] = useState(0);
  const [contentBlocks, setContentBlocks] = useState([]);

  useEffect(() => {
    async function fetchData() {
      await loadHelps();
    }
    fetchData();

    // Listener para atualização automática quando há mudanças
    const handler = async () => {
      await loadHelps();
    };
    document.addEventListener('helps:changed', handler);
    return () => document.removeEventListener('helps:changed', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setContentBlocks(record.contentBlocks || []);
  }, [record]);

  const loadHelps = async () => {
    setLoading(true);
    try {
      const helpList = await list();
      // Filtra apenas ajuda contextual
      const contextualHelps = helpList.filter((h) => h.helpType === 'contextual');
      setRecords(contextualHelps);
    } catch (e) {
      toast.error('Não foi possível carregar a lista de registros');
    }
    setLoading(false);
  };

  const handleSubmit = async (data) => {
    setLoading(true);
    try {
      const submitData = {
        ...data,
        helpType: 'contextual',
        textItems: record.textItems || [],
        imageItems: record.imageItems || [],
        videoItems: record.videoItems || [],
        contentBlocks: contentBlocks,
      };
      if (data.id !== undefined) {
        await update(submitData);
        toast.success('Ajuda contextual atualizada com sucesso!');
      } else {
        await save(submitData);
        toast.success('Ajuda contextual criada com sucesso!');
      }
      await loadHelps();
      handleCancel();
      setFormOpen(false);
    } catch (e) {
      toast.error(
        'Não foi possível realizar a operação. Verifique se já existe uma ajuda para esta página ou se os campos foram preenchidos corretamente'
      );
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      if (record.id) {
        await remove(record.id);
        await loadHelps();
        handleCancel();
        setFormOpen(false);
        toast.success('Ajuda contextual excluída com sucesso!');
      }
    } catch (e) {
      toast.error('Não foi possível excluir a ajuda contextual');
    }
    setLoading(false);
  };

  const handleOpenDeleteDialog = () => {
    setShowConfirmDialog(true);
  };

  const handleCancel = () => {
    setRecord({
      title: '',
      description: '',
      video: '',
      helpType: 'contextual',
      pageKey: '',
      imageUrl: '',
      textContent: '',
      textItems: [],
      imageItems: [],
      videoItems: [],
      contentBlocks: [],
    });
    setContentBlocks([]);
    setTabValue(0);
  };

  const handleSelect = (data) => {
    setRecord({
      id: data.id,
      title: data.title || '',
      description: data.description || '',
      video: data.video || '',
      helpType: data.helpType || 'contextual',
      pageKey: data.pageKey || '',
      imageUrl: data.imageUrl || '',
      textContent: data.textContent || '',
      textItems: data.textItems || [],
      imageItems: data.imageItems || [],
      videoItems: data.videoItems || [],
      contentBlocks: data.contentBlocks || [],
    });
    setTabValue(0);
    setFormOpen(true);
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const getPageDisplayName = (pageKey) => {
    return PAGE_NAMES[pageKey] || pageKey;
  };

  const handleNewClick = () => {
    handleCancel();
    setFormOpen(true);
  };

  const renderEmptyState = () => (
    <Box className={classes.emptyState}>
      <Box className={classes.emptyStateIcon}>
        <HelpCircle size={64} />
      </Box>
      <Typography variant="h6" gutterBottom>
        Nenhuma ajuda contextual cadastrada
      </Typography>
      <Typography variant="body2" color="textSecondary">
        Clique em "Novo" para criar a primeira ajuda contextual
      </Typography>
    </Box>
  );

  const content = (
    <>
      {!embedded && (
        <MainHeader>
          <Title>
            {i18n.t('helps.settings.title') || 'Gerenciar Ajuda Contextual'} ({records.length})
          </Title>
          <MainHeaderButtonsWrapper>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleNewClick}
            >
              Novo
            </Button>
          </MainHeaderButtonsWrapper>
        </MainHeader>
      )}

      <Paper className={classes.mainPaper} elevation={0}>
        {/* Header quando embedded */}
        {embedded && (
          <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom={2}>
            <Typography variant="h6">
              Ajudas Contextuais ({records.length})
            </Typography>
            <Button
              variant="contained"
              color="primary"
              size="small"
              startIcon={<AddIcon />}
              onClick={handleNewClick}
            >
              Novo
            </Button>
          </Box>
        )}

        {loading && <LinearProgress />}

        {/* Tabela de registros */}
        <Paper className={classes.tableContainer} variant="outlined">
          {records.length === 0 && !loading ? (
            renderEmptyState()
          ) : (
            <Table className={classes.fullWidth} size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell align="center" style={{ width: 60 }}>
                    ID
                  </TableCell>
                  <TableCell align="left">Título</TableCell>
                  <TableCell align="left">Página</TableCell>
                  <TableCell align="left">Descrição</TableCell>
                  <TableCell align="center" style={{ width: 100 }}>
                    Ações
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {records.map((row) => (
                  <TableRow key={row.id} className={classes.tableRow}>
                    <TableCell align="center">{row.id}</TableCell>
                    <TableCell align="left">
                      <Typography variant="body2" style={{ fontWeight: 500 }}>
                        {row.title || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="left">
                      <Chip
                        label={getPageDisplayName(row.pageKey) || row.pageKey || '-'}
                        size="small"
                        className={classes.pageKeyChip}
                        color="primary"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="left">
                      <Typography variant="body2" color="textSecondary">
                        {row.description ? (row.description.length > 60 
                          ? `${row.description.substring(0, 60)}...` 
                          : row.description) : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Editar">
                        <IconButton
                          size="small"
                          onClick={() => handleSelect(row)}
                          aria-label="edit"
                          color="primary"
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Excluir">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setRecord(row);
                            handleOpenDeleteDialog();
                          }}
                          aria-label="delete"
                          color="secondary"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>

        {/* Modal do formulário */}
        <StandardModal
          open={formOpen}
          onClose={() => {
            handleCancel();
            setFormOpen(false);
          }}
          maxWidth="lg"
          title={record.id ? 'Editar Ajuda Contextual' : 'Nova Ajuda Contextual'}
          titleIcon={<HelpCircle />}
          useButtonSpinner
          loading={loading}
          primaryButton={{
            text: 'Salvar',
            color: 'primary',
            onClick: () => formikRef.current && formikRef.current.handleSubmit(),
            visible: true,
            disabled: loading,
            loading,
          }}
          secondaryButton={{
            text: 'Cancelar',
            color: 'default',
            onClick: () => {
              handleCancel();
              setFormOpen(false);
            },
            visible: true,
            disabled: loading,
          }}
          tertiaryButton={{ visible: false }}
        >
          <Formik
            innerRef={formikRef}
            enableReinitialize
            initialValues={record}
            onSubmit={async (values) => {
              await handleSubmit(values);
            }}
          >
            {() => (
              <Form>
                <div className={classes.formContainer}>
                  <Grid container spacing={3}>
                    {/* Formulário */}
                    <Grid item xs={12} md={8}>
                      <Paper className={classes.tabsContainer} elevation={0}>
                        <Tabs
                          value={tabValue}
                          onChange={handleTabChange}
                          indicatorColor="primary"
                          textColor="primary"
                          variant="fullWidth"
                        >
                          <Tab label="📋 Informações Básicas" />
                          <Tab label="📝 Blocos de Conteúdo" />
                        </Tabs>
                      </Paper>

                      <TabPanel value={tabValue} index={0}>
                        <Grid spacing={2} container>
                          <Grid item xs={12} sm={6}>
                            <Field
                              as={TextField}
                              label="Título"
                              name="title"
                              variant="outlined"
                              className={classes.fullWidth}
                              margin="dense"
                              required
                              helperText="Título interno para organização (não aparece na ajuda)"
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <Field name="pageKey">
                              {({ field, form, meta }) => (
                                <TextField
                                  {...field}
                                  select
                                  label="Página"
                                  variant="outlined"
                                  className={classes.fullWidth}
                                  margin="dense"
                                  SelectProps={{
                                    native: true,
                                    displayEmpty: true,
                                  }}
                                  required
                                  error={meta.touched && !!meta.error}
                                  helperText={meta.touched && meta.error ? meta.error : "Selecione a página para exibir a ajuda contextual"}
                                  InputLabelProps={{
                                    shrink: true,
                                  }}
                                >
                                  <option value="" disabled>
                                    -- Selecionar página --
                                  </option>
                                  {Object.entries(PAGE_NAMES).map(([key, name]) => (
                                    <option key={key} value={key}>
                                      {name}
                                    </option>
                                  ))}
                                </TextField>
                              )}
                            </Field>
                          </Grid>
                          <Grid item xs={12}>
                            <Field
                              as={TextField}
                              label="Descrição"
                              name="description"
                              variant="outlined"
                              className={classes.fullWidth}
                              margin="dense"
                              multiline
                              rows={2}
                              helperText="Descrição interna para organização (não aparece na ajuda)"
                            />
                          </Grid>
                        </Grid>
                      </TabPanel>

                      <TabPanel value={tabValue} index={1}>
                        <ContentBlocksManager
                          blocks={contentBlocks}
                          onBlocksChange={setContentBlocks}
                        />
                      </TabPanel>
                    </Grid>

                    {/* Prévia */}
                    <Grid item xs={12} md={4}>
                      <div className={classes.previewSection}>
                        <Typography variant="h6" gutterBottom>
                          Prévia
                        </Typography>
                        <HelpPreview
                          title={record.title || ''}
                          description={record.description || ''}
                          contentBlocks={contentBlocks}
                        />
                      </div>
                    </Grid>
                  </Grid>
                </div>
              </Form>
            )}
          </Formik>
        </StandardModal>

        <ConfirmationModal
          title="Excluir Ajuda Contextual"
          open={showConfirmDialog}
          onClose={() => setShowConfirmDialog(false)}
          onConfirm={() => {
            handleDelete();
            setShowConfirmDialog(false);
          }}
        >
          Deseja realmente excluir esta ajuda contextual? Esta ação não pode ser desfeita.
        </ConfirmationModal>
      </Paper>
    </>
  );

  if (embedded) {
    return content;
  }

  return <MainContainer>{content}</MainContainer>;
};

// Versão para usar dentro de TabPanel (sem containers)
export const ContextualHelpsManagerContent = (props) => {
  return <ContextualHelpsManager embedded {...props} />;
};

export default ContextualHelpsManager;
