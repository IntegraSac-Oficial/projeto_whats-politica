import React, { useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Select,
  MenuItem,
  Typography,
  IconButton,
  Box,
  FormControl,
  InputLabel,
} from '@material-ui/core';
import {
  FiX,
  FiTag,
  FiUsers,
  FiCheck,
  FiList
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import useAuth from '../../hooks/useAuth.js';
import api from '../../services/api';

const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1,
  },
  extraAttr: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnWrapper: {
    position: 'relative',
  },
  sectionContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
    borderRadius: '16px',
    marginBottom: '20px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    letterSpacing: '-0.01em',
  },
  modernSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
}));

const FlowBuilderAddTicketModal = ({ 
  open, 
  onSave, 
  data, 
  onUpdate, 
  close 
}) => {
  const { user } = useAuth();
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);

  // Obter cor da categoria do node (ticket está na categoria Ações - vermelho)
  const nodeCategoryColor = getNodeColorByCategory('ticket');
  const darkMode = theme.palette.type === 'dark';

  const [activeModal, setActiveModal] = useState(false);
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedQueue, setQueueSelected] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    if (open === 'edit') {
      (async () => {
        try {
          if (!user) {
            return;
          }

          const { data: queueData } = await api.get('/queue');
          const { data: userData } = await api.get('/users/list', {
            params: {
              companyId: user.companyId,
            },
          });

          setQueues(queueData);
          setUsers(userData);

          if (data) {
            const queue = queueData.find(item => item.id === data.data.queue?.id);
            const oldUser = userData.find(item => item.id === data.data.user?.id);

            if (queue) {
              setQueueSelected(queue.id);
            }
            if (oldUser) {
              setSelectedUser(oldUser.id);
            } else {
              setSelectedUser('none');
            }
          }

          setActiveModal(true);
        } catch (error) {
          console.error(error);
          toast.error('Erro ao carregar dados');
        }
      })();
    } else if (open === 'create') {
      (async () => {
        try {
          if (!user) {
            return;
          }

          const { data: queueData } = await api.get('/queue');
          const { data: userData } = await api.get('/users/list', {
            params: {
              companyId: user.companyId,
            },
          });
          setUsers(userData);
          setQueues(queueData);
          setActiveModal(true);
        } catch (error) {
          console.log(error);
          toast.error('Erro ao carregar dados');
        }
      })();
    }
    return () => {
      isMounted.current = false;
    };
  }, [open, user, data]);

  const handleClose = () => {
    close(null);
    setActiveModal(false);
    setQueueSelected(null);
    setSelectedUser(null);
  };

  const handleSaveContact = () => {
    console.log('=== TICKET MODAL SAVE DEBUG ===');
    console.log('selectedQueue:', selectedQueue);
    console.log('selectedUser:', selectedUser);
    console.log('open:', open);
    console.log('data:', data);
    
    if (!selectedQueue) {
      return toast.error('Selecione uma fila');
    }

    if (open === 'edit' && data) {
      const queue = queues.find(item => item.id === selectedQueue);
      const user = selectedUser === 'none' ? null : users.find(item => item.id === selectedUser);

      console.log('EDIT MODE - Found queue:', queue);
      console.log('EDIT MODE - Found user:', user);

      if (queue) {
        const updateData = {
          queue, 
          user: user || null,
          queueId: queue.id,
          userId: user ? user.id : null
        };
        console.log('🎫 [Ticket Modal] EDIT MODE - Calling onUpdate with:', JSON.stringify(updateData, null, 2));
        onUpdate(updateData);
      }
    } else if (open === 'create') {
      const queue = queues.find(item => item.id === selectedQueue);
      const user = selectedUser === 'none' ? null : users.find(item => item.id === selectedUser);

      console.log('CREATE MODE - Found queue:', queue);
      console.log('CREATE MODE - Found user:', user);

      if (queue) {
        const saveData = {
          queue,
          user: user || null,
          queueId: queue.id,
          userId: user ? user.id : null
        };
        console.log('🎫 [Ticket Modal] CREATE MODE - Calling onSave with:', JSON.stringify(saveData, null, 2));
        onSave(saveData);
      }
    }
    handleClose();
  };

  return (
    <div className={classes.root}>
      <Dialog
        open={activeModal}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          style: {
            borderRadius: '24px',
            overflow: 'hidden',
            boxShadow: darkMode 
              ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
              : '0 20px 60px rgba(0, 0, 0, 0.15)',
            background: darkMode 
              ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
              : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
            border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          },
        }}
      >
        <DialogTitle 
          style={{
            background: darkMode 
              ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
              : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
            borderBottom: `2px solid ${nodeCategoryColor}40`,
            padding: '20px 28px',
            margin: 0,
            position: 'relative',
            overflow: 'hidden',
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* Efeito de brilho sutil */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }} />
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
            <Typography 
              variant="h6" 
              style={{ 
                fontWeight: 700,
                fontSize: '20px',
                letterSpacing: '-0.02em',
                color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <FiTag style={{ fontSize: '24px', color: nodeCategoryColor }} />
              {open === 'create' ? 'Adicionar transferência de ticket' : 'Editar transferência de ticket'}
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                padding: '8px',
                borderRadius: '10px',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <FiX style={{ fontSize: '20px' }} />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent
          dividers
          style={{
            padding: '28px',
            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
            maxHeight: '70vh',
            overflowY: 'auto',
            backdropFilter: 'blur(20px)',
          }}
        >
          <Box>
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiList style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Selecione uma fila
              </Typography>
              <FormControl fullWidth variant="outlined" className={classes.modernSelect}>
                <Select
                  labelId="queue-select-label"
                  id="queue-select"
                  value={selectedQueue || ''}
                  onChange={e => {
                    setQueueSelected(e.target.value);
                  }}
                  displayEmpty
                  style={{
                    borderRadius: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                  }}
                  renderValue={(value) => {
                    if (!value) {
                      return (
                        <Typography style={{ 
                          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                          fontSize: '14px',
                        }}>
                          Selecione uma fila
                        </Typography>
                      );
                    }
                    const queue = queues.find(w => w.id === value);
                    return queue ? queue.name : 'Selecione uma fila';
                  }}
                >
                  {queues.map((queue, index) => (
                    <MenuItem key={index} value={queue.id} style={{ fontSize: '14px' }}>
                      {queue.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>

            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiUsers style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Selecione um atendente (opcional)
              </Typography>
              <FormControl fullWidth variant="outlined" className={classes.modernSelect}>
                <Select
                  labelId="user-select-label"
                  id="user-select"
                  value={selectedUser || ''}
                  onChange={e => {
                    setSelectedUser(e.target.value);
                  }}
                  displayEmpty
                  style={{
                    borderRadius: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                  }}
                  renderValue={(value) => {
                    if (!value) {
                      return (
                        <Typography style={{ 
                          color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                          fontSize: '14px',
                        }}>
                          Selecione um atendente
                        </Typography>
                      );
                    }
                    if (value === 'none') {
                      return '(Nenhum)';
                    }
                    const user = users.find(u => u.id === value);
                    return user ? user.name : 'Selecione um atendente';
                  }}
                >
                  <MenuItem value="none" style={{ fontSize: '14px' }}>
                    (Nenhum)
                  </MenuItem>
                  {users.map((user, index) => (
                    <MenuItem key={index} value={user.id} style={{ fontSize: '14px' }}>
                      {user.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </div>

           </Box>
        </DialogContent>
        <DialogActions
          style={{
            padding: '20px 28px',
            borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
            flexShrink: 0,
            background: darkMode 
              ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
              : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
            justifyContent: 'flex-end',
            gap: '12px',
            backdropFilter: 'blur(20px)',
          }}
        >
          <Button 
            onClick={handleClose} 
            variant="outlined"
            className={classes.modernButton}
            style={{
              color: '#ef4444',
              borderColor: 'rgba(239, 68, 68, 0.3)',
              backgroundColor: 'rgba(239, 68, 68, 0.05)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            className={classes.modernButton}
            onClick={handleSaveContact}
            style={{
              background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
              color: '#fff',
              boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
            }}
            startIcon={<FiCheck />}
          >
            {open === 'create' ? 'Adicionar' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default FlowBuilderAddTicketModal;