import Button from '@material-ui/core/Button';
import { IconButton, Menu, MenuItem } from '@material-ui/core';
import React, { useMemo, useState } from 'react';
import { IoCodeOutline } from 'react-icons/io5';
import { MdDelete, MdEdit } from 'react-icons/md';
import { toast } from 'react-toastify';
import { SYSTEM_VARIABLES_LIST } from '../../constants/systemVariables';
import FlowBuilderVariableModal from '../FlowBuilderVariableModal';

export default function FlowBuilderVariablesButton({
  variables,
  setVariables,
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

        setVariables(updatedVariables);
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

        setVariables({
          ...variables,
          [newVariable.name]: newVariable.value,
        });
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
    setVariables(updatedVariables);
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
      >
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
        >
          + Adicionar Nova Variável
        </MenuItem>
      </Menu>
    </React.Fragment>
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
        <span>{variableName}</span>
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