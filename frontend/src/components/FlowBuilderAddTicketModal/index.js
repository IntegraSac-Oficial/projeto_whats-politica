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
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Close } from '@material-ui/icons';
import { toast } from 'react-toastify';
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
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '16px',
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

  // Definindo cores baseadas no tema
  const darkMode = theme.palette.type === 'dark';
  const headerBgColor = darkMode ? '#2c2c2c' : '#f5f5f5';
  const contentBgColor = darkMode ? '#1e1e1e' : '#ffffff';
  const borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
  const sectionBgColor = darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)';
  const inputBgColor = darkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
  const primaryTextColor = darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)';
  const deleteButtonColor = darkMode ? '#ff5252' : '#d32f2f';
  const deleteButtonBgColor = darkMode ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)';
  const deleteButtonBorderColor = darkMode ? 'rgba(255, 82, 82, 0.5)' : 'rgba(211, 47, 47, 0.5)';
  const primaryButtonShadow = darkMode ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)';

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
        console.log('EDIT MODE - Calling onUpdate with:', updateData);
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
        console.log('CREATE MODE - Calling onSave with:', saveData);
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
        maxWidth="md"
        PaperProps={{
          style: {
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle 
          style={{
            backgroundColor: headerBgColor,
            borderBottom: `1px solid ${borderColor}`,
            padding: '16px 24px',
            margin: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              {open === 'create' ? 'Adicionar transferência de ticket' : 'Editar transferência de ticket'}
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: primaryTextColor,
                padding: '8px'
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent
          dividers
          style={{
            padding: '24px',
            backgroundColor: contentBgColor,
            maxHeight: '70vh',
            overflowY: 'auto'
          }}
        >
          <Box>
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Selecione uma fila
              </Typography>
              <Select
                labelId="queue-select-label"
                id="queue-select"
                value={selectedQueue || ''}
                style={{ 
                  width: '100%',
                  backgroundColor: inputBgColor,
                  borderRadius: '8px',
                }}
                onChange={e => {
                  setQueueSelected(e.target.value);
                }}
                displayEmpty
                renderValue={(value) => {
                  if (!value) {
                    return 'Selecione uma fila';
                  }
                  const queue = queues.find(w => w.id === value);
                  return queue ? queue.name : 'Selecione uma fila';
                }}
              >
                {queues.map((queue, index) => (
                  <MenuItem dense key={index} value={queue.id}>
                    {queue.name}
                  </MenuItem>
                ))}
              </Select>
            </div>

            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Selecione um atendente (opcional)
              </Typography>
              <Select
                labelId="user-select-label"
                id="user-select"
                value={selectedUser || ''}
                style={{ 
                  width: '100%',
                  backgroundColor: inputBgColor,
                  borderRadius: '8px',
                }}
                onChange={e => {
                  setSelectedUser(e.target.value);
                }}
                displayEmpty
                renderValue={(value) => {
                  if (!value) {
                    return 'Selecione um atendente';
                  }
                  if (value === 'none') {
                    return '(Nenhum)';
                  }
                  const user = users.find(u => u.id === value);
                  return user ? user.name : 'Selecione um atendente';
                }}
              >
                <MenuItem dense value="none">
                  (Nenhum)
                </MenuItem>
                {users.map((user, index) => (
                  <MenuItem dense key={index} value={user.id}>
                    {user.name}
                  </MenuItem>
                ))}
              </Select>
            </div>
           </Box>
        </DialogContent>
        <DialogActions
          style={{
            padding: '16px 24px',
            borderTop: `1px solid ${borderColor}`,
            backgroundColor: headerBgColor,
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <Button 
            onClick={handleClose} 
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 16px',
              color: deleteButtonColor,
              borderColor: deleteButtonBorderColor,
              backgroundColor: deleteButtonBgColor,
            }}
            variant="outlined"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            color="primary"
            variant="contained"
            className={classes.btnWrapper}
            onClick={handleSaveContact}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: primaryButtonShadow,
            }}
          >
            {open === 'create' ? 'Adicionar' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default FlowBuilderAddTicketModal;