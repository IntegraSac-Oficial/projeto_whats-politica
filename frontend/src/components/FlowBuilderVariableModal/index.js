import Button from "@material-ui/core/Button";
import { Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@material-ui/core';
import React from 'react';
import { useTheme } from '@material-ui/core/styles';
import IconButton from '@material-ui/core/IconButton';
import CloseIcon from '@material-ui/icons/Close';
import Typography from '@material-ui/core/Typography';

export default function FlowBuilderVariableModal({
  modalOpen,
  handleCloseModal,
  isEditing,
  newVariable,
  setNewVariable,
  handleAddVariable
}) {
  const theme = useTheme();
  
  return (
    <Dialog 
      open={modalOpen} 
      onClose={handleCloseModal}
      maxWidth="sm"
      fullWidth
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
          backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f5f5f5',
          borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
          padding: '16px 24px',
          margin: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {isEditing ? 'Editar Variável' : 'Adicionar Nova Variável'}
          </Typography>
          <IconButton
            onClick={handleCloseModal}
            size="small"
            style={{ 
              color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.5)',
              padding: '8px'
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      </DialogTitle>
      
      <DialogContent
        style={{
          padding: '24px',
          backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
        }}
      >
        <div style={{ marginTop: '8px', minWidth: '300px' }}>
          <TextField
            label="Nome da Variável"
            size="small"
            value={newVariable.name}  
            onChange={(e) => setNewVariable({ ...newVariable, name: e.target.value })}
            fullWidth
            autoFocus
            style={{ marginBottom: '24px' }}
            InputProps={{
              style: {
                borderRadius: '8px',
                backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
              }
            }}
            InputLabelProps={{
              style: {
                color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
              }
            }}
          />
          
          <TextField
            label="Valor da Variável"
            size="small"
            value={newVariable.value}
            onChange={(e) => setNewVariable({ ...newVariable, value: e.target.value })}
            fullWidth
            InputProps={{
              style: {
                borderRadius: '8px',
                backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
              }
            }}
            InputLabelProps={{
              style: {
                color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
              }
            }}
          />
        </div>
      </DialogContent>
      
      <DialogActions
        style={{
          padding: '16px 24px',
          borderTop: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
          backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f5f5f5',
          justifyContent: 'flex-end',
          gap: '12px',
        }}
      >
        <Button 
          variant="outlined" 
          onClick={handleCloseModal}
          style={{
            borderRadius: '8px',
            textTransform: 'none',
            padding: '8px 16px',
            color: theme.palette.type === 'dark' ? '#ff5252' : '#d32f2f',
            borderColor: theme.palette.type === 'dark' ? 'rgba(255, 82, 82, 0.5)' : 'rgba(211, 47, 47, 0.5)',
            backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)',
          }}
        >
          Cancelar
        </Button>
        <Button 
          variant="contained" 
          onClick={handleAddVariable}
          style={{
            borderRadius: '8px',
            textTransform: 'none',
            padding: '8px 24px',
            boxShadow: theme.palette.type === 'dark' ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)',
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
          }}
        >
          {isEditing ? 'Salvar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>  
  )
}