import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  makeStyles,
  useTheme,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@material-ui/core';
import { toast } from 'react-toastify';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
    minWidth: '400px',
    padding: theme.spacing(3),
  },
  formControl: {
    minWidth: '100%',
  },
  variableField: {
    marginBottom: theme.spacing(2),
  },
}));

interface ISetVariableNodeData {
  variableName: string;
  value: string;
}

interface ISetVariableNode {
  id: string;
  data: ISetVariableNodeData;
}

interface FlowBuilderSetVariableNodeModalProps {
  open: string | false;
  data?: ISetVariableNode;
  onSave?: (data: ISetVariableNodeData) => void;
  onUpdate?: (id: string, data: ISetVariableNodeData) => void;
  onClose?: () => void;
  variables?: Record<string, string>;
  setVariables?: (variables: Record<string, string>) => void;
}

export default function FlowBuilderSetVariableNodeModal({
  open,
  data,
  onSave,
  onUpdate,
  onClose,
  variables = {},
  setVariables,
}: FlowBuilderSetVariableNodeModalProps) {
  const classes = useStyles();
  const theme = useTheme();
  
  const [activeModal, setActiveModal] = useState(false);
  const [value, setValue] = useState('');
  const [variableName, setVariableName] = useState('');

  useEffect(() => {
    if (open === 'edit' && data) {
      setValue(data.data?.value || '');
      setVariableName(data.data?.variableName || '');
      setActiveModal(true);
    } else if (open === 'create') {
      setValue('');
      setVariableName('');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }
  }, [open, data]);

  const handleClose = () => {
    setActiveModal(false);
    setValue('');
    setVariableName('');
    if (onClose) {
      onClose();
    }
  };

  const handleSave = () => {
    if (!variableName.trim()) {
      toast.error('Nome da variável é obrigatório');
      return;
    }

    if (!value.trim()) {
      toast.error('Valor da variável é obrigatório');
      return;
    }

    const nodeData: ISetVariableNodeData = {
      variableName: variableName.trim(),
      value: value.trim(),
    };

    if (open === 'edit' && data && onUpdate) {
      onUpdate(data.id, nodeData);
    } else if (open === 'create' && onSave) {
      onSave(nodeData);
    }

    handleClose();
  };

  const availableVariables = Object.keys(variables);

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        style: {
          backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
        },
      }}
    >
      <DialogTitle>
        {open === 'edit' ? 'Editar Variável' : 'Definir Variável'}
      </DialogTitle>
      
      <DialogContent className={classes.dialogContent}>
        <VariableInput
          label="Valor da Variável"
          value={value}
          onChange={setValue}
          variables={variables}
          setVariables={setVariables}
          fullWidth
          variant="outlined"
          className={classes.variableField}
          placeholder="Digite o valor ou use {{variavel}} para referenciar outras variáveis"
        />

        <FormControl variant="outlined" className={classes.formControl}>
          <InputLabel>Nome da Variável</InputLabel>
          <Select
            value={variableName}
            onChange={(e) => setVariableName(e.target.value)}
            label="Nome da Variável"
          >
            {availableVariables.map((variable) => (
              <MenuItem key={variable} value={variable}>
                {variable}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="Ou digite um novo nome"
          value={variableName}
          onChange={(e) => setVariableName(e.target.value)}
          variant="outlined"
          fullWidth
          placeholder="Digite o nome da nova variável"
          helperText="Você pode selecionar uma variável existente acima ou criar uma nova aqui"
        />
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} color="primary">
          Cancelar
        </Button>
        <Button 
          onClick={handleSave} 
          color="primary" 
          variant="contained"
        >
          {open === 'edit' ? 'Salvar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}