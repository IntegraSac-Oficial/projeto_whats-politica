import { useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Badge from '@mui/material/Badge';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SimpleBar from 'ui-component/third-party/SimpleBar';
import { appDrawerWidth as drawerWidth } from 'store/constant';

// components
import TicketListItem from './TicketListItem';

// assets
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArchiveIcon from '@mui/icons-material/Archive';
import CloseIcon from '@mui/icons-material/Close';
import GroupIcon from '@mui/icons-material/Group';

// ==============================|| TICKET DRAWER ||============================== //

export default function TicketDrawer({
  open,
  onClose,
  tickets,
  loading,
  selectedTicket,
  onSelectTicket,
  tabValue,
  onTabChange,
  ticketCounts,
  onRefresh
}) {
  const theme = useTheme();
  const downLG = useMediaQuery(theme.breakpoints.down('lg'));
  const [searchValue, setSearchValue] = useState('');

  // Filter tickets based on search only (API already filters by status)
  const filteredTickets = tickets.filter(ticket => {
    // Filter by search
    if (searchValue) {
      const search = searchValue.toLowerCase();
      const contactName = ticket.contact?.name?.toLowerCase() || '';
      const contactNumber = ticket.contact?.number?.toLowerCase() || '';
      const lastMessage = ticket.lastMessage?.toLowerCase() || '';
      return contactName.includes(search) || contactNumber.includes(search) || lastMessage.includes(search);
    }

    return true;
  });

  const drawerContent = (
    <MainCard
      sx={{
        height: 1,
        bgcolor: 'background.paper',
        borderRadius: 0,
        borderRight: `1px solid ${theme.palette.divider}`
      }}
      content={false}
    >
      <Stack sx={{ height: 1 }}>
        {/* Header */}
        <Stack direction="row" sx={{ p: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4">Atendimentos</Typography>
          <Stack direction="row" spacing={0.5}>
            <IconButton size="small" onClick={onRefresh} disabled={loading}>
              <RefreshIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" color="primary">
              <AddIcon fontSize="small" />
            </IconButton>
            {downLG && (
              <IconButton size="small" onClick={onClose}>
                <CloseIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        </Stack>

        {/* Search */}
        <Box sx={{ px: 2, pb: 2 }}>
          <OutlinedInput
            fullWidth
            size="small"
            placeholder="Buscar atendimento..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            startAdornment={
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            }
            endAdornment={
              searchValue && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setSearchValue('')}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              )
            }
          />
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tabValue}
            onChange={onTabChange}
            variant="fullWidth"
            sx={{
              minHeight: 44,
              '& .MuiTab-root': {
                minHeight: 44,
                py: 1
              }
            }}
          >
            <Tab
              value="open"
              icon={
                <Badge badgeContent={ticketCounts.open} color="primary" max={99}>
                  <ChatBubbleOutlineIcon fontSize="small" />
                </Badge>
              }
              iconPosition="start"
              label="Abertos"
              sx={{ minWidth: 0, px: 1 }}
            />
            <Tab
              value="pending"
              icon={
                <Badge badgeContent={ticketCounts.pending} color="warning" max={99}>
                  <AccessTimeIcon fontSize="small" />
                </Badge>
              }
              iconPosition="start"
              label="Aguardando"
              sx={{ minWidth: 0, px: 1 }}
            />
            <Tab
              value="group"
              icon={
                <Badge badgeContent={ticketCounts.group} color="info" max={99}>
                  <GroupIcon fontSize="small" />
                </Badge>
              }
              iconPosition="start"
              label="Grupos"
              sx={{ minWidth: 0, px: 1 }}
            />
            <Tab
              value="closed"
              icon={<ArchiveIcon fontSize="small" />}
              iconPosition="start"
              label="Resolvidos"
              sx={{ minWidth: 0, px: 1 }}
            />
          </Tabs>
        </Box>

        {/* Ticket List */}
        <SimpleBar sx={{ flex: 1, overflowX: 'hidden' }}>
          {loading ? (
            <Stack sx={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
              <CircularProgress size={32} />
            </Stack>
          ) : filteredTickets.length === 0 ? (
            <Stack sx={{ height: 200, justifyContent: 'center', alignItems: 'center', px: 2 }}>
              <ChatBubbleOutlineIcon sx={{ fontSize: 48, color: 'grey.400', mb: 1 }} />
              <Typography variant="body2" color="textSecondary" textAlign="center">
                {searchValue ? 'Nenhum atendimento encontrado' : 'Nenhum atendimento nesta lista'}
              </Typography>
            </Stack>
          ) : (
            <Stack divider={<Divider />}>
              {filteredTickets.map((ticket) => (
                <TicketListItem
                  key={ticket.id}
                  ticket={ticket}
                  selected={selectedTicket?.id === ticket.id}
                  onClick={() => onSelectTicket(ticket)}
                />
              ))}
            </Stack>
          )}
        </SimpleBar>
      </Stack>
    </MainCard>
  );

  return (
    <>
      {downLG ? (
        <Drawer
          anchor="left"
          open={open}
          onClose={onClose}
          sx={{
            '& .MuiDrawer-paper': {
              width: drawerWidth,
              border: 'none'
            }
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        <Box
          sx={{
            width: drawerWidth,
            flexShrink: 0,
            display: open ? 'block' : 'none'
          }}
        >
          {drawerContent}
        </Box>
      )}
    </>
  );
}

TicketDrawer.propTypes = {
  open: PropTypes.bool,
  onClose: PropTypes.func,
  tickets: PropTypes.array,
  loading: PropTypes.bool,
  selectedTicket: PropTypes.object,
  onSelectTicket: PropTypes.func,
  tabValue: PropTypes.string,
  onTabChange: PropTypes.func,
  ticketCounts: PropTypes.object,
  onRefresh: PropTypes.func
};
