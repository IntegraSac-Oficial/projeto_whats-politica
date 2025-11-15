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
import NewTicketModal from '../../components/NewTicketModal';
import toastError from '../../errors/toastError';

import {
  Button,
  CircularProgress,
  Grid,
  Menu,
  MenuItem,
  Stack,
  Typography,
  Switch,
  FormControlLabel,
} from '@mui/material';

import { useTranslation } from 'react-i18next';
import { useAuthContext } from '../../context/Auth/useAuthContext';

import { IoAppsOutline, IoEllipsisVerticalOutline } from 'react-icons/io5';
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
    padding: '20px 24px',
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

    '&::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: '50%',
      transform: 'translateY(-50%)',
      width: '4px',
      height: '70%',
      borderRadius: '0 4px 4px 0',
      backgroundColor: theme.palette.primary.main,
    },

    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.05)',
      transform: 'translateY(-2px)',
      boxShadow: '0px 3px 6px rgba(0, 0, 0, 0.15)',
    },
  },

  flowName: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    color: theme.palette.text.primary,
    cursor: 'pointer',
  },

  flowStatus: {
    color: theme.palette.text.secondary,
  },

  menuButton: {
    minWidth: 'unset',
    borderRadius: '50%',
    padding: theme.spacing(1),
    '&:hover': {
      backgroundColor: 'rgba(0, 0, 0, 0.05)',
    },
  },

  menu: {
    '& .MuiPaper-root': {
      borderRadius: 12,
      boxShadow: '0px 3px 6px rgba(0, 0, 0, 0.15)',
    },
  },

  menuItem: {
    minHeight: 'unset',
    padding: theme.spacing(1, 2),
  },

  actionIcon: {
    color: theme.palette.primary.main,
    '&:hover': {
      color: theme.palette.primary.dark,
    },
  },
}));

