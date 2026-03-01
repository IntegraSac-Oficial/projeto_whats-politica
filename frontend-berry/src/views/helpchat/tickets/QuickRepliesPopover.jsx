import { useState, useEffect, useMemo, memo, useCallback } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';

// assets
import SearchIcon from '@mui/icons-material/Search';
import AttachFileIcon from '@mui/icons-material/AttachFile';

// services
import api from 'services/api';

// ==============================|| QUICK REPLIES POPOVER ||============================== //

function QuickRepliesPopover({ open, onSelect, searchTerm }) {
  const [quickMessages, setQuickMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('');

  // Fetch quick messages
  useEffect(() => {
    const fetchQuickMessages = async () => {
      if (!open) return;
      
      setLoading(true);
      try {
        const { data } = await api.get('/quick-messages', {
          params: { searchParam: '', pageNumber: 1 }
        });
        const list = data?.quickMessages || data?.records || data;
        setQuickMessages(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Error fetching quick messages:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchQuickMessages();
  }, [open]);

  const handleFilterChange = useCallback((e) => setFilter(e.target.value), []);

  // Memoized filtered messages
  const filteredMessages = useMemo(() => {
    const search = (filter || searchTerm || '').toLowerCase();
    if (!search) return quickMessages;
    return quickMessages.filter(msg =>
      msg.shortcode?.toLowerCase().includes(search) ||
      msg.message?.toLowerCase().includes(search)
    );
  }, [quickMessages, filter, searchTerm]);

  if (!open) return null;

  return (
    <Paper
      elevation={8}
      sx={{
        position: 'absolute',
        bottom: '100%',
        left: 0,
        right: 0,
        mb: 1,
        maxHeight: 300,
        overflow: 'hidden',
        borderRadius: 2,
        zIndex: 1200
      }}
    >
      <Stack sx={{ height: '100%' }}>
        {/* Header */}
        <Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider', bgcolor: 'grey.50' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle2" fontWeight={600}>
              Respostas Rápidas
            </Typography>
            <Chip label={filteredMessages.length} size="small" />
          </Stack>
        </Box>

        {/* Search */}
        <Box sx={{ p: 1, borderBottom: 1, borderColor: 'divider' }}>
          <TextField
            size="small"
            fullWidth
            placeholder="Buscar..."
            value={filter}
            onChange={handleFilterChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              )
            }}
          />
        </Box>

        {/* List */}
        <Box sx={{ overflow: 'auto', maxHeight: 200 }}>
          {loading ? (
            <Stack sx={{ p: 3, alignItems: 'center' }}>
              <CircularProgress size={24} />
            </Stack>
          ) : filteredMessages.length === 0 ? (
            <Typography variant="body2" color="textSecondary" sx={{ p: 2, textAlign: 'center' }}>
              Nenhuma resposta rápida encontrada
            </Typography>
          ) : (
            <List dense disablePadding>
              {filteredMessages.map((msg) => (
                <ListItemButton
                  key={msg.id}
                  onClick={() => onSelect(msg)}
                  sx={{ py: 1 }}
                >
                  <ListItemText
                    primary={
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip
                          label={`/${msg.shortcode}`}
                          size="small"
                          color="primary"
                          sx={{ height: 20, fontSize: 11 }}
                        />
                        {msg.mediaPath && (
                          <AttachFileIcon fontSize="small" color="action" />
                        )}
                      </Stack>
                    }
                    secondary={
                      <Typography
                        variant="body2"
                        color="textSecondary"
                        sx={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: 280
                        }}
                      >
                        {msg.message}
                      </Typography>
                    }
                  />
                </ListItemButton>
              ))}
            </List>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

QuickRepliesPopover.propTypes = {
  open: PropTypes.bool,
  onSelect: PropTypes.func,
  searchTerm: PropTypes.string
};

export default memo(QuickRepliesPopover);
