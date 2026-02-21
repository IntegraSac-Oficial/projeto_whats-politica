import PropTypes from 'prop-types';
import { useState, useEffect, useMemo } from 'react';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Modal from '@mui/material/Modal';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { getContrastText } from 'utils/colorUtils';
import api from 'services/api';

// assets
import { IconX, IconSearch, IconTag } from '@tabler/icons-react';

// ==============================|| ASSIGN TAGS MODAL ||============================== //

export default function AssignTagsModal({ open, onClose, contactIds, onComplete }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState([]);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (open) {
      fetchTags();
      setSelectedTagIds([]);
      setSearch('');
    }
  }, [open]);

  const fetchTags = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tags/list', { params: { kanban: 0 } });
      setTags(data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleToggleTag = (tagId) => {
    setSelectedTagIds(prev => prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]);
  };

  const handleAssign = async () => {
    if (selectedTagIds.length === 0) return;
    setSaving(true);
    try {
      await api.post('/contacts/assign-tags-bulk', { contactIds, tagIds: selectedTagIds, skipExisting: true });
      onComplete?.();
      onClose();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const filteredTags = useMemo(() =>
    tags.filter(tag => tag.name?.toLowerCase().includes(search.toLowerCase())),
    [tags, search]
  );

  return (
    <Modal open={!!open} onClose={onClose} aria-labelledby="assign-tags-modal">
      <MainCard
        sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: { xs: '90%', sm: 460 }, maxHeight: '85vh', overflow: 'auto' }}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconTag stroke={1.5} size={22} />
            <Typography variant="h4">Atribuir Tags</Typography>
          </Box>
        }
        content={false}
        secondary={<IconButton onClick={onClose} size="large"><IconX stroke={1.5} size={20} /></IconButton>}
      >
        <CardContent>
          <Stack spacing={2}>
            {/* Counter */}
            <Box sx={{ textAlign: 'center', p: 1, bgcolor: 'primary.light', borderRadius: 2 }}>
              <Typography variant="body2"><strong>{contactIds?.length || 0}</strong> contato(s) selecionado(s)</Typography>
            </Box>

            {/* Search */}
            <OutlinedInput
              fullWidth size="small" placeholder="Buscar tags..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              startAdornment={<InputAdornment position="start"><IconSearch stroke={1.5} size={16} /></InputAdornment>}
            />

            {/* Tags list */}
            {loading ? (
              <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress size={28} /></Box>
            ) : filteredTags.length === 0 ? (
              <Typography variant="body2" color="textSecondary" align="center" sx={{ py: 4 }}>
                {search ? 'Nenhuma tag encontrada' : 'Nenhuma tag disponível'}
              </Typography>
            ) : (
              <Box sx={{ maxHeight: 280, overflow: 'auto' }}>
                <List dense disablePadding>
                  {filteredTags.map(tag => (
                    <ListItemButton key={tag.id} onClick={() => handleToggleTag(tag.id)} selected={selectedTagIds.includes(tag.id)}>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Checkbox edge="start" checked={selectedTagIds.includes(tag.id)} tabIndex={-1} size="small" />
                      </ListItemIcon>
                      <ListItemText primary={tag.name} />
                      {tag.color && (
                        <Chip size="small" label="" sx={{ bgcolor: tag.color, width: 20, height: 20, ml: 1 }} />
                      )}
                    </ListItemButton>
                  ))}
                </List>
              </Box>
            )}

            {/* Selected tags preview */}
            {selectedTagIds.length > 0 && (
              <Box>
                <Typography variant="caption" color="textSecondary">Tags selecionadas ({selectedTagIds.length}):</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                  {selectedTagIds.map(tagId => {
                    const tag = tags.find(t => t.id === tagId);
                    return tag ? (
                      <Chip key={tagId} label={tag.name} size="small" onDelete={() => handleToggleTag(tagId)}
                        sx={{ bgcolor: tag.color || 'primary.light', color: tag.color ? getContrastText(tag.color) : 'primary.dark' }}
                      />
                    ) : null;
                  })}
                </Box>
              </Box>
            )}

            {/* Actions */}
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
              <Button onClick={onClose} disabled={saving}>Cancelar</Button>
              <Button variant="contained" onClick={handleAssign} disabled={saving || selectedTagIds.length === 0}>
                {saving ? <CircularProgress size={20} /> : 'Atribuir Tags'}
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </MainCard>
    </Modal>
  );
}

AssignTagsModal.propTypes = {
  open: PropTypes.bool, onClose: PropTypes.func, contactIds: PropTypes.array, onComplete: PropTypes.func
};
