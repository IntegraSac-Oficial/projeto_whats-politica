import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import api from 'services/api';
import MetricCard from './MetricCard';

// assets
import { IconCake } from '@tabler/icons-react';

// ==============================|| BIRTHDAY CARD ||============================== //

export default function BirthdayCard() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchBirthdays = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/contacts/birthdays/today');
        if (!cancelled) {
          setCount(data.count ?? 0);
          setContacts(Array.isArray(data.contacts) ? data.contacts : []);
        }
      } catch (err) {
        console.error('Erro ao buscar aniversariantes do dia:', err);
        if (!cancelled) {
          setCount(0);
          setContacts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchBirthdays();
    return () => { cancelled = true; };
  }, []);

  return (
    <MetricCard
      title="Aniversariantes do dia"
      value={count}
      icon={IconCake}
      loading={loading}
      gradient="#e91e63"
      action={{
        label: 'Ver Todos',
        onClick: () => navigate('/helpchat/contacts', { state: { filterBirthday: true } })
      }}
    >
      {contacts.length > 0 && (
        <Stack spacing={0.5}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Aniversariantes
          </Typography>
          <Stack direction="row" spacing={-0.5}>
            {contacts.slice(0, 6).map((contact) => (
              <Tooltip key={contact.id} title={contact.name || 'Sem nome'} arrow>
                <Avatar
                  src={contact.profilePicUrl || ''}
                  alt={contact.name}
                  sx={{
                    width: 32,
                    height: 32,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: '#fff',
                    border: '2px solid rgba(255,255,255,0.3)',
                    cursor: 'pointer',
                    transition: 'transform 0.2s',
                    '&:hover': { transform: 'scale(1.15)', zIndex: 1 }
                  }}
                >
                  {(contact.name || '?').charAt(0).toUpperCase()}
                </Avatar>
              </Tooltip>
            ))}
            {contacts.length > 6 && (
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  bgcolor: 'rgba(255,255,255,0.25)',
                  color: '#fff',
                  border: '2px solid rgba(255,255,255,0.3)'
                }}
              >
                +{contacts.length - 6}
              </Avatar>
            )}
          </Stack>
        </Stack>
      )}
    </MetricCard>
  );
}
