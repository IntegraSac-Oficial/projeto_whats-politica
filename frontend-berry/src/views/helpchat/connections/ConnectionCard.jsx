import PropTypes from 'prop-types';
import { format, parseISO } from 'date-fns';

// material-ui
import { useColorScheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import { ThemeMode } from 'config';
// assets
import {
  IconEdit, IconTrash, IconQrcode, IconPlugConnectedX,
  IconPlayerPlay, IconRefresh, IconWifi, IconWifiOff, IconLoader, IconClock
} from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageIcon from '@mui/icons-material/Language';

// ==============================|| CONNECTION CARD ||============================== //

const channelIcons = {
  whatsapp: { icon: WhatsAppIcon, color: '#25D366', bg: 'rgba(37, 211, 102, 0.12)' },
  facebook: { icon: FacebookIcon, color: '#1877F2', bg: 'rgba(24, 119, 242, 0.12)' },
  instagram: { icon: InstagramIcon, color: '#E4405F', bg: 'rgba(228, 64, 95, 0.12)' },
  website: { icon: LanguageIcon, color: '#1976d2', bg: 'rgba(25, 118, 210, 0.12)' }
};

const statusMap = {
  CONNECTED: { label: 'Conectado', color: 'success', icon: IconWifi },
  DISCONNECTED: { label: 'Desconectado', color: 'error', icon: IconWifiOff },
  OPENING: { label: 'Conectando...', color: 'warning', icon: IconLoader },
  qrcode: { label: 'Aguardando QR', color: 'info', icon: IconQrcode },
  TIMEOUT: { label: 'Timeout', color: 'warning', icon: IconClock },
  PAIRING: { label: 'Pareando', color: 'warning', icon: IconLoader },
  PAUSED: { label: 'Pausado', color: 'default', icon: IconClock }
};

const providerLabels = { whatsmeow: 'WhatsMeow', baileys: 'Whaileys', meta: 'Meta API' };

const formatPhone = (n) => {
  if (!n) return '';
  const c = n.replace(/\D/g, '');
  if (c.length === 13) return `+${c.slice(0,2)} (${c.slice(2,4)}) ${c.slice(4,9)}-${c.slice(9)}`;
  if (c.length === 12) return `+${c.slice(0,2)} (${c.slice(2,4)}) ${c.slice(4,8)}-${c.slice(8)}`;
  return n;
};

export default function ConnectionCard({ connection, statusImport, onEdit, onDelete, onQrCode, onDisconnect, onStartSession, onRequestNewQr, onRestart }) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === ThemeMode.DARK;

  const isWebsite = connection.channel === 'website';
  const status = isWebsite ? 'CONNECTED' : (connection.status || 'DISCONNECTED');
  const cfg = statusMap[status] || statusMap.DISCONNECTED;
  const StatusIcon = cfg.icon;
  const ch = channelIcons[connection.channel] || channelIcons.whatsapp;
  const ChannelIcon = ch.icon;
  const providerName = connection.provider?.toLowerCase();

  const isImporting = statusImport?.all > 0;
  const importProgress = isImporting ? (statusImport.this / statusImport.all) * 100 : 0;

  return (
    <SubCard
      sx={{
        height: '100%',
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        '& .MuiCardContent-root': { flex: 1, display: 'flex', flexDirection: 'column' }
      }}
      contentSX={{ p: 2.5, '&:last-child': { pb: 2.5 } }}
    >
      {/* Header */}
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Avatar
          sx={{
            width: 44, height: 44,
            bgcolor: isDark ? 'dark.light' : ch.bg,
            border: '2px solid',
            borderColor: 'background.paper'
          }}
        >
          <ChannelIcon sx={{ fontSize: 24, color: ch.color }} />
        </Avatar>

        <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 600 }}>{connection.name}</Typography>
            {connection.isDefault && <Chip label="Padrão" size="small" color="success" sx={{ fontSize: '0.6rem', height: 18 }} />}
          </Stack>
          {connection.number && (
            <Typography variant="caption" color="textSecondary" noWrap sx={{ display: 'block' }}>
              {formatPhone(connection.number)}
            </Typography>
          )}
          {providerName && (
            <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem' }}>
              {providerLabels[providerName] || providerName}
            </Typography>
          )}
        </Box>

        {/* Status indicator dot */}
        <Tooltip title={cfg.label}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: `${cfg.color}.main`, flexShrink: 0, mt: 0.75 }} />
        </Tooltip>
      </Stack>

      {/* Bottom section */}
      <Box sx={{ mt: 'auto', pt: 2 }}>
        {isImporting ? (
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 500 }}>Importando mensagens...</Typography>
            <LinearProgress variant="determinate" value={importProgress} sx={{ height: 5, borderRadius: 3, my: 0.5 }} />
            <Typography variant="caption" color="textSecondary">{Math.round(importProgress)}%</Typography>
          </Box>
        ) : (
          <>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
              <Chip
                icon={<StatusIcon size={12} stroke={1.5} />}
                label={cfg.label}
                size="small"
                color={cfg.color}
                variant="outlined"
                sx={{ fontWeight: 500, fontSize: '0.65rem', height: 24 }}
              />
              {connection.updatedAt && (
                <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.6rem' }}>
                  {format(parseISO(connection.updatedAt), 'dd/MM HH:mm')}
                </Typography>
              )}
            </Stack>

            <Divider sx={{ mb: 1 }} />

            <Stack direction="row" spacing={0.25} justifyContent="center">
              {!isWebsite && status === 'qrcode' && (
                <Tooltip title="Ver QR Code"><IconButton size="small" color="info" onClick={onQrCode}><IconQrcode size={17} stroke={1.5} /></IconButton></Tooltip>
              )}
              {!isWebsite && status === 'DISCONNECTED' && (
                <>
                  <Tooltip title="Conectar"><IconButton size="small" color="success" onClick={onStartSession}><IconPlayerPlay size={17} stroke={1.5} /></IconButton></Tooltip>
                  <Tooltip title="Novo QR"><IconButton size="small" color="info" onClick={onRequestNewQr}><IconRefresh size={17} stroke={1.5} /></IconButton></Tooltip>
                </>
              )}
              {!isWebsite && ['CONNECTED', 'PAIRING', 'TIMEOUT'].includes(status) && (
                <>
                  <Tooltip title="Reiniciar"><IconButton size="small" color="primary" onClick={onRestart}><IconRefresh size={17} stroke={1.5} /></IconButton></Tooltip>
                  <Tooltip title="Desconectar"><IconButton size="small" color="error" onClick={onDisconnect}><IconPlugConnectedX size={17} stroke={1.5} /></IconButton></Tooltip>
                </>
              )}
              <Tooltip title="Editar"><IconButton size="small" onClick={onEdit}><IconEdit size={17} stroke={1.5} /></IconButton></Tooltip>
              <Tooltip title="Excluir"><IconButton size="small" color="error" onClick={onDelete}><IconTrash size={17} stroke={1.5} /></IconButton></Tooltip>
            </Stack>
          </>
        )}
      </Box>
    </SubCard>
  );
}

ConnectionCard.propTypes = {
  connection: PropTypes.object,
  statusImport: PropTypes.object,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  onQrCode: PropTypes.func,
  onDisconnect: PropTypes.func,
  onStartSession: PropTypes.func,
  onRequestNewQr: PropTypes.func,
  onRestart: PropTypes.func
};
