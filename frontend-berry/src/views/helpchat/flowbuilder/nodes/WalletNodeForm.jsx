import { useState, useEffect } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import InputLabel from '@mui/material/InputLabel';
import FormHelperText from '@mui/material/FormHelperText';

// icons
import { IconWallet, IconUser, IconArrowRight } from '@tabler/icons-react';

// api
import api from 'services/api';

// ==============================|| WALLET NODE FORM ||============================== //

const WalletNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/users', {
          params: { forCarteira: true }
        });
        setUsers(data.users || data || []);
      } catch (error) {
        console.error('Erro ao carregar usuários:', error);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  // Get selected users from formData
  const selectedUserIds = formData.userIds || [];
  const selectedUsers = users.filter(u => selectedUserIds.includes(u.id));

  // Handle user selection change
  const handleUsersChange = (event, newValue) => {
    const newUserIds = newValue.map(u => u.id);
    const newUserNames = newValue.map(u => u.name);
    setFormData({ ...formData, userIds: newUserIds, userNames: newUserNames });
  };

  // Get color for user
  const getUserColor = (index) => {
    const colors = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
    return colors[index % colors.length];
  };

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      {/* Info Box */}
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconWallet size={18} style={{ color: '#10B981', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#10B981', mb: 0.5 }}>
              Carteira de Clientes
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Direciona o fluxo baseado no usuário responsável pelo contato. Cada usuário tem uma saída própria.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* User Selector - Berry Pattern: Combo with Multiple Options */}
      <Box>
        <InputLabel sx={{ mb: 1 }}>Usuários Responsáveis</InputLabel>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Autocomplete
            multiple
            id="wallet-users-select"
            options={users}
            value={selectedUsers}
            onChange={handleUsersChange}
            getOptionLabel={(option) => option.name || ''}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <TextField 
                {...params} 
                placeholder={selectedUsers.length === 0 ? "Selecione os usuários..." : ""}
              />
            )}
            noOptionsText="Nenhum usuário encontrado"
          />
        )}
        <FormHelperText>
          Selecione os usuários que terão saídas dedicadas no fluxo
        </FormHelperText>
      </Box>

      {/* Selected Users Summary */}
      {selectedUsers.length > 0 && (
        <Box>
          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
            Saídas Configuradas ({selectedUsers.length + 1})
          </Typography>
          
          <Stack spacing={1}>
            {selectedUsers.map((user, index) => (
              <Box
                key={user.id}
                sx={{
                  p: 1.5,
                  borderRadius: 1,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                  border: `1px solid ${theme.palette.divider}`,
                  borderLeft: `3px solid ${getUserColor(index)}`
                }}
              >
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Chip
                    label={index + 1}
                    size="small"
                    sx={{
                      minWidth: 24,
                      height: 24,
                      bgcolor: getUserColor(index),
                      color: '#fff',
                      fontWeight: 600
                    }}
                  />
                  <Typography variant="body2">{user.name}</Typography>
                  <IconArrowRight size={14} style={{ color: theme.palette.text.secondary }} />
                  <Typography variant="caption" color="text.secondary">
                    Contato pertence a este usuário
                  </Typography>
                </Stack>
              </Box>
            ))}

            {/* Fallback Output */}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(156, 163, 175, 0.1)' : 'rgba(156, 163, 175, 0.05)',
                border: `1px dashed ${theme.palette.divider}`,
                borderLeft: `3px solid #9CA3AF`
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <Chip
                  icon={<IconUser size={12} />}
                  label="F"
                  size="small"
                  sx={{
                    minWidth: 24,
                    height: 24,
                    bgcolor: '#9CA3AF',
                    color: '#fff',
                    fontWeight: 600,
                    '& .MuiChip-icon': { color: '#fff' }
                  }}
                />
                <Typography variant="body2">Outros</Typography>
                <IconArrowRight size={14} style={{ color: theme.palette.text.secondary }} />
                <Typography variant="caption" color="text.secondary">
                  Contatos sem carteira ou com outro responsável
                </Typography>
              </Stack>
            </Box>
          </Stack>
        </Box>
      )}
    </Stack>
  );
};

export default WalletNodeForm;
