import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';

// assets
import { IconUser, IconPhone, IconMessage, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';

// services
import api from 'services/api';
import { resolveContactAvatar } from 'utils/avatar';

// ==============================|| VCARD PREVIEW ||============================== //

export default function VcardPreview({ message }) {
  const [contacts, setContacts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const parseVcard = useCallback((vcard) => {
    try {
      const lines = vcard.split('\n').filter((line) => line.trim() !== '');

      const fnLine = lines.find((line) => line.startsWith('FN:'));
      let name = fnLine ? fnLine.substring(3).trim() : '';

      if (!name) {
        const nLine = lines.find((line) => line.startsWith('N:'));
        if (nLine) {
          const parts = nLine.substring(2).split(';');
          if (parts.length >= 2) {
            name = `${parts[1].trim()} ${parts[0].trim()}`.trim();
          }
        }
      }

      let number = '';
      const telLines = lines.filter(
        (line) => line.startsWith('TEL') || line.indexOf('TEL') !== -1 || line.includes('waid=')
      );

      for (const telLine of telLines) {
        const waidMatch = telLine.match(/waid=([0-9]+)/);
        if (waidMatch && waidMatch[1]) {
          number = waidMatch[1];
          break;
        }

        const colonIndex = telLine.indexOf(':');
        if (colonIndex !== -1) {
          number = telLine.substring(colonIndex + 1).replace(/\D+/g, '');
          if (number) break;
        }

        const digitMatch = telLine.match(/([0-9]{8,})/);
        if (digitMatch && digitMatch[1]) {
          number = digitMatch[1];
          break;
        }
      }

      return {
        name: name || 'Sem nome',
        number: number || 'Sem número'
      };
    } catch (err) {
      console.error('Erro ao analisar vCard:', err);
      return { name: 'Erro no contato', number: '' };
    }
  }, []);

  useEffect(() => {
    const parseContacts = async () => {
      setLoading(true);
      try {
        const parsedContacts = [];
        const body = message.body || '';

        if (body.includes('BEGIN:VCARD')) {
          const rawCards = body.split('BEGIN:VCARD').filter((card) => card.trim());
          const vCards = rawCards.map((card) => 'BEGIN:VCARD' + card);

          for (const vCard of vCards) {
            const { name, number } = parseVcard(vCard);
            if (!number || number === 'Sem número') continue;

            const cleanNumber = number.replace(/\D/g, '');
            try {
              const { data } = await api.get(`/contacts/profile/${cleanNumber}`);
              parsedContacts.push({
                id: data.contactId || 0,
                name: name,
                number: cleanNumber,
                profilePicUrl: resolveContactAvatar({
                  urlPicture: data.urlPicture,
                  profilePicUrl: data.profilePicUrl
                })
              });
            } catch (err) {
              parsedContacts.push({
                id: 0,
                name: name || 'Sem nome',
                number: cleanNumber,
                profilePicUrl: ''
              });
            }
          }
        }

        setContacts(parsedContacts);
      } catch (error) {
        console.error('Erro ao processar contatos:', error);
      } finally {
        setLoading(false);
      }
    };

    parseContacts();
  }, [message, parseVcard]);

  const handlePrevContact = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : contacts.length - 1));
  };

  const handleNextContact = () => {
    setCurrentIndex((prev) => (prev < contacts.length - 1 ? prev + 1 : 0));
  };

  const handleStartChat = async (contact) => {
    try {
      // Criar ou buscar ticket para este contato
      const { data } = await api.post('/tickets', {
        contactId: contact.id,
        userId: null,
        status: 'open'
      });
      // Recarregar a página ou navegar para o ticket
      window.location.reload();
    } catch (err) {
      console.error('Erro ao iniciar conversa:', err);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          width: 300,
          p: 2,
          bgcolor: 'background.paper',
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider'
        }}
      >
        <Typography variant="body2" color="textSecondary" textAlign="center">
          Carregando contato...
        </Typography>
      </Box>
    );
  }

  if (contacts.length === 0) {
    return (
      <Box
        sx={{
          width: 300,
          p: 2,
          bgcolor: 'background.paper',
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider'
        }}
      >
        <Typography variant="body2" color="textSecondary" textAlign="center">
          Nenhum contato encontrado
        </Typography>
      </Box>
    );
  }

  const currentContact = contacts[currentIndex];

  return (
    <Box
      sx={{
        width: 300,
        bgcolor: 'background.paper',
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          alignItems: 'center'
        }}
      >
        <Avatar
          src={currentContact.profilePicUrl}
          sx={{
            width: 48,
            height: 48,
            bgcolor: 'primary.main'
          }}
        >
          {currentContact.name?.charAt(0)?.toUpperCase() || <IconUser size={24} />}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body1" fontWeight={600} noWrap>
            {currentContact.name}
          </Typography>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <IconPhone size={14} />
            <Typography variant="caption" color="textSecondary">
              {currentContact.number}
            </Typography>
          </Stack>
        </Box>
      </Stack>

      {/* Action Button */}
      <Box sx={{ p: 2 }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<IconMessage size={18} />}
          onClick={() => handleStartChat(currentContact)}
          disabled={!currentContact.id}
        >
          Conversar
        </Button>
      </Box>

      {/* Navigation */}
      {contacts.length > 1 && (
        <>
          <Divider />
          <Stack
            direction="row"
            sx={{
              justifyContent: 'space-between',
              alignItems: 'center',
              px: 2,
              py: 0.5,
              bgcolor: 'action.hover'
            }}
          >
            <IconButton size="small" onClick={handlePrevContact}>
              <IconChevronLeft size={18} />
            </IconButton>
            <Typography variant="caption" color="textSecondary">
              {currentIndex + 1} de {contacts.length}
            </Typography>
            <IconButton size="small" onClick={handleNextContact}>
              <IconChevronRight size={18} />
            </IconButton>
          </Stack>
        </>
      )}
    </Box>
  );
}

VcardPreview.propTypes = {
  message: PropTypes.object.isRequired
};
