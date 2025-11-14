import React, { useState, useEffect } from 'react';
import { TextField } from '@material-ui/core';
import Autocomplete from '@material-ui/lab/Autocomplete';
import { makeStyles } from '@material-ui/core/styles';
import { toast } from 'react-toastify';
import api from '../../services/api';
import toastError from '../../errors/toastError';

const useStyles = makeStyles((theme) => ({
  container: {
    width: '100%',
    '& .MuiAutocomplete-root': {
      width: '100%',
    },
    '& .MuiAutocomplete-paper': {
      maxHeight: '250px',
      overflowY: 'auto',
    },
    '& .MuiAutocomplete-listbox': {
      maxHeight: '250px',
    },
  },
}));

const UserSelector = ({ contactId, initialWallets, onChange }) => {
  const classes = useStyles();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);

  // Buscar usuários disponíveis
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/users', {
          params: {
            forCarteira: true
          }
        });
        setUsers(data.users || []);
        setLoading(false);
      } catch (err) {
        setLoading(false);
        toastError(err);
      }
    };

    fetchUsers();
  }, []);

  // Definir usuário inicial baseado nas wallets do contato
  useEffect(() => {
    if (initialWallets && initialWallets.length > 0 && users.length > 0) {
      // Pega o primeiro usuário da lista de wallets (usuário responsável principal)
      const firstWallet = initialWallets[0];
      const userToSelect = users.find((u) => u.id === firstWallet.id);
      setSelectedUser(userToSelect || null);
    } else {
      setSelectedUser(null);
    }
  }, [initialWallets, users]);

  const handleUserChange = async (event, newValue) => {
    try {
      setSelectedUser(newValue);

      // Atualiza a carteira do contato no backend
      const wallets = newValue ? [newValue.id] : [];
      
      await api.put(`/contact-wallet/${contactId}`, {
        wallets: wallets
      });

      toast.success('Usuário responsável atualizado com sucesso');

      // Se tivermos uma função onChange, chamamos com o novo userId
      if (onChange) {
        onChange(newValue ? newValue.id : null);
      }
    } catch (err) {
      toastError(err);
      // Reverter seleção em caso de erro
      if (initialWallets && initialWallets.length > 0 && users.length > 0) {
        const firstWallet = initialWallets[0];
        const userToSelect = users.find((u) => u.id === firstWallet.id);
        setSelectedUser(userToSelect || null);
      } else {
        setSelectedUser(null);
      }
    }
  };

  return (
    <div className={classes.container}>
      <Autocomplete
        loading={loading}
        options={users}
        value={selectedUser}
        onChange={handleUserChange}
        getOptionLabel={(option) => option.name || `Usuário #${option.id}`}
        renderInput={(params) => (
          <TextField
            {...params}
            variant="outlined"
            placeholder="Selecione um usuário"
            label="Usuário Responsável"
            fullWidth
            size="small"
          />
        )}
        noOptionsText="Nenhum usuário encontrado"
        ListboxProps={{
          style: {
            maxHeight: '250px',
          }
        }}
      />
    </div>
  );
};

export default UserSelector;

