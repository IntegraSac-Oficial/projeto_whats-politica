import Button from '@material-ui/core/Button';
import { IconButton, Menu, MenuItem } from '@material-ui/core';
import React, { useMemo, useState } from 'react';
import { IoCodeOutline } from 'react-icons/io5';
import { MdDelete, MdEdit } from 'react-icons/md';
import { toast } from 'react-toastify';
import { SYSTEM_VARIABLES_LIST, DEFAULT_SYSTEM_VARIABLES } from '../../constants/systemVariables';
import FlowBuilderVariableModal from '../FlowBuilderVariableModal';

export default function FlowBuilderVariablesButton({
  variables = {},
  setVariables = () => {},
  className,
  sx,
  variant,
  color,
}) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [newVariable, setNewVariable] = useState({
    name: '',
    value: '',
  });

  const handleAddVariable = () => {
    if (newVariable.name) {
      // Se estiver editando, atualiza o valor da variável
      if (isEditing) {
        const updatedVariables = { ...variables };
        updatedVariables[newVariable.name] = newVariable.value;

        if (SYSTEM_VARIABLES_LIST.includes(newVariable.name)) {
          toast.error(
            'Não é possível editar variáveis com o nome de uma variável do sistema.',
          );
          return;
        }

        if (typeof setVariables === 'function') {
          setVariables(updatedVariables);
        }
        setIsEditing(false);
      } else {
        // Se não estiver editando, adiciona a variável
        if (Object.keys(variables).includes(newVariable.name)) {
          if (SYSTEM_VARIABLES_LIST.includes(newVariable.name)) {
            toast.error(
              'Não é possível criar variáveis com o nome de uma variável do sistema.',
            );
            return;
          }

          toast.error('Variável já existe.');
          return;
        }

        if (typeof setVariables === 'function') {
          setVariables({
            ...variables,
            [newVariable.name]: newVariable.value,
          });
        }
      }

      setNewVariable({
        name: '',
        value: '',
      });
      setModalOpen(false);
    }
  };

  const handleEditVariable = (name) => {
    setIsEditing(true);
    setNewVariable({
      name,
      value: variables[name],
    });
    setModalOpen(true);
    setAnchorEl(null);
  };

  const handleDeleteVariable = (name) => {
    const updatedVariables = { ...variables };
    delete updatedVariables[name];
    if (typeof setVariables === 'function') {
      setVariables(updatedVariables);
    }
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setIsEditing(false);
    setNewVariable({
      name: '',
      value: '',
    });
  };

  return (
    <React.Fragment>
      <FlowBuilderVariableModal
        modalOpen={modalOpen}
        handleCloseModal={handleCloseModal}
        isEditing={isEditing}
        newVariable={newVariable}
        setNewVariable={setNewVariable}
        handleAddVariable={handleAddVariable}
      />

      <Button
        variant={variant || 'contained'}
        color={color || 'primary'}
        className={className}
        style={{
          textTransform: 'none',
          borderRadius: '10px',
          ...sx,
        }}
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        <IoCodeOutline style={{ fontSize: '1.5rem' }} />
      </Button>

      {/* Menu Dropdown */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        PaperProps={{
          style: {
            maxHeight: 400,
            width: '300px',
          },
        }}
      >
        {/* Seção de Variáveis do Sistema */}
        <MenuItem disabled style={{ fontWeight: 'bold', color: '#1976d2' }}>
          Variáveis do Sistema
        </MenuItem>
        {Object.entries(DEFAULT_SYSTEM_VARIABLES).map(([variableName, description]) => (
          <SystemVariableMenuItem
            key={variableName}
            variableName={variableName}
            description={description}
          />
        ))}
        
        {/* Separador */}
        {Object.keys(variables).length > 0 && (
          <MenuItem disabled style={{ fontWeight: 'bold', color: '#1976d2', marginTop: '8px' }}>
            Variáveis Personalizadas
          </MenuItem>
        )}
        
        {/* Seção de Variáveis Personalizadas */}
        {Object.keys(variables).map(variableName => (
          <FlowBuilderVariableMenuItem
            key={variableName}
            variableName={variableName}
            handleEditVariable={handleEditVariable}
            handleDeleteVariable={handleDeleteVariable}
          />
        ))}
        
        <MenuItem
          onClick={() => {
            setModalOpen(true);
            setAnchorEl(null);
          }}
          style={{ marginTop: '8px', borderTop: '1px solid #e0e0e0' }}
        >
          + Adicionar Nova Variável
        </MenuItem>
      </Menu>
    </React.Fragment>
  );
}

function SystemVariableMenuItem({ variableName, description }) {
  const handleCopyVariable = (varName) => {
    const variableText = `{{${varName}}}`;
    navigator.clipboard.writeText(variableText);
    toast.success(`Variável ${variableText} copiada!`);
  };

  return (
    <MenuItem 
      onClick={() => handleCopyVariable(variableName)}
      style={{ cursor: 'pointer' }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
           <span style={{ fontWeight: '500' }}>{`{{${variableName}}}`}</span>
           <span style={{ color: '#4caf50', fontSize: '0.75rem' }}>Sistema</span>
         </div>
        <span style={{ color: 'gray', fontSize: '0.8rem', marginTop: '2px' }}>
          {description}
        </span>
      </div>
    </MenuItem>
  );
}

function FlowBuilderVariableMenuItem({
  variableName,
  handleEditVariable,
  handleDeleteVariable,
}) {
  const isSystemVariable = useMemo(
    () => SYSTEM_VARIABLES_LIST.includes(variableName),
    [variableName],
  );

  const handleCopyVariable = (varName) => {
    const variableText = `{{${varName}}}`;
    navigator.clipboard.writeText(variableText);
    toast.success(`Variável ${variableText} copiada!`);
  };

  return (
    <MenuItem style={{ cursor: 'auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          minWidth: '200px',
          width: '100%',
        }}
      >
        <span 
           onClick={() => handleCopyVariable(variableName)}
           style={{ cursor: 'pointer', flex: 1 }}
         >
           {`{{${variableName}}}`}
         </span>
        {!isSystemVariable && (
          <div>
            <IconButton
              style={{
                cursor: 'pointer',
              }}
              size="small"
              onClick={e => {
                e.stopPropagation();
                handleEditVariable(variableName);
              }}
            >
              <MdEdit />
            </IconButton>
            <IconButton
              style={{
                cursor: 'pointer',
              }}
              size="small"
              onClick={e => {
                e.stopPropagation();
                handleDeleteVariable(variableName);
              }}
            >
              <MdDelete />
            </IconButton>
          </div>
        )}
      </div>
      {isSystemVariable && (
        <span style={{ color: 'gray', fontSize: '0.8rem' }}>
          Variável do sistema
        </span>
      )}
    </MenuItem>
  );
}