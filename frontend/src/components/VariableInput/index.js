import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemSecondaryAction,
  ListItemText,
  makeStyles,
  Popover,
  TextField,
  Typography,
  TextFieldProps,
  Tooltip,
} from '@material-ui/core';
import React, { useRef, useState, CSSProperties } from 'react';
import { GrTest } from 'react-icons/gr';
import { MdOutlineEdit, MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { Code, DataObject } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { SYSTEM_VARIABLES_LIST } from '../../constants/systemVariables';

const useStyles = makeStyles(theme => ({
  container: {
    display: 'flex',
    alignItems: 'center',
  },
  variableButton: {
    marginTop: theme.spacing(1),
  },
  list: {
    overflow: 'auto',
    minWidth: '200px',
  },
  testValueButton: {
    marginLeft: theme.spacing(1),
  },
  modalContent: {
    flexDirection: 'column',
    gap: theme.spacing(2),
    padding: theme.spacing(2),
    minWidth: '400px',
  },
  modalTextField: {
    marginBottom: theme.spacing(2),
  },
}));

// interface IVariableInputProps extends Omit<TextFieldProps, 'onChange'> {
//   variables?: Record<string, string>;
//   setVariables?: (variables: Record<string, string>) => void;
//   variablesTestValues?: Record<string, string>;
//   setVariablesTestValues?: (variablesTestValues: Record<string, string>) => void;
//   onChange?: (value: string) => void;
  // value?: string;
  // label?: string;
  // handleSaveVariablesTestValues?: (variablesTestValues: Record<string, string>) => void;
  // containerStyle?: CSSProperties;
  // canTest?: boolean;
  // type?: string;
// }

// interface IVariableModalProps {
//   modalOpen: boolean;
//   handleCloseModal: () => void;
//   newVariable: {
//     name: string;
//     value: string;
//     testValue: string;
  // };
  // setNewVariable: (variable: { name: string; value: string; testValue: string }) => void;
  // handleAddEditVariable: () => void;
  // isEditing?: boolean;
// }

export default function VariableInput({
  variables = {},
  setVariables = () => {},
  variablesTestValues = {},
  setVariablesTestValues = () => {},
  onChange = () => {},
  value = '',
  label = '',
  handleSaveVariablesTestValues = () => {},
  containerStyle = {},
  canTest = false,
  type: initialType = 'text',
  ...props
}) {
  // Fix: Ensure variables is always an object
  const safeVariables = variables && typeof variables === 'object' ? variables : {};
  const safeVariablesTestValues = variablesTestValues && typeof variablesTestValues === 'object' ? variablesTestValues : {};
  const classes = useStyles();

  const [anchorEl, setAnchorEl] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [newVariable, setNewVariable] = useState({
    name: '',
    value: '',
    testValue: '',
  });

  const inputRef = useRef(null);
  const [type, setType] = useState(initialType);

  const handleVariableClick = (variable) => {
    const input = inputRef.current;

    if (!input) {
      return; // Silently return instead of throwing
    }

    const cursorPosition = input.selectionStart || 0;

    // Novo valor para o input
    let newValue;
    if (value) {
      newValue =
        value.substring(0, cursorPosition) +
        `{{${variable}}}` +
        value.substring(cursorPosition);
    } else {
      newValue = `{{${variable}}}`;
    }

    if (onChange) {
      onChange(newValue);
    } else if (input) {
      const inputValue = input.value;

      input.value =
        inputValue.substring(0, cursorPosition) +
        `{{${variable}}}` +
        inputValue.substring(cursorPosition);
    }

    setAnchorEl(null);

    // Ajusta o cursor para depois da variável inserida
    setTimeout(() => {
      const newPosition = cursorPosition + variable.length + 4; // 4 é o tamanho de "{{}}"

      if (input) {
        input.setSelectionRange(newPosition, newPosition);
        input.focus();
      }
    }, 0);
  };

  const handleEditVariable = (variable) => {
    setIsEditing(true);
    setNewVariable({
      name: variable,
      value: safeVariables[variable] || '',
      testValue: safeVariablesTestValues[variable] || '',
    });
    setModalOpen(true);
  };

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setNewVariable({ name: '', value: '', testValue: '' });
    setIsEditing(false);
  };

  const handleCloseModal = () => {
    setNewVariable({ name: '', value: '', testValue: '' });
    setIsEditing(false);
    setModalOpen(false);
  };

  const handleAddEditVariable = () => {
    // Verifica se o nome e o valor da variável foram preenchidos
    let canCloseModal = false;

    // Verificando se a variável já existe
    if (Object.keys(safeVariables).includes(newVariable.name) && !isEditing) {
      if (SYSTEM_VARIABLES_LIST.includes(newVariable.name)) {
        toast.error(
          'Não é possível criar variáveis com o nome de uma variável do sistema.',
        );
        return;
      }

      toast.error('Variável já existe.');
      return;
    } else if (
      isEditing && !Object.keys(safeVariables).includes(newVariable.name)
    ) {
      toast.error('Variável para ser editada não existe!');
      return;
    } else if (isEditing && Object.keys(safeVariables).includes(newVariable.name)) {
      const newVariablesTestValues = { ...safeVariablesTestValues };
      newVariablesTestValues[newVariable.name] = newVariable.testValue;

      if (setVariablesTestValues) {
        setVariablesTestValues(newVariablesTestValues);
      }
      if (handleSaveVariablesTestValues) {
        handleSaveVariablesTestValues(newVariablesTestValues);
      }

      canCloseModal = true;
    }

    // Adiciona variáveis
    if (newVariable.name && !isEditing) {
      // Adiciona a variável ao objeto de variáveis
      const newVariables = { ...safeVariables };
      newVariables[newVariable.name] = newVariable.value;

      if (setVariables) {
        setVariables(newVariables);
      }

      // Adiciona os valores de teste ao objeto de valores de teste
      if (newVariable.testValue) {
        const newVariablesTestValues = { ...safeVariablesTestValues };
        newVariablesTestValues[newVariable.name] = newVariable.testValue;

        if (setVariablesTestValues) {
          setVariablesTestValues(newVariablesTestValues);
        }
        if (handleSaveVariablesTestValues) {
          handleSaveVariablesTestValues(newVariablesTestValues);
        }
      }

      canCloseModal = true;
    }

    // Fecha o modal se tudo foi preenchido corretamente
    if (canCloseModal) {
      handleCloseModal();
    } else {
      toast.error('Preencha pelo menos o nome da variável.');
    }
  };

  const open = Boolean(anchorEl);

  return (
    <div className={classes.container} style={containerStyle}>
      <TextField
        {...props}
        inputRef={inputRef}
        value={value}
        onChange={(e) => {
          if (onChange) {
            onChange(e.target.value);
          }
        }}
        label={label}
        type={type}
      />

      {initialType === 'password' && (
        <IconButton
          onClick={() => setType(type === 'password' ? 'text' : 'password')}
          size="small"
        >
          {type === 'password' ? <MdVisibility /> : <MdVisibilityOff />}
        </IconButton>
      )}

      <Tooltip title="Inserir variáveis" arrow>
        <IconButton
          onClick={handleClick}
          className={classes.variableButton}
          style={{
            marginLeft: '8px',
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid #3f51b5',
            color: '#3f51b5',
            backgroundColor: 'rgba(63, 81, 181, 0.04)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = 'rgba(63, 81, 181, 0.08)';
            e.target.style.borderColor = '#303f9f';
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = 'rgba(63, 81, 181, 0.04)';
            e.target.style.borderColor = '#3f51b5';
            e.target.style.transform = 'scale(1)';
          }}
        >
          <Code style={{ fontSize: '18px' }} />
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'left',
        }}
      >
        <List className={classes.list}>
          {Object.keys(safeVariables).map(variable => (
            <ListItem
              button
              key={variable}
              onClick={() => handleVariableClick(variable)}
            >
              <ListItemText primary={variable} />
              {canTest && (
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditVariable(variable);
                    }}
                    className={classes.testValueButton}
                  >
                    <GrTest />
                  </IconButton>
                </ListItemSecondaryAction>
              )}
            </ListItem>
          ))}
          <ListItem
            button
            onClick={() => {
              setModalOpen(true);
              setAnchorEl(null);
            }}
          >
            <ListItemText primary="+ Adicionar Nova Variável" />
          </ListItem>
        </List>
      </Popover>

      <VariableModal
        modalOpen={modalOpen}
        handleCloseModal={handleCloseModal}
        newVariable={newVariable}
        setNewVariable={setNewVariable}
        handleAddEditVariable={handleAddEditVariable}
        isEditing={isEditing}
      />
    </div>
  );
}

