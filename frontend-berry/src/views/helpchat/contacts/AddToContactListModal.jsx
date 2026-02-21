import PropTypes from 'prop-types';
import { useState, useEffect } from 'react';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Modal from '@mui/material/Modal';
import OutlinedInput from '@mui/material/OutlinedInput';
import Radio from '@mui/material/Radio';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';

// assets
import { IconX, IconPlus, IconListDetails } from '@tabler/icons-react';

// ==============================|| ADD TO CONTACT LIST MODAL ||============================== //

export default function AddToContactListModal({ open, onClose, contactIds, onComplete }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lists, setLists] = useState([]);
  const [selectedListId, setSelectedListId] = useState(null);
  const [showNewList, setShowNewList] = useState(false);
  const [newListName, setNewListName] = useState('');

  useEffect(() => {
    if (open) {
      fetchLists();
      setSelectedListId(null);
      setShowNewList(false);
      setNewListName('');
    }
  }, [open]);

  const fetchLists = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contact-lists/list');
      setLists(data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleCreateAndAdd = async () => {
    if (!newListName.trim()) return;
    setSaving(true);
    try {
      const { data: newList } = await api.post('/contact-lists', { name: newListName });
      await api.post(`/contact-lists/${newList.id}/import-contacts`, { contactIds, skipDuplicates: true });
      onComplete?.();
      onClose();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleAddToExisting = async () => {
    if (!selectedListId) return;
    setSaving(true);
    try {
      await api.post(`/contact-lists/${selectedListId}/import-contacts`, { contactIds, skipDuplicates: true });
      onComplete?.();
      onClose();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  return (
    <Modal open={!!open} onClose={onClose} aria-labelledby="add-to-list-modal">
      <MainCard
        sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: { xs: '90%', sm: 460 }, maxHeight: '85vh', overflow: 'auto' }}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconListDetails stroke={1.5} size={22} />
            <Typography variant="h4">Adicionar à Lista</Typography>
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

            {loading ? (
              <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress size={28} /></Box>
            ) : showNewList ? (
              /* New list form */
              <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Nome da nova lista:</Typography>
                <OutlinedInput
                  fullWidth size="small" placeholder="Digite o nome da lista"
                  value={newListName} onChange={(e) => setNewListName(e.target.value)} autoFocus
                />
              </Box>
            ) : (
              /* Existing lists */
              <>
                <Typography variant="subtitle2">Selecione uma lista existente:</Typography>
                <Box sx={{ maxHeight: 280, overflow: 'auto' }}>
                  <List dense disablePadding>
                    {lists.map(list => (
                      <ListItemButton key={list.id} onClick={() => setSelectedListId(list.id)} selected={selectedListId === list.id}>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <Radio checked={selectedListId === list.id} size="small" />
                        </ListItemIcon>
                        <ListItemText primary={list.name} secondary={`${list.contactsCount || 0} contatos`} />
                      </ListItemButton>
                    ))}
                    {lists.length === 0 && (
                      <Typography variant="body2" color="textSecondary" align="center" sx={{ py: 2 }}>
                        Nenhuma lista encontrada
                      </Typography>
                    )}
                  </List>
                </Box>
                <Divider />
                <Box sx={{ textAlign: 'center' }}>
                  <Button variant="outlined" startIcon={<IconPlus size={18} />} onClick={() => setShowNewList(true)}>
                    Criar Nova Lista
                  </Button>
                </Box>
              </>
            )}

            {/* Actions */}
            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
              {showNewList && <Button onClick={() => setShowNewList(false)} disabled={saving}>Voltar</Button>}
              <Button onClick={onClose} disabled={saving}>Cancelar</Button>
              {showNewList ? (
                <Button variant="contained" onClick={handleCreateAndAdd} disabled={saving || !newListName.trim()}>
                  {saving ? <CircularProgress size={20} /> : 'Criar e Adicionar'}
                </Button>
              ) : (
                <Button variant="contained" onClick={handleAddToExisting} disabled={saving || !selectedListId}>
                  {saving ? <CircularProgress size={20} /> : 'Adicionar'}
                </Button>
              )}
            </Box>
          </Stack>
        </CardContent>
      </MainCard>
    </Modal>
  );
}

AddToContactListModal.propTypes = {
  open: PropTypes.bool, onClose: PropTypes.func, contactIds: PropTypes.array, onComplete: PropTypes.func
};
