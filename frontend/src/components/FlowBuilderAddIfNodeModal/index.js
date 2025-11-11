import Button from "@material-ui/core/Button";
import { green } from "@material-ui/core/colors";
import Dialog from "@material-ui/core/Dialog";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";
import DialogTitle from "@material-ui/core/DialogTitle";
import MenuItem from '@material-ui/core/MenuItem';
import Select from '@material-ui/core/Select';
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { Box } from "@material-ui/core";
import {
  FiX,
  FiPlus,
  FiTrash2,
  FiCheck,
  FiCode,
  FiGitBranch
} from 'react-icons/fi';
import { Stack, Typography } from "@mui/material";
import IconButton from '@mui/material/IconButton';
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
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
    padding: theme.spacing(3),
    '& .MuiTypography-h6': {
      fontWeight: 600,
      fontSize: '1.25rem'
    }
  },
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
    minHeight: '400px'
  },
  conditionGroup: {
    borderRadius: '16px',
    padding: '20px',
    marginBottom: theme.spacing(3),
    position: 'relative',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    '&:hover': {
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
    }
  },
  conditionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing(2),
    '& .MuiTypography-root': {
      fontWeight: 600,
      fontSize: '14px',
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      letterSpacing: '-0.01em',
    }
  },
  conditionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(1.5),
    borderRadius: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(255, 255, 255, 0.8)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
  },
  subCondition: {
    marginLeft: theme.spacing(4),
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(255, 255, 255, 0.6)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
  },
  addButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    }
  },
  deleteButton: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    transition: 'all 0.2s ease',
    padding: '6px',
    minWidth: 'auto',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      transform: 'scale(1.05)',
    },
    '& svg': {
      width: '16px',
      height: '16px',
    },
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

  // Obter cor da categoria do node (if está na categoria Lógica - laranja)
  const nodeCategoryColor = getNodeColorByCategory('if');
  const darkMode = theme.palette.type === 'dark';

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
        className={classes.modernSelect}
        style={{ 
          width: "200px",
          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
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
              <FiCode style={{ fontSize: '24px', color: nodeCategoryColor }} />
              {open === 'create' ? 'Adicionar Condições' : 'Editar Condições'}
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
        <DialogContent className={classes.dialogContent}>
          <Stack spacing={3}>
            {conditions.map((condition, index) => (
              <div key={index} className={classes.conditionGroup}>
                {/* Condição Principal */}
                <Stack spacing={2}>
                  <div className={classes.conditionHeader}>
                    <Typography variant="subtitle2">
                      <FiGitBranch style={{ fontSize: '16px', color: nodeCategoryColor }} />
                      Condição {index + 1}
                    </Typography>
                    {conditions.length > 1 && (
                      <IconButton 
                        onClick={() => removeCondition(index)} 
                        size="small"
                        className={classes.deleteButton}
                      >
                        <FiTrash2 />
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
                          backgroundColor: darkMode 
                            ? `${nodeCategoryColor}15` 
                            : `${nodeCategoryColor}08`,
                          padding: '8px 12px',
                          borderRadius: '10px',
                          border: `1px solid ${nodeCategoryColor}30`,
                        }}>
                          <Select
                            value="and"
                            onChange={(e) => changeSubConditionType(index, subIndex, 'and', e.target.value)}
                            className={classes.modernSelect}
                            style={{ 
                              width: '100px',
                              color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                              fontSize: '0.875rem'
                            }}
                          >
                            <MenuItem value="and" style={{ fontSize: '14px' }}>AND</MenuItem>
                            <MenuItem value="or" style={{ fontSize: '14px' }}>OR</MenuItem>
                          </Select>
                          <IconButton
                            size="small"
                            onClick={() => removeSubCondition(index, subIndex, 'and')}
                            className={classes.deleteButton}
                          >
                            <FiTrash2 />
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
                          backgroundColor: darkMode 
                            ? `${nodeCategoryColor}15` 
                            : `${nodeCategoryColor}08`,
                          padding: '8px 12px',
                          borderRadius: '10px',
                          border: `1px solid ${nodeCategoryColor}30`,
                        }}>
                          <Select
                            value="or"
                            onChange={(e) => changeSubConditionType(index, subIndex, 'or', e.target.value)}
                            className={classes.modernSelect}
                            style={{ 
                              width: '100px',
                              color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                              fontSize: '0.875rem'
                            }}
                          >
                            <MenuItem value="and" style={{ fontSize: '14px' }}>AND</MenuItem>
                            <MenuItem value="or" style={{ fontSize: '14px' }}>OR</MenuItem>
                          </Select>
                          <IconButton
                            size="small"
                            onClick={() => removeSubCondition(index, subIndex, 'or')}
                            className={classes.deleteButton}
                          >
                            <FiTrash2 />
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
                      startIcon={<FiPlus style={{ fontSize: '16px' }} />}
                      onClick={() => addSubCondition(index)}
                      variant="outlined"
                      className={classes.addButton}
                      style={{ 
                        fontSize: '13px',
                        backgroundColor: darkMode 
                          ? 'rgba(255, 255, 255, 0.06)' 
                          : 'rgba(241, 245, 249, 0.8)',
                        color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                        border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = darkMode 
                          ? 'rgba(255, 255, 255, 0.1)' 
                          : 'rgba(241, 245, 249, 1)';
                        e.currentTarget.style.borderColor = nodeCategoryColor;
                        e.currentTarget.style.color = nodeCategoryColor;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = darkMode 
                          ? 'rgba(255, 255, 255, 0.06)' 
                          : 'rgba(241, 245, 249, 0.8)';
                        e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
                        e.currentTarget.style.color = darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b';
                      }}
                    >
                      Adicionar Subcondição
                    </Button>
                  </div>
                </Stack>
              </div>
            ))}

            <Button
              variant="outlined"
              startIcon={<FiPlus style={{ fontSize: '18px' }} />}
              onClick={addCondition}
              fullWidth
              className={classes.addButton}
              style={{ 
                fontSize: '14px',
                fontWeight: 600,
                textTransform: 'none',
                backgroundColor: darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)',
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode 
                  ? 'rgba(255, 255, 255, 0.1)' 
                  : 'rgba(241, 245, 249, 1)';
                e.currentTarget.style.borderColor = nodeCategoryColor;
                e.currentTarget.style.color = nodeCategoryColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)';
                e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.color = darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b';
              }}
            >
              Adicionar Nova Condição
            </Button>
          </Stack>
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
            variant="contained"
            onClick={handleSave}
            className={classes.modernButton}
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
            {open === 'create' ? 'Salvar' : 'Editar'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};