function VariableModal({
  modalOpen,
  handleCloseModal,
  newVariable,
  setNewVariable,
  handleAddEditVariable,
  isEditing = false,
}) {
  const classes = useStyles();

  return (
    <Dialog open={modalOpen} onClose={handleCloseModal} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isEditing
          ? newVariable.name + ' - Editar Valor de Teste'
          : 'Adicionar Nova Variável'}
      </DialogTitle>
      <DialogContent className={classes.modalContent}>
        {!isEditing && (
          <TextField
            label="Nome da Variável"
            value={newVariable.name}
            onChange={(e) =>
              setNewVariable({ ...newVariable, name: e.target.value })
            }
            fullWidth
            autoFocus
            className={classes.modalTextField}
          />
        )}
        
        {!isEditing && (
          <TextField
            label="Valor da Variável"
            value={newVariable.value}
            onChange={(e) =>
              setNewVariable({ ...newVariable, value: e.target.value })
            }
            fullWidth
            className={classes.modalTextField}
          />
        )}
        
        <TextField
          label="Valor de Teste"
          value={newVariable.testValue}
          onChange={(e) =>
            setNewVariable({ ...newVariable, testValue: e.target.value })
          }
          fullWidth
          className={classes.modalTextField}
        />
        {isEditing && (
          <Typography variant="caption" color="textSecondary">
            Apenas o valor de teste pode ser editado para variáveis existentes.
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCloseModal} color="primary">
          Cancelar
        </Button>
        <Button onClick={handleAddEditVariable} color="primary" variant="contained">
          {isEditing ? 'Salvar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}