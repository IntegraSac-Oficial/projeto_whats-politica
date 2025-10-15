import { useEffect, useReducer, useState } from 'react';

import { useHistory } from 'react-router-dom';
import { toast } from 'react-toastify';

import { makeStyles } from '@material-ui/core/styles';

import InputAdornment from '@material-ui/core/InputAdornment';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import SearchIcon from '@material-ui/icons/Search';

import ConfirmationModal from '../../components/ConfirmationModal';
import FlowBuilderModal from '../../components/FlowBuilderModal';
import api from '../../services/api';

import MainContainer from '../../components/MainContainer';
import MainHeaderButtonsWrapper from '../../components/MainHeaderButtonsWrapper';
import toastError from '../../errors/toastError';

import {
  Button,
  CircularProgress,
  Grid,
  Menu,
  MenuItem,
  Stack,
  Typography,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';

import { useTranslation } from 'react-i18next';
import { useAuthContext } from '../../context/Auth/useAuthContext';

import { 
  IoAppsOutline, 
  IoEllipsisVerticalOutline, 
  IoPlayOutline,
  IoPauseOutline,
  IoCopyOutline,
  IoCreateOutline,
  IoTrashOutline,
  IoDownloadOutline,
  IoUploadOutline
} from 'react-icons/io5';
import ForbiddenPage from '../../components/ForbiddenPage';
import ContextualHelpButton from '../../components/ContextualHelpButton';

const reducer = (state, action) => {
  if (action.type === 'LOAD_FLOWS') {
    const flows = action.payload;
    const newFlows = [];

    flows.forEach(flow => {
      const flowIndex = state.findIndex(c => c.id === flow.id);

      if (flowIndex !== -1) {
        state[flowIndex] = flow;
      } else {
        newFlows.push(flow);
      }
    });

    return [...state, ...newFlows];
  }

  if (action.type === 'UPDATE_FLOWS') {
    const flow = action.payload;
    const flowIndex = state.findIndex(c => c.id === flow.id);

    if (flowIndex !== -1) {
      state[flowIndex] = flow;
      return [...state];
    } else {
      return [flow, ...state];
    }
  }

  if (action.type === 'DELETE_FLOW') {
    const flowId = action.payload;
    const flowIndex = state.findIndex(flow => flow.id === flowId);

    if (flowIndex !== -1) {
      state.splice(flowIndex, 1);
    }

    return [...state];
  }

  if (action.type === 'RESET') {
    return [];
  }

  return state;
};

const useStyles = makeStyles(theme => ({
  mainPaper: {
    flex: 1,
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    padding: theme.spacing(2),
    overflowY: 'scroll',
    ...theme.scrollbarStyles,
  },

  headerContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },

  title: {
    fontSize: 'clamp(15px, 2.2vw, 17px)',
    whiteSpace: 'nowrap',
    fontWeight: 700,
    color: theme.palette.primary.main,
    position: 'relative',
    letterSpacing: '0.3px',
    '&::after': {
      content: '""',
      position: 'absolute',
      bottom: -4,
      left: 0,
      width: '100%',
      height: '2px',
      background: theme.palette.primary.main,
      borderRadius: '2px',
      transform: 'scaleX(0.8)',
      transition: 'transform 0.3s ease-in-out',
    },
    '&:hover::after': {
      transform: 'scaleX(1)',
    },
  },

  searchContainer: {
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'center',
    flex: 1,
    maxWidth: '800px',
  },

  searchInput: {
    flex: 1,
    '& .MuiInputBase-root': {
      borderRadius: 12,
      backgroundColor: 'rgba(0, 0, 0, 0.02)',
      transition: 'all 0.2s ease-in-out',
      height: '42px',
      '&:hover': {
        backgroundColor: 'rgba(0, 0, 0, 0.05)',
        transform: 'translateY(-2px)',
        boxShadow: '0px 3px 6px rgba(0, 0, 0, 0.15)',
      },
    },
  },

  searchField: {
    minWidth: '200px',
    flex: 1,
    maxWidth: '600px',
    '& .MuiOutlinedInput-root': {
      height: '42px',
      borderRadius: '8px',
      backgroundColor: 'rgba(0, 0, 0, 0.02)',
      transition: 'all 0.2s ease-in-out',
      '&:hover': {
        backgroundColor: 'rgba(0, 0, 0, 0.04)',
      },
    },
  },

  addButton: {
    minWidth: '160px',
    borderRadius: '8px',
    padding: '10px 24px',
    textTransform: 'none',
    fontSize: '14px',
    fontWeight: 500,
    boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
    transition: 'all 0.2s ease-in-out',
    backgroundColor: `${theme.palette.primary.main} !important`,
    color: '#fff',
    '&:hover': {
      boxShadow: '0px 3px 6px rgba(0, 0, 0, 0.15)',
      backgroundColor: `${theme.palette.primary.dark} !important`,
    },
  },

  flowItem: {
    padding: theme.spacing(2),
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: 12,
    marginBottom: theme.spacing(1),
    boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
    transition: 'all 0.2s ease-in-out',
    position: 'relative',
    overflow: 'hidden',
    cursor: 'pointer',

    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: '50%',
      transform: 'translateY(-50%)',
      width: '4px',
      height: '60%',
      backgroundColor: theme.palette.primary.main,
      borderRadius: '0 2px 2px 0',
      opacity: 0,
      transition: 'opacity 0.2s ease-in-out',
    },

    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.04)',
      transform: 'translateY(-2px)',
      boxShadow: '0px 3px 8px rgba(0, 0, 0, 0.15)',
      
      '&::before': {
        opacity: 1,
      },
    },
  },

  flowName: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    fontWeight: 500,
    fontSize: '14px',
    color: theme.palette.text.primary,
  },

  flowStatus: {
    fontSize: '12px',
    fontWeight: 500,
  },

  statusChip: {
    fontSize: '11px',
    height: '24px',
    fontWeight: 500,
  },

  activeChip: {
    backgroundColor: '#e8f5e8',
    color: '#2e7d32',
  },

  inactiveChip: {
    backgroundColor: '#ffebee',
    color: '#c62828',
  },

  actionIcon: {
    color: theme.palette.text.secondary,
    transition: 'color 0.2s ease-in-out',
  },

  menuButton: {
    minWidth: 'auto',
    padding: theme.spacing(1),
    borderRadius: '50%',
    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.04)',
    },
  },

  quickActionButton: {
    minWidth: 'auto',
    padding: theme.spacing(0.5),
    borderRadius: '50%',
    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.04)',
    },
  },

  menu: {
    '& .MuiPaper-root': {
      borderRadius: 8,
      boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },

  menuItem: {
    fontSize: '14px',
    padding: theme.spacing(1, 2),
    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.04)',
    },
  },

  emptyState: {
    textAlign: 'center',
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },

  statsContainer: {
    display: 'flex',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },

  statCard: {
    padding: theme.spacing(1.5),
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: 8,
    minWidth: '120px',
    textAlign: 'center',
  },

  statNumber: {
    fontSize: '20px',
    fontWeight: 700,
    color: theme.palette.primary.main,
  },

  statLabel: {
    fontSize: '12px',
    color: theme.palette.text.secondary,
    marginTop: theme.spacing(0.5),
  },
}));