export default function FlowBuilder() {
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
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);

  const [deletingFlow, setDeletingFlow] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmDuplicateOpen, setConfirmDuplicateOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [reloadData, setReloadData] = useState(false);

  useEffect(() => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    setLoading(true);

    const delayDebounceFn = setTimeout(() => {
      const fetchFlows = async () => {
        try {
          const { data } = await api.get('/flowbuilder');

          console.log(data);

          dispatch({ type: 'LOAD_FLOWS', payload: data.flows || [] });
          setHasMore(false);
          setLoading(false);
        } catch (err) {
          toastError(err);
          setLoading(false);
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

  const handleOpenContactModal = () => {
    setSelectedFlowId(null);
    setContactModalOpen(true);
  };

  const handleCloseContactModal = () => {
    setSelectedFlowId(null);
    setContactModalOpen(false);
  };

  const handleCloseOrOpenTicket = (ticket) => {
    setNewTicketModalOpen(false);

    if (ticket !== undefined && ticket.uuid !== undefined) {
      history.push(`/tickets/${ticket.uuid}`);
    }
  };

  const handleEditFlow = () => {
    if (!deletingFlow) {
      console.error('Cannot edit flow without deletingFlow state.');
      return;
    }

    setSelectedFlowId(deletingFlow.id);
    setSelectedFlowName(deletingFlow.name);
    setContactModalOpen(true);
  };

  const handleDeleteWebhook = async (flowId) => {
    try {
      await api.delete(`/flowbuilder/${flowId}`).then(() => {
        dispatch({ type: 'DELETE_FLOW', payload: +flowId });
        setDeletingFlow(null);
      });
      toast.success('Fluxo excluído com sucesso');
    } catch (err) {
      toastError(err);
    }
  };

  const handleDuplicateFlow = async (flowId) => {
    try {
      await api.post(`/flowbuilder/duplicate`, { flowId: flowId }).then(() => {
        setDeletingFlow(null);
        setReloadData(old => !old);
      });
      toast.success('Fluxo duplicado com sucesso');
    } catch (err) {
      toastError(err);
    }
  };

  const handleToggleFlowStatus = async (flow) => {
    if (!flow) {
      console.error('Cannot toggle flow status without flow data.');
      return;
    }

    try {
      await api.put(`/flowbuilder/${flow.id}`, {
        name: flow.name,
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
      setDeletingFlow(null);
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

  const [anchorEl, setAnchorEl] = useState(null);

  const open = Boolean(anchorEl);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const exportLink = () => {
    if (!deletingFlow) {
      console.error('Cannot export flow without deletingFlow state.');
      return;
    }

    history.push(`/flowbuilder/${deletingFlow.id}`);
  };

  if (user?.profile === 'user') {
    return <ForbiddenPage />;
  }

  return (
    <MainContainer>
      <NewTicketModal
        modalOpen={newTicketModalOpen}
        onClose={ticket => {
          handleCloseOrOpenTicket(ticket);
        }}
      />
      <FlowBuilderModal
        open={contactModalOpen}
        onClose={handleCloseContactModal}
        flowId={selectedFlowId}
        onSave={(newFlow) => {
          setReloadData(old => !old);
          handleCloseContactModal();
          // Só redireciona se for um novo fluxo (criação), não na edição
          if (newFlow && newFlow.id && !selectedFlowId) {
            history.push(`/flowbuilder/${newFlow.id}`);
          }
        }}
      />
      <ConfirmationModal
        title={
          deletingFlow
            ? `${t('contacts.confirmationModal.deleteTitle')} ${
                deletingFlow.name
              }?`
            : `${t('contacts.confirmationModal.importTitlte')}`
        }
        open={confirmOpen}
        onClose={setConfirmOpen}
        onConfirm={() =>
          deletingFlow ? handleDeleteWebhook(deletingFlow.id) : () => {}
        }
      >
        {deletingFlow
          ? `Tem certeza que deseja deletar este fluxo? Todas as integrações relacionados serão perdidos.`
          : `${t('contacts.confirmationModal.importMessage')}`}
      </ConfirmationModal>
      <ConfirmationModal
        title={
          deletingFlow
            ? `Deseja duplicar o fluxo ${deletingFlow.name}?`
            : `${t('contacts.confirmationModal.importTitlte')}`
        }
        open={confirmDuplicateOpen}
        onClose={setConfirmDuplicateOpen}
        onConfirm={() =>
          deletingFlow ? handleDuplicateFlow(deletingFlow.id) : () => {}
        }
      >
        {deletingFlow
          ? `Tem certeza que deseja duplicar este fluxo?`
          : `${t('contacts.confirmationModal.importMessage')}`}
      </ConfirmationModal>
      <div className={classes.headerContainer}>
        <Typography variant="h6" className={classes.title}>
          Fluxos de conversa
        </Typography>
        <MainHeaderButtonsWrapper>
          <TextField
            className={classes.searchField}
            placeholder="Buscar fluxo..."
            type="search"
            value={searchParam}
            onChange={handleSearch}
            variant="outlined"
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon style={{ color: 'gray' }} />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="contained"
            onClick={handleOpenContactModal}
            className={classes.addButton}
          >
            Novo Fluxo
          </Button>
        </MainHeaderButtonsWrapper>
      </div>
      <Paper
        className={classes.mainPaper}
        variant="outlined"
        onScroll={handleScroll}
      >
        <Stack spacing={1}>
          {flows.map(flow => (
            <div
              key={flow.id}
              className={classes.flowItem}
              onClick={() => history.push(`/flowbuilder/${flow.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <Grid container alignItems="center" spacing={2}>
                <Grid item xs={12} sm={5}>
                  <div className={classes.flowName}>
                    <IoAppsOutline size={20} className={classes.actionIcon} />
                    <span>{flow.name}</span>
                  </div>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={flow.active || false}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleToggleFlowStatus(flow);
                        }}
                        color="primary"
                        size="small"
                      />
                    }
                    label={
                      <Typography className={classes.flowStatus} variant="body2">
                        {flow.active ? 'Ativo' : 'Desativado'}
                      </Typography>
                    }
                    onClick={(e) => e.stopPropagation()}
                    style={{ margin: 0 }}
                  />
                </Grid>
                <Grid item xs={12} sm={3} style={{ display: 'flex', justifyContent: 'flex-end' }}>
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
                </Grid>
              </Grid>
            </div>
          ))}

          <Menu
            id="basic-menu"
            anchorEl={anchorEl}
            open={open}
            onClose={handleClose}
            className={classes.menu}
          >
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                handleEditFlow();
              }}
            >
              Editar nome
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                exportLink();
              }}
            >
              Editar fluxo
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                if (deletingFlow) {
                  handleToggleFlowStatus(deletingFlow);
                }
              }}
            >
              {deletingFlow?.active ? 'Desativar fluxo' : 'Ativar fluxo'}
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                setConfirmDuplicateOpen(true);
              }}
            >
              Duplicar
            </MenuItem>
            <MenuItem
              className={classes.menuItem}
              onClick={() => {
                handleClose();
                setConfirmOpen(true);
              }}
            >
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
      <ContextualHelpButton pageKey="flow-builder" />
    </MainContainer>
  );
}