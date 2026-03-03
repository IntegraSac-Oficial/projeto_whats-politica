import { memo, useEffect, useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Card from '@mui/material/Card';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

// project imports
import useAuth from 'hooks/useAuth';
import api from 'services/api';

// assets
import { IconDatabase } from '@tabler/icons-react';

// ==============================|| SIDEBAR - STORAGE CARD ||============================== //

function MenuCard() {
  const theme = useTheme();
  const { user } = useAuth();
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    if (!user?.companyId) return;
    let cancelled = false;
    api.get(`/companies/${user.companyId}/disk-usage`)
      .then(({ data }) => { if (!cancelled) setUsage(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user?.companyId]);

  const isUnlimited = !usage || usage.diskQuota <= 0;

  const percent = !isUnlimited
    ? Math.min(Math.round((usage.diskUsage / usage.diskQuota) * 100), 100)
    : 0;

  const barColor = percent >= 90 ? 'error.main' : percent >= 70 ? 'warning.main' : 'primary.dark';

  const quotaLabel = usage
    ? isUnlimited
      ? `${usage.formattedDiskUsage} / ∞`
      : `${usage.formattedDiskUsage} / ${usage.formattedDiskQuota}`
    : 'Carregando...';

  return (
    <Card
      sx={{
        bgcolor: 'primary.light',
        mb: 2.75,
        overflow: 'hidden',
        position: 'relative',
        '&:after': {
          content: '""', position: 'absolute', width: 157, height: 157,
          bgcolor: 'primary.200', borderRadius: '50%', top: -105, right: -96
        },
        ...theme.applyStyles('dark', { bgcolor: 'dark.main', '&:after': { bgcolor: 'dark.dark' } })
      }}
    >
      <Box sx={{ p: 2 }}>
        <List disablePadding sx={{ pb: 1 }}>
          <ListItem alignItems="flex-start" disableGutters disablePadding>
            <ListItemAvatar sx={{ mt: 0 }}>
              <Avatar
                variant="rounded"
                sx={{
                  ...theme.typography.largeAvatar,
                  borderRadius: 2, color: 'primary.main', border: 'none', bgcolor: 'background.paper',
                  ...theme.applyStyles('dark', { border: '1px solid', borderColor: 'primary.main' })
                }}
              >
                <IconDatabase size={22} stroke={1.5} />
              </Avatar>
            </ListItemAvatar>
            <ListItemText
              sx={{ mt: 0 }}
              primary={
                <Typography variant="subtitle1" sx={{ color: 'primary.800', ...theme.applyStyles('dark', { color: 'dark.light' }) }}>
                  Armazenamento
                </Typography>
              }
              secondary={
                <Typography variant="caption">
                  {quotaLabel}
                </Typography>
              }
            />
          </ListItem>
        </List>
        <Stack sx={{ gap: 1 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 1.5 }}>
            <Typography variant="h6" sx={{ color: 'primary.800', ...theme.applyStyles('dark', { color: 'dark.light' }) }}>
              Uso
            </Typography>
            <Typography variant="h6" sx={{ color: 'inherit' }}>{isUnlimited ? 'Ilimitado' : `${percent}%`}</Typography>
          </Stack>
          {!isUnlimited && (
            <LinearProgress
              aria-label="uso de armazenamento"
              variant="determinate"
              value={percent}
              sx={{
                height: 10, borderRadius: 30,
                [`&.${linearProgressClasses.colorPrimary}`]: { bgcolor: 'background.paper' },
                [`& .${linearProgressClasses.bar}`]: { borderRadius: 5, bgcolor: barColor }
              }}
            />
          )}
        </Stack>
      </Box>
    </Card>
  );
}

export default memo(MenuCard);
