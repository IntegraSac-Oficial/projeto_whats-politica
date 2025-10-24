import Button from "@material-ui/core/Button";
import { green } from "@material-ui/core/colors";
import Dialog from "@material-ui/core/Dialog";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";
import DialogTitle from "@material-ui/core/DialogTitle";
import MenuItem from '@material-ui/core/MenuItem';
import Select from '@material-ui/core/Select';
import { makeStyles, useTheme } from "@material-ui/core/styles";
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import CloseIcon from '@mui/icons-material/Close';
import { Stack, Typography } from "@mui/material";
import IconButton from '@mui/material/IconButton';
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import VariableInput from "../VariableInput";

const useStyles = makeStyles(theme => ({
  root: {
    display: "flex",
    flexWrap: "wrap"
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1
  },
  btnWrapper: {
    position: "relative"
  },
  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12
  },
  dialogTitle: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: theme.spacing(3),
    '& .MuiTypography-h6': {
      fontWeight: 600,
      fontSize: '1.25rem'
    }
  },
  dialogContent: {
    padding: theme.spacing(3),
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#fafafa',
    minHeight: '400px'
  },
  conditionGroup: {
    border: '2px solid',
    borderColor: theme.palette.type === 'dark' ? 'rgba(103, 126, 234, 0.3)' : 'rgba(103, 126, 234, 0.2)',
    borderRadius: '12px',
    padding: theme.spacing(3),
    marginBottom: theme.spacing(3),
    position: 'relative',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(103, 126, 234, 0.05)' : 'rgba(103, 126, 234, 0.03)',
    boxShadow: '0 4px 12px rgba(103, 126, 234, 0.1)',
    transition: 'all 0.3s ease',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(103, 126, 234, 0.5)' : 'rgba(103, 126, 234, 0.4)',
      boxShadow: '0 6px 20px rgba(103, 126, 234, 0.15)',
    }
  },
  conditionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing(2),
    '& .MuiTypography-root': {
      fontWeight: 600,
      color: theme.palette.type === 'dark' ? '#667eea' : '#5a67d8',
      fontSize: '1.1rem'
    }
  },
  conditionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(1.5),
    borderRadius: '8px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.7)',
  },
  subCondition: {
    marginLeft: theme.spacing(4),
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    borderLeft: '3px solid #667eea',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(255, 255, 255, 0.5)',
    borderRadius: '0 8px 8px 0'
  },
  addButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    borderRadius: '8px',
    padding: theme.spacing(1, 2),
    '&:hover': {
      background: 'linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%)',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(103, 126, 234, 0.3)'
    }
  },
  deleteButton: {
    color: '#ef4444',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      transform: 'scale(1.1)'
    }
  }
}));

const initialCondition = {
  variable: "",
  operator: "equals_to",
  value: "",
  andConditions: [],
  orConditions: []
};

export default function FlowBuilderAddIfNodeModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
  variables,
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();
  const [activeModal, setActiveModal] = useState(false);
  const [conditions, setConditions] = useState([{ ...initialCondition }]);

  useEffect(() => {
    if (open === 'edit' && data?.data) {
      setConditions(data.data.conditions || [{ ...initialCondition }]);
      setActiveModal(true);
    } else if (open === 'create') {
      setActiveModal(true);
      setConditions([{ ...initialCondition }]);
    }
  }, [open, data]);

  const handleClose = () => {
    close(null);
    setActiveModal(false);
    setConditions([{ ...initialCondition }]);
  };

  const handleSave = () => {
    if (conditions.some(c => !c.variable || !c.value)) {
      toast.error('Por favor, preencha todas as condições principais');
      return;
    }

    const formData = {
      conditions: conditions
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

  const addCondition = () => {
    setConditions([...conditions, { ...initialCondition }]);
  };

  const removeCondition = (index) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const updateCondition = (index, field, value) => {
    const newConditions = [...conditions];
    newConditions[index][field] = value;
    setConditions(newConditions);
  };

  const addSubCondition = (conditionIndex) => {
    const newConditions = [...conditions];
    newConditions[conditionIndex].andConditions = [
      ...newConditions[conditionIndex].andConditions,
      { ...initialCondition, type: 'and' }
    ];
    setConditions(newConditions);
  };

  const removeSubCondition = (conditionIndex, subIndex, type) => {
    const newConditions = [...conditions];
    const subConditions = type === 'and' ? 'andConditions' : 'orConditions';
    newConditions[conditionIndex][subConditions] = newConditions[conditionIndex][subConditions]
      .filter((_, i) => i !== subIndex);
    setConditions(newConditions);
  };

  const updateSubCondition = (conditionIndex, subIndex, type, field, value) => {
    const newConditions = [...conditions];
    const subConditions = type === 'and' ? 'andConditions' : 'orConditions';
    newConditions[conditionIndex][subConditions][subIndex][field] = value;
    setConditions(newConditions);
  };

  const changeSubConditionType = (conditionIndex, subIndex, oldType, newType) => {
    const newConditions = [...conditions];
    const subCondition = newConditions[conditionIndex][`${oldType}Conditions`][subIndex];
    
    newConditions[conditionIndex][`${oldType}Conditions`] = 
      newConditions[conditionIndex][`${oldType}Conditions`].filter((_, i) => i !== subIndex);
    
    newConditions[conditionIndex][`${newType}Conditions`] = [
      ...newConditions[conditionIndex][`${newType}Conditions`],
      { ...subCondition, type: newType }
    ];
    
    setConditions(newConditions);
  };

  const renderConditionInputs = (condition, onChange) => (
    <Stack direction="row" spacing={2} alignItems="center">
      <VariableInput
        variables={variables}
        setVariables={setVariables}
        label="Variável"
        value={condition.variable}
        onChange={(value) => onChange('variable', value)}
        fullWidth
      />
      
      <Select
        value={condition.operator}
        onChange={(e) => onChange('operator', e.target.value)}
        style={{ 
          width: "200px",
          borderRadius: '8px',
          backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#fff',
        }}
      >
        <MenuItem value="equals_to">Igual a</MenuItem>
        <MenuItem value="not_equals_to">Diferente de</MenuItem>
        <MenuItem value="contains">Contém</MenuItem>
        <MenuItem value="greater_than">Maior que</MenuItem>
        <MenuItem value="less_than">Menor que</MenuItem>
        <MenuItem value="greater_than_or_equals">Maior ou igual a</MenuItem>
        <MenuItem value="less_than_or_equals">Menor ou igual a</MenuItem>
      </Select>

      <VariableInput
        variables={variables}
        setVariables={setVariables}
        label="Valor"
        value={condition.value}
        onChange={(value) => onChange('value', value)}
        fullWidth
      />
    </Stack>
  );

  return (
    <div className={classes.root}>
      <Dialog 
        open={Boolean(activeModal)} 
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
        <DialogTitle className={classes.dialogTitle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">
              Adicionar Condições
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: 'rgba(255, 255, 255, 0.8)',
                padding: '8px',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)'
                }
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent className={classes.dialogContent}>
          <Stack spacing={3}>
            {conditions.map((condition, index) => (
              <div key={index} className={classes.conditionGroup}>
                {/* Condição Principal */}
                <Stack spacing={2}>
                  <div className={classes.conditionHeader}>
                    <Typography variant="subtitle2">
                      Condição {index + 1}
                    </Typography>
                    {conditions.length > 1 && (
                      <IconButton 
                        onClick={() => removeCondition(index)} 
                        size="small"
                        className={classes.deleteButton}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </div>

                  <div className={classes.conditionRow}>
                    {renderConditionInputs(condition, (field, value) => updateCondition(index, field, value))}
                  </div>

                  {/* Subcondições AND */}
                  {condition.andConditions?.map((subCondition, subIndex) => (
                    <div key={`and_${subIndex}`} className={classes.subCondition}>
                      <Stack spacing={1}>
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px',
                          backgroundColor: theme.palette.type === 'dark' ? 'rgba(0, 128, 255, 0.1)' : 'rgba(0, 128, 255, 0.05)',
                          padding: '6px 10px',
                          borderRadius: '6px',
                        }}>
                          <Select
                            value="and"
                            onChange={(e) => changeSubConditionType(index, subIndex, 'and', e.target.value)}
                            style={{ 
                              width: '100px',
                              borderRadius: '6px',
                              backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#fff',
                              fontSize: '0.875rem'
                            }}
                          >
                            <MenuItem value="and">AND</MenuItem>
                            <MenuItem value="or">OR</MenuItem>
                          </Select>
                          <IconButton
                            size="small"
                            onClick={() => removeSubCondition(index, subIndex, 'and')}
                            style={{
                              color: theme.palette.type === 'dark' ? '#ff5252' : '#d32f2f',
                              backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)',
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </div>
                        {renderConditionInputs(
                          subCondition,
                          (field, value) => updateSubCondition(index, subIndex, 'and', field, value)
                        )}
                      </Stack>
                    </div>
                  ))}

                  {/* Subcondições OR */}
                  {condition.orConditions?.map((subCondition, subIndex) => (
                    <div key={`or_${subIndex}`} className={classes.subCondition}>
                      <Stack spacing={1}>
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px',
                          backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 128, 0, 0.1)' : 'rgba(255, 128, 0, 0.05)',
                          padding: '6px 10px',
                          borderRadius: '6px',
                        }}>
                          <Select
                            value="or"
                            onChange={(e) => changeSubConditionType(index, subIndex, 'or', e.target.value)}
                            style={{ 
                              width: '100px',
                              borderRadius: '6px',
                              backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#fff',
                              fontSize: '0.875rem'
                            }}
                          >
                            <MenuItem value="and">AND</MenuItem>
                            <MenuItem value="or">OR</MenuItem>
                          </Select>
                          <IconButton
                            size="small"
                            onClick={() => removeSubCondition(index, subIndex, 'or')}
                            style={{
                              color: theme.palette.type === 'dark' ? '#ff5252' : '#d32f2f',
                              backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)',
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </div>
                        {renderConditionInputs(
                          subCondition,
                          (field, value) => updateSubCondition(index, subIndex, 'or', field, value)
                        )}
                      </Stack>
                    </div>
                  ))}

                  {/* Botão centralizado para adicionar subcondição */}
                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
                    <Button
                      size="small"
                      startIcon={<AddIcon />}
                      onClick={() => addSubCondition(index)}
                      variant="outlined"
                      className={classes.addButton}
                      style={{ fontSize: '0.875rem' }}
                    >
                      Adicionar Subcondição
                    </Button>
                  </div>
                </Stack>
              </div>
            ))}

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={addCondition}
              fullWidth
              className={classes.addButton}
              style={{ 
                fontSize: '1rem',
                fontWeight: 600,
                textTransform: 'none'
              }}
            >
              Adicionar Nova Condição
            </Button>
          </Stack>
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
            onClick={handleClose}
            variant="outlined"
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
            onClick={handleSave}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: theme.palette.type === 'dark' ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)',
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
            }}
          >
            {open === 'create' ? 'Salvar' : 'Editar'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};