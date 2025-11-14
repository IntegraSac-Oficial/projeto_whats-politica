import React, { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  Checkbox,
  FormControlLabel,
  IconButton,
  Box
} from "@material-ui/core";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import {
  FiX,
  FiUsers,
  FiInfo
} from 'react-icons/fi';
import { toast } from "react-toastify";
import api from "../../services/api";
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

const useStyles = makeStyles(theme => ({
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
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
  userOption: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(255, 255, 255, 0.8)',
    padding: '12px 16px',
    borderRadius: '12px',
    marginBottom: '8px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.06)' 
        : 'rgba(255, 255, 255, 1)',
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(0, 0, 0, 0.1)',
      transform: 'translateX(4px)',
    },
    '& .MuiFormControlLabel-label': {
      fontSize: '14px',
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    }
  },
  infoBox: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(25, 118, 210, 0.15)' 
      : '#e3f2fd',
    borderRadius: '12px',
    padding: '16px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(25, 118, 210, 0.3)' : '#bbdefb'}`,
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
  },
  infoIcon: {
    color: theme.palette.type === 'dark' ? '#64b5f6' : '#1976d2',
    fontSize: '20px',
    marginTop: '2px',
    flexShrink: 0,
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
  usersList: {
    maxHeight: '300px',
    overflowY: 'auto',
    paddingRight: '8px',
    '&::-webkit-scrollbar': {
      width: '8px',
    },
    '&::-webkit-scrollbar-track': {
      background: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : 'rgba(0, 0, 0, 0.05)',
      borderRadius: '4px',
    },
    '&::-webkit-scrollbar-thumb': {
      background: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.2)' 
        : 'rgba(0, 0, 0, 0.2)',
      borderRadius: '4px',
      '&:hover': {
        background: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.3)' 
          : 'rgba(0, 0, 0, 0.3)',
      },
    },
  },
  loadingContainer: {
    textAlign: 'center',
    padding: '40px 20px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px 20px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
  }
}));

export default function FlowBuilderAddCarteiraModal({
  open,
  onSave,
  data,
  onUpdate,
  close
}) {
  const classes = useStyles();
  const theme = useTheme();
  const [activeModal, setActiveModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);

  // Obter cor da categoria do node (carteira está na categoria Avançados - índigo)
  const nodeCategoryColor = getNodeColorByCategory('carteira');
  const darkMode = theme.palette.type === 'dark';

  useEffect(() => {
    if (open === 'create' || open === 'edit') {
      setActiveModal(true);
      loadUsers();
      
      if (open === 'edit' && data?.data?.userIds) {
        setSelectedUsers(data.data.userIds);
      } else {
        setSelectedUsers([]);
      }
    } else {
      setActiveModal(false);
    }
  }, [open, data]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: {
          forCarteira: true
        }
      });
      setUsers(data.users || []);
    } catch (err) {
      toast.error('Erro ao carregar usuários');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    close(null);
    setActiveModal(false);
    setSelectedUsers([]);
  };

  const handleSave = () => {
    if (selectedUsers.length === 0) {
      toast.error('Por favor, selecione pelo menos um usuário');
      return;
    }

    // Mapear IDs e nomes de usuários para salvar no nó
    const selectedUserData = users
      .filter(user => selectedUsers.includes(user.id))
      .map(user => ({
        id: user.id,
        name: user.name
      }));

    const formData = {
      userIds: selectedUserData.map(u => u.id),
      userNames: selectedUserData.map(u => u.name)
    };

    if (open === 'edit') {
      onUpdate({
        ...data,
        data: formData
      });
    } else if (open === 'create') {
      onSave(formData);
    }
    handleClose();
  };

  const handleUserToggle = (userId) => {
    setSelectedUsers(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const labels = {
    title: open === 'edit' ? 'Editar Carteira de Clientes' : 'Configurar Carteira de Clientes',
    btn: open === 'edit' ? 'Atualizar' : 'Salvar'
  };

  return (
    <Dialog 
      open={Boolean(activeModal)} 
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
        }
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
        <Box
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }}
        />
        
        <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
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
            <FiUsers style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {labels.title}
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
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        <Box className={classes.sectionContainer}>
          <Typography className={classes.sectionTitle}>
            <FiUsers style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Responsáveis pela Carteira
          </Typography>

          {loading ? (
            <Box className={classes.loadingContainer}>
              <Typography variant="body2">Carregando usuários...</Typography>
            </Box>
          ) : (
            <Box className={classes.usersList}>
              {users.map(user => (
                <FormControlLabel
                  key={user.id}
                  control={
                    <Checkbox 
                      checked={selectedUsers.includes(user.id)} 
                      onChange={() => handleUserToggle(user.id)}
                      color="primary"
                    />
                  }
                  label={user.name || `Usuário #${user.id}`}
                  className={classes.userOption}
                />
              ))}
              
              {users.length === 0 && (
                <Box className={classes.emptyState}>
                  <Typography variant="body2">
                    Nenhum usuário encontrado
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>
        
        <Box className={classes.infoBox}>
          <FiInfo className={classes.infoIcon} />
          <Typography 
            variant="body2" 
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
              lineHeight: 1.6,
            }}
          >
            O nó irá verificar se o contato está atribuído a algum dos usuários selecionados acima.
            Se sim, o fluxo seguirá pelo caminho correspondente. Caso contrário, seguirá pelo caminho "Outros".
          </Typography>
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
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
          }}
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={selectedUsers.length === 0}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            opacity: selectedUsers.length === 0 ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (selectedUsers.length > 0) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