export default function FlowDefault() {
  const classes = useStyles();
  const history = useHistory();
  const { user, socket } = useAuthContext();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [searchParam, setSearchParam] = useState('');
  const [flows, dispatch] = useReducer(reducer, []);
  const [selectedFlowId, setSelectedFlowId] = useState(null);
  const [selectedFlowName, setSelectedFlowName] = useState(null);
  const [flowModalOpen, setFlowModalOpen] = useState(false);

  const [deletingFlow, setDeletingFlow] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmDuplicateOpen, setConfirmDuplicateOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [reloadData, setReloadData] = useState(false);

  // Menu states
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  // Stats
  const activeFlows = flows.filter(flow => flow.active).length;
  const totalFlows = flows.length;

  useEffect(() => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    setLoading(true);

    const delayDebounceFn = setTimeout(() => {
      const fetchFlows = async () => {
        try {
          const { data } = await api.get('/flowbuilder', {
            params: { searchParam, pageNumber },
          });

          dispatch({ type: 'LOAD_FLOWS', payload: data.flows });
          setHasMore(data.hasMore);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      };

      fetchFlows();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, pageNumber, reloadData]);

  useEffect(() => {
    if (user && socket) {
      const companyId = user.companyId;

      const onFlow = (data) => {
        if (data.action === 'update' || data.action === 'create') {
          dispatch({ type: 'UPDATE_FLOWS', payload: data.flow });
        }

        if (data.action === 'delete') {
          dispatch({ type: 'DELETE_FLOW', payload: +data.flowId });
        }
      };

      socket.on(`company-${companyId}-flow`, onFlow);

      return () => {
        socket.off(`company-${companyId}-flow`, onFlow);
      };
    }
  }, [user, socket]);

  const handleSearch = (event) => {
    setSearchParam(event.target.value.toLowerCase());
  };

  const handleOpenFlowModal = () => {
    setSelectedFlowId(null);
    setSelectedFlowName('');
    setFlowModalOpen(true);
  };

  const handleCloseFlowModal = () => {
    setSelectedFlowId(null);
    setSelectedFlowName('');
    setFlowModalOpen(false);
  };

  const handleEditFlow = () => {
    if (!deletingFlow) {
      console.error('Cannot edit flow without deletingFlow state.');
      return;
    }

    setSelectedFlowId(deletingFlow.id);
    setSelectedFlowName(deletingFlow.name);
    setFlowModalOpen(true);
    handleClose();
  };

  const handleDeleteFlow = async (flowId) => {
    try {
      await api.delete(`/flowbuilder/${flowId}`);
      dispatch({ type: 'DELETE_FLOW', payload: +flowId });
      setDeletingFlow(null);
      toast.success('Fluxo excluído com sucesso');
    } catch (err) {
      toastError(err);
    }
  };

  const handleDuplicateFlow = async (flowId) => {
    try {
      await api.post(`/flowbuilder/duplicate`, { flowId: flowId });
      setDeletingFlow(null);
      setReloadData(old => !old);
      toast.success('Fluxo duplicado com sucesso');
    } catch (err) {
      toastError(err);
    }
  };

  const handleToggleFlowStatus = async (flow) => {
    try {
      await api.put(`/flowbuilder/${flow.id}`, {
        ...flow,
        active: !flow.active
      });
      
      dispatch({ 
        type: 'UPDATE_FLOWS', 
        payload: { ...flow, active: !flow.active } 
      });
      
      toast.success(
        flow.active 
          ? 'Fluxo desativado com sucesso' 
          : 'Fluxo ativado com sucesso'
      );
    } catch (err) {
      toastError(err);
    }
  };

  const handleEditFlowBuilder = (flowId) => {
    history.push(`/flowbuilder/${flowId}`);
  };

  const handleExportFlow = async (flow) => {
    try {
      const { data } = await api.get(`/flowbuilder/${flow.id}/export`);
      
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json'
      });
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `flow-${flow.name}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('Fluxo exportado com sucesso');
    } catch (err) {
      toastError(err);
    }
  };

  const loadMore = () => {
    setPageNumber(prevState => prevState + 1);
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;

    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;

    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      loadMore();
    }
  };

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSaveFlow = (flowData) => {
    dispatch({ type: 'UPDATE_FLOWS', payload: flowData });
    setReloadData(old => !old);
  };

  if (!user.profile || user.profile !== 'admin') {
    return <ForbiddenPage />;
  }

  return (
    <MainContainer>
      <ConfirmationModal
        title="Excluir Fluxo"
        open={confirmOpen}
        onClose={setConfirmOpen}
        onConfirm={() => handleDeleteFlow(deletingFlow?.id)}
      >
        Tem certeza que deseja excluir o fluxo "{deletingFlow?.name}"?
      </ConfirmationModal>

      <ConfirmationModal
        title="Duplicar Fluxo"
        open={confirmDuplicateOpen}
        onClose={setConfirmDuplicateOpen}
        onConfirm={() => handleDuplicateFlow(deletingFlow?.id)}
      >
        Tem certeza que deseja duplicar o fluxo "{deletingFlow?.name}"?
      </ConfirmationModal>

      <FlowBuilderModal
        open={flowModalOpen}
        onClose={handleCloseFlowModal}
        flowId={selectedFlowId}
        nameWebhook={selectedFlowName}
        onSave={handleSaveFlow}
      />

      <div className={classes.headerContainer}>
        <Typography variant="h5" className={classes.title}>
          Gerenciar Fluxos
        </Typography>

        <div className={classes.searchContainer}>
          <TextField
            className={classes.searchField}
            placeholder="Buscar fluxos..."
            type="search"
            value={searchParam}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon style={{ color: 'grey' }} />
                </InputAdornment>
              ),
            }}
          />
        </div>

        <MainHeaderButtonsWrapper>
          <Button
            variant="contained"
            onClick={handleOpenFlowModal}
            className={classes.addButton}
            startIcon={<IoCreateOutline />}
          >
            Novo Fluxo
          </Button>
        </MainHeaderButtonsWrapper>
      </div>

      {/* Stats */}
      <div className={classes.statsContainer}>
        <div className={classes.statCard}>
          <div className={classes.statNumber}>{totalFlows}</div>
          <div className={classes.statLabel}>Total de Fluxos</div>
        </div>
        <div className={classes.statCard}>
          <div className={classes.statNumber}>{activeFlows}</div>
          <div className={classes.statLabel}>Fluxos Ativos</div>
        </div>
        <div className={classes.statCard}>
          <div className={classes.statNumber}>{totalFlows - activeFlows}</div>
          <div className={classes.statLabel}>Fluxos Inativos</div>
        </div>
      </div>

      <Paper
        className={classes.mainPaper}
        variant="outlined"
        onScroll={handleScroll}
      >
        <Stack spacing={1}>
          {flows.length === 0 && !loading ? (
            <div className={classes.emptyState}>
              <IoAppsOutline size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
              <Typography variant="h6" gutterBottom>
                Nenhum fluxo encontrado
              </Typography>
              <Typography variant="body2">
                {searchParam 
                  ? 'Tente ajustar os termos de busca' 
                  : 'Crie seu primeiro fluxo para começar'
                }
              </Typography>
            </div>
          ) : (
            flows.map(flow => (
              <div
                key={flow.id}
                className={classes.flowItem}
                onClick={() => handleEditFlowBuilder(flow.id)}
              >
                <Grid container alignItems="center" spacing={2}>
                  <Grid item xs={4}>
                    <div className={classes.flowName}>
                      <IoAppsOutline size={20} className={classes.actionIcon} />
                      <span>{flow.name}</span>
                    </div>
                  </Grid>
                  
                  <Grid item xs={2}>
                    <Chip
                      label={flow.active ? 'Ativo' : 'Inativo'}
                      size="small"
                      className={`${classes.statusChip} ${
                        flow.active ? classes.activeChip : classes.inactiveChip
                      }`}
                    />
                  </Grid>

                  <Grid item xs={4}>
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Tooltip title={flow.active ? 'Desativar' : 'Ativar'}>
                        <IconButton
                          className={classes.quickActionButton}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFlowStatus(flow);
                          }}
                        >
                          {flow.active ? (
                            <IoPauseOutline size={16} className={classes.actionIcon} />
                          ) : (
                            <IoPlayOutline size={16} className={classes.actionIcon} />
                          )}
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Duplicar">
                        <IconButton
                          className={classes.quickActionButton}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingFlow(flow);
                            setConfirmDuplicateOpen(true);
                          }}
                        >
                          <IoCopyOutline size={16} className={classes.actionIcon} />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Exportar">
                        <IconButton
                          className={classes.quickActionButton}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExportFlow(flow);
                          }}
                        >
                          <IoDownloadOutline size={16} className={classes.actionIcon} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Grid>

                  <Grid item xs={2}>
                    <Stack direction="row" justifyContent="flex-end">
                      <Button
                        className={classes.menuButton}
                        onClick={e => {
                          e.stopPropagation();
                          handleClick(e);
                          setDeletingFlow(flow);
                        }}
                      >
                        <IoEllipsisVerticalOutline
                          size={20}
                          className={classes.actionIcon}
                        />
                      </Button>
                    </Stack>
                  </Grid>
                </Grid>
              </div>
            ))
          )}

          <Menu
            id="flow-menu"
            anchorEl={anchorEl}
            open={open}
            onClose={handleClose}
            className={classes.menu}
          >
            <MenuItem
              className={classes.menuItem}
              onClick={handleEditFlow}
            >
              <IoCreateOutline size={16} style={{ marginRight: 8 }} />
              Editar nome
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                handleEditFlowBuilder(deletingFlow?.id);
              }}
            >
              <IoAppsOutline size={16} style={{ marginRight: 8 }} />
              Editar fluxo
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                setConfirmDuplicateOpen(true);
              }}
            >
              <IoCopyOutline size={16} style={{ marginRight: 8 }} />
              Duplicar
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                handleExportFlow(deletingFlow);
              }}
            >
              <IoDownloadOutline size={16} style={{ marginRight: 8 }} />
              Exportar
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                setConfirmOpen(true);
              }}
              style={{ color: '#c62828' }}
            >
              <IoTrashOutline size={16} style={{ marginRight: 8 }} />
              Excluir
            </MenuItem>
          </Menu>

          {loading && (
            <Stack justifyContent="center" alignItems="center" minHeight="50vh">
              <CircularProgress />
            </Stack>
          )}
        </Stack>
      </Paper>
      
      <ContextualHelpButton pageKey="flow-default" />
    </MainContainer>
  );
}