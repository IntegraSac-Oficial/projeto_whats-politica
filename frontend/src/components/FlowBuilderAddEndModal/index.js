import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  Typography,
  Box,
  Divider
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { Stop, PowerSettingsNew } from '@mui/icons-material';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    minWidth: 400,
    padding: theme.spacing(3)
  },
  title: {
    backgroundColor: theme.palette.type === 'dark' ? '#424242' : '#f44336',
    color: 'white',
    '& h2': {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing(1)
    }
  },
  optionContainer: {
    marginTop: theme.spacing(2)
  },
  radioOption: {
    display: 'flex',
    alignItems: 'flex-start',
    padding: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
    borderRadius: 8,
    border: `1px solid ${theme.palette.divider}`,
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : 'rgba(0, 0, 0, 0.02)'
    }
  },
  radioOptionSelected: {
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(33, 150, 243, 0.1)' 
      : 'rgba(33, 150, 243, 0.05)'
  },
  optionIcon: {
    marginRight: theme.spacing(1.5),
    marginTop: 2,
    color: theme.palette.text.secondary
  },
  optionContent: {
    flex: 1
  },
  optionTitle: {
    fontWeight: 600,
    marginBottom: theme.spacing(0.5)
  },
  optionDescription: {
    fontSize: 12,
    color: theme.palette.text.secondary,
    lineHeight: 1.4
  },
  warningBox: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(1.5),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 152, 0, 0.1)' 
      : 'rgba(255, 152, 0, 0.08)',
    borderRadius: 8,
    border: `1px solid ${theme.palette.warning.main}`
  },
  warningText: {
    fontSize: 12,
    color: theme.palette.warning.main
  }
}));

const ACTION_OPTIONS = [
  {
    value: 'close_ticket',
    label: 'Encerrar ticket',
    description: 'Fecha o ticket normalmente. Se o cliente enviar uma nova mensagem, o ticket será reaberto e o fluxo poderá ser executado novamente.',
    icon: PowerSettingsNew,
    warning: null
  },
  {
    value: 'stop_flow',
    label: 'Parar fluxo (manter ticket aberto)',
    description: 'Para o fluxo permanentemente para este ticket. O ticket continua aberto para atendimento humano. O fluxo NÃO será reiniciado mesmo se o cliente enviar novas mensagens.',
    icon: Stop,
    warning: 'O fluxo será desativado permanentemente para este ticket até que seja reativado manualmente.'
  }
];

const FlowBuilderAddEndModal = ({ open, data, onUpdate, close }) => {
  const classes = useStyles();
  const [action, setAction] = useState('close_ticket');

  useEffect(() => {
    if (data?.data?.action) {
      setAction(data.data.action);
    } else {
      setAction('close_ticket');
    }
  }, [data]);

  const handleSave = () => {
    console.log('🔍 [END MODAL] handleSave called');
    console.log('🔍 [END MODAL] data:', data);
    console.log('🔍 [END MODAL] action:', action);
    console.log('🔍 [END MODAL] onUpdate exists:', !!onUpdate);
    
    if (onUpdate) {
      // Passar apenas os dados, sem o ID (handleNodeConfigSave usa selectedNode para identificar)
      // Mesclar com data.data existente para preservar outras propriedades
      const nodeData = {
        ...(data?.data || {}),
        action
      };
      console.log('🔍 [END MODAL] Calling onUpdate with nodeData:', nodeData);
      onUpdate(nodeData);
    } else {
      console.warn('🔍 [END MODAL] onUpdate is not defined');
    }
    close(null);
  };

  const handleClose = () => {
    close(null);
  };

  const selectedOption = ACTION_OPTIONS.find(opt => opt.value === action);

  return (
    <Dialog 
      open={open === 'edit' || open === 'create'} 
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle className={classes.title}>
        <Stop />
        Configurar Fim do Fluxo
      </DialogTitle>
      
      <DialogContent className={classes.dialogContent}>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Escolha o que acontece quando o fluxo chega a este ponto:
        </Typography>

        <FormControl component="fieldset" className={classes.optionContainer} fullWidth>
          <RadioGroup value={action} onChange={(e) => setAction(e.target.value)}>
            {ACTION_OPTIONS.map((option) => {
              const IconComponent = option.icon;
              const isSelected = action === option.value;
              
              return (
                <Box 
                  key={option.value}
                  className={`${classes.radioOption} ${isSelected ? classes.radioOptionSelected : ''}`}
                  onClick={() => setAction(option.value)}
                  style={{ cursor: 'pointer' }}
                >
                  <IconComponent className={classes.optionIcon} />
                  <Box className={classes.optionContent}>
                    <FormControlLabel
                      value={option.value}
                      control={<Radio color="primary" />}
                      label={
                        <Box>
                          <Typography className={classes.optionTitle}>
                            {option.label}
                          </Typography>
                          <Typography className={classes.optionDescription}>
                            {option.description}
                          </Typography>
                        </Box>
                      }
                      style={{ margin: 0, width: '100%' }}
                    />
                  </Box>
                </Box>
              );
            })}
          </RadioGroup>
        </FormControl>

        {selectedOption?.warning && (
          <Box className={classes.warningBox}>
            <Typography className={classes.warningText}>
              ⚠️ {selectedOption.warning}
            </Typography>
          </Box>
        )}
      </DialogContent>

      <Divider />
      
      <DialogActions>
        <Button onClick={handleClose} color="default">
          Cancelar
        </Button>
        <Button onClick={handleSave} color="primary" variant="contained">
          Salvar
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderAddEndModal;
