import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import api from 'services/api';
import MetricCard from './MetricCard';

// assets
import { IconUsers } from '@tabler/icons-react';

const AVATAR_COLORS = ['#4254cb', '#e91e63', '#ff9800', '#4caf50', '#9c27b0'];

// ==============================|| PEOPLE CARD ||============================== //

export default function PeopleCard({ counters, loading }) {
  const theme = useTheme();
  const navigate = useNavigate();
  const [recentContacts, setRecentContacts] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const fetchRecentContacts = async () => {
      try {
        const { data } = await api.get('/contacts', {
          params: { sortBy: 'createdAt', sortOrder: 'DESC', limit: 5 }
        });
        if (!cancelled) {
          const contacts = data.contacts || data || [];
          setRecentContacts(Array.isArray(contacts) ? contacts.slice(0, 5) : []);
        }
      } catch (err) {
        console.error('Erro ao buscar contatos recentes:', err);
        if (!cancelled) {
          setRecentContacts([]);
        }
      }
    };

    fetchRecentContacts();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MetricCard
      title="Total pessoas"
      value={counters?.contacts || 0}
      icon={IconUsers}
      loading={loading}
      gradient="#7c4dff"
      action={{
        label: 'Ver Pessoas',
        onClick: () => navigate('/helpchat/contacts')
      }}
    >
      {recentContacts.length > 0 && (
        <Stack spacing={0.5}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Últimos cadastrados
          </Typography>
          <Stack direction="row" spacing={-0.5}>
            {recentContacts.map((contact, index) => (
              <Tooltip key={contact.id} title={contact.name || 'Sem nome'} arrow>
                <Avatar
                  src={contact.profilePicUrl || ''}
                  alt={contact.name}
                  onClick={() => navigate(`/helpchat/contacts/${contact.id}/edit`)}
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
                    '&:hover': {
                      transform: 'scale(1.15)',
                      zIndex: 1
                    }
                  }}
                >
                  {(contact.name || '?').charAt(0).toUpperCase()}
                </Avatar>
              </Tooltip>
            ))}
          </Stack>
        </Stack>
      )}
    </MetricCard>
  );
}

PeopleCard.propTypes = {
  counters: PropTypes.shape({
    contacts: PropTypes.number
  }),
  loading: PropTypes.bool
};

PeopleCard.defaultProps = {
  counters: {},
  loading: false
};
