import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useColorScheme, useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import Typography from '@mui/material/Typography';
import List from '@mui/material/List';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Badge from '@mui/material/Badge';
import Tooltip from '@mui/material/Tooltip';
import Collapse from '@mui/material/Collapse';
import Button from '@mui/material/Button';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import SimpleBar from 'ui-component/third-party/SimpleBar';
import { ThemeMode } from 'config';
import useConfig from 'hooks/useConfig';
import useAuth from 'hooks/useAuth';
import { gridSpacing } from 'store/constant';

// components
import TicketListItem from './TicketListItem';
import NewTicketModal from './NewTicketModal';
import TicketSortMenu from './TicketSortMenu';

// assets
import { 
  IconSearch, 
  IconPlus, 
  IconRefresh, 
  IconFilter,
  IconX,
  IconEye,
  IconEyeOff,
  IconArrowsSort,
  IconMessageCircle,
  IconClock,
  IconUsers,
  IconCircleCheck,
  IconDotsVertical
} from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| TICKET DRAWER ||============================== //

export default function TicketDrawer({
  open,
  tickets,
  loading,
  selectedTicket,
  onSelectTicket,
  tabValue,
  onTabChange,
  ticketCounts,
  onRefresh,
  onAcceptTicket,
  onTransferTicket,
  onResolveTicket,
  showAll,
  onToggleShowAll,
  sortBy,
  onSortChange,
  filters,
  onFiltersChange,
  onCloseAll,
  isMobile = false,
  pinnedTicketIds = [],
  onPinTicket,
  onUnpinTicket
}) {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    state: { borderRadius }
  } = useConfig();
  const downLG = useMediaQuery(theme.breakpoints.down('lg'));
  const downSM = useMediaQuery(theme.breakpoints.down('sm'));
  
  // States
  const [searchValue, setSearchValue] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [sortMenuAnchor, setSortMenuAnchor] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [overflowMenuAnchor, setOverflowMenuAnchor] = useState(null);
  
  // Filter options
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [connections, setConnections] = useState([]);

  // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [queuesRes, usersRes, connectionsRes] = await Promise.all([
          api.get('/queue'),
          api.get('/users'),
          api.get('/whatsapp')
        ]);
        
        const allQueues = queuesRes.data || [];
        // Admin/super vê todas, demais veem apenas suas filas
        const filteredQueues = (user?.profile === 'admin' || user?.super)
          ? allQueues
          : allQueues.filter(q => user?.queues?.some(uq => uq.id === q.id));
        setQueues(filteredQueues);
        setUsers(usersRes.data?.users || []);
        setConnections(connectionsRes.data || []);
      } catch (err) {
        console.error('Error fetching filter options:', err);
      }
    };
    
    fetchOptions();
  }, []);

  // Filter tickets locally by contact name, number or group name
  const filteredTickets = tickets.filter(ticket => {
    if (!searchValue) return true;
    const search = searchValue.toLowerCase();
    const contactName = ticket.contact?.name?.toLowerCase() || '';
    const contactNumber = ticket.contact?.number?.toLowerCase() || '';
    const groupName = ticket.isGroup ? (ticket.contact?.name?.toLowerCase() || '') : '';
    return contactName.includes(search) || contactNumber.includes(search) || groupName.includes(search);
  });

  // Status buttons
  const statusButtons = [
    { value: 'open', icon: IconMessageCircle, label: 'Abertos', count: ticketCounts.open },
    { value: 'pending', icon: IconClock, label: 'Aguardando', count: ticketCounts.pending },
    { value: 'group', icon: IconUsers, label: 'Grupos', count: ticketCounts.group },
    { value: 'closed', icon: IconCircleCheck, label: 'Resolvidos', count: 0 }
  ];

  const handleNewTicket = () => {
    navigate('/helpchat/tickets/new');
  };

  const handleToggleSearch = () => {
    setShowSearch(prev => !prev);
    if (showSearch) setSearchValue('');
  };

  const handleToggleFilters = () => {
    setShowFilters(prev => !prev);
  };

  const handleTicketCreated = (ticket) => {
    onRefresh?.();
    onSelectTicket?.(ticket);
  };

  // Count active filters
  const activeFiltersCount = Object.values(filters || {}).filter(v => 
    Array.isArray(v) ? v.length > 0 : v !== '' && v !== null && v !== undefined
  ).length;

  return (
    <Box sx={{ width: isMobile ? '100%' : { md: 320, lg: 360, xl: 400 }, minWidth: isMobile ? 'auto' : 300, flexShrink: 0, display: open ? 'block' : 'none', height: '100%' }}>
      <MainCard
        content={false}
        sx={{
          height: 1,
          bgcolor: 'grey.50',
          borderRadius: `${borderRadius}px`,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
        }}
        border={colorScheme === ThemeMode.LIGHT}
      >
        <Box sx={{ p: 2, pb: 1.5, flexShrink: 0 }}>
          <Stack spacing={0.5}>
            {/* Toolbar compacta - ícones limpos sem background */}
            <Stack direction="row" spacing={0.5} sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
                {/* Novo Ticket */}
                <Tooltip title="Novo atendimento">
                  <Avatar
                    variant="rounded"
                    onClick={handleNewTicket}
                    sx={{
                      ...theme.typography.commonAvatar,
                      ...theme.typography.mediumAvatar,
                      transition: 'all .2s ease-in-out',
                      bgcolor: 'transparent',
                      color: 'text.secondary',
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: 'grey.100',
                        color: 'primary.main'
                      },
                      ...theme.applyStyles('dark', {
                        '&:hover': {
                          bgcolor: 'dark.800',
                          color: 'primary.main'
                        }
                      })
                    }}
                  >
                    <IconPlus stroke={1.5} size={22} />
                  </Avatar>
                </Tooltip>

                {/* Search Toggle */}
                <Tooltip title={showSearch ? "Fechar pesquisa" : "Pesquisar"}>
                  <Avatar
                    variant="rounded"
                    onClick={handleToggleSearch}
                    sx={{
                      ...theme.typography.commonAvatar,
                      ...theme.typography.mediumAvatar,
                      transition: 'all .2s ease-in-out',
                      bgcolor: showSearch ? 'primary.main' : 'transparent',
                      color: showSearch ? 'primary.contrastText' : 'text.secondary',
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: showSearch ? 'primary.dark' : 'grey.100',
                        color: showSearch ? 'primary.contrastText' : 'primary.main'
                      },
                      ...theme.applyStyles('dark', {
                        bgcolor: showSearch ? 'primary.main' : 'transparent',
                        '&:hover': {
                          bgcolor: showSearch ? 'primary.dark' : 'dark.800'
                        }
                      })
                    }}
                  >
                    <IconSearch stroke={1.5} size={22} />
                  </Avatar>
                </Tooltip>

                {/* View Toggle — hidden on small screens, moved to overflow menu */}
                {!downSM && (
                  <Tooltip title={showAll ? "Ver apenas meus tickets" : "Ver todos os tickets"}>
                    <Avatar
                      variant="rounded"
                      onClick={onToggleShowAll}
                      sx={{
                        ...theme.typography.commonAvatar,
                        ...theme.typography.mediumAvatar,
                        transition: 'all .2s ease-in-out',
                        bgcolor: showAll ? 'primary.main' : 'transparent',
                        color: showAll ? 'primary.contrastText' : 'text.secondary',
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: showAll ? 'primary.dark' : 'grey.100',
                          color: showAll ? 'primary.contrastText' : 'primary.main'
                        },
                        ...theme.applyStyles('dark', {
                          bgcolor: showAll ? 'primary.main' : 'transparent',
                          '&:hover': {
                            bgcolor: showAll ? 'primary.dark' : 'dark.800'
                          }
                        })
                      }}
                    >
                      {showAll ? <IconEye stroke={1.5} size={22} /> : <IconEyeOff stroke={1.5} size={22} />}
                    </Avatar>
                  </Tooltip>
                )}

                {/* Filters */}
                <Tooltip title={showFilters ? "Ocultar filtros" : "Mostrar filtros"}>
                  <Badge badgeContent={activeFiltersCount} color="primary" max={9}>
                    <Avatar
                      variant="rounded"
                      onClick={handleToggleFilters}
                      sx={{
                        ...theme.typography.commonAvatar,
                        ...theme.typography.mediumAvatar,
                        transition: 'all .2s ease-in-out',
                        bgcolor: (activeFiltersCount > 0 || showFilters) ? 'primary.main' : 'transparent',
                        color: (activeFiltersCount > 0 || showFilters) ? 'primary.contrastText' : 'text.secondary',
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: (activeFiltersCount > 0 || showFilters) ? 'primary.dark' : 'grey.100',
                          color: (activeFiltersCount > 0 || showFilters) ? 'primary.contrastText' : 'primary.main'
                        },
                        ...theme.applyStyles('dark', {
                          bgcolor: (activeFiltersCount > 0 || showFilters) ? 'primary.main' : 'transparent',
                          '&:hover': {
                            bgcolor: (activeFiltersCount > 0 || showFilters) ? 'primary.dark' : 'dark.800'
                          }
                        })
                      }}
                    >
                      <IconFilter stroke={1.5} size={22} />
                    </Avatar>
                  </Badge>
                </Tooltip>

                {/* Sort — hidden on small screens, moved to overflow menu */}
                {!downSM && (
                  <Tooltip title="Ordenar">
                    <Avatar
                      variant="rounded"
                      onClick={(e) => setSortMenuAnchor(e.currentTarget)}
                      sx={{
                        ...theme.typography.commonAvatar,
                        ...theme.typography.mediumAvatar,
                        transition: 'all .2s ease-in-out',
                        bgcolor: 'transparent',
                        color: 'text.secondary',
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: 'grey.100',
                          color: 'primary.main'
                        },
                        ...theme.applyStyles('dark', {
                          '&:hover': {
                            bgcolor: 'dark.800',
                            color: 'primary.main'
                          }
                        })
                      }}
                    >
                      <IconArrowsSort stroke={1.5} size={22} />
                    </Avatar>
                  </Tooltip>
                )}

                {/* Refresh */}
                <Tooltip title="Atualizar">
                  <Avatar
                    variant="rounded"
                    onClick={onRefresh}
                    sx={{
                      ...theme.typography.commonAvatar,
                      ...theme.typography.mediumAvatar,
                      transition: 'all .2s ease-in-out',
                      bgcolor: 'transparent',
                      color: 'text.secondary',
                      cursor: 'pointer',
                      '&:hover': {
                        bgcolor: 'grey.100',
                        color: 'primary.main'
                      },
                      ...theme.applyStyles('dark', {
                        '&:hover': {
                          bgcolor: 'dark.800',
                          color: 'primary.main'
                        }
                      })
                    }}
                  >
                    <IconRefresh stroke={1.5} size={22} />
                  </Avatar>
                </Tooltip>

                {/* Close All — visible for admin, hidden on closed tab, hidden on small screens (moved to overflow) */}
                {!downSM && user?.profile === 'admin' && tabValue !== 'closed' && onCloseAll && (
                  <Tooltip title="Encerrar todos">
                    <Avatar
                      variant="rounded"
                      onClick={onCloseAll}
                      sx={{
                        ...theme.typography.commonAvatar,
                        ...theme.typography.mediumAvatar,
                        transition: 'all .2s ease-in-out',
                        bgcolor: 'transparent',
                        color: 'text.secondary',
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: 'grey.100',
                          color: 'primary.main'
                        },
                        ...theme.applyStyles('dark', {
                          '&:hover': {
                            bgcolor: 'dark.800',
                            color: 'primary.main'
                          }
                        })
                      }}
                    >
                      <IconCircleCheck stroke={1.5} size={22} />
                    </Avatar>
                  </Tooltip>
                )}

                {/* Overflow menu for small screens */}
                {downSM && (
                  <Tooltip title="Mais opções">
                    <Avatar
                      variant="rounded"
                      onClick={(e) => setOverflowMenuAnchor(e.currentTarget)}
                      sx={{
                        ...theme.typography.commonAvatar,
                        ...theme.typography.mediumAvatar,
                        transition: 'all .2s ease-in-out',
                        bgcolor: 'transparent',
                        color: 'text.secondary',
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: 'grey.100',
                          color: 'primary.main'
                        },
                        ...theme.applyStyles('dark', {
                          '&:hover': {
                            bgcolor: 'dark.800',
                            color: 'primary.main'
                          }
                        })
                      }}
                    >
                      <IconDotsVertical stroke={1.5} size={22} />
                    </Avatar>
                  </Tooltip>
                )}
            </Stack>

            {/* Search Field - Collapsible */}
            <Collapse in={showSearch}>
              <Stack spacing={1}>
                <OutlinedInput
                  fullWidth
                  size="small"
                  placeholder="Buscar por nome ou número..."
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  autoFocus
                  startAdornment={
                    <InputAdornment position="start">
                      <IconSearch stroke={1.5} size={16} />
                    </InputAdornment>
                  }
                  endAdornment={
                    searchValue && (
                      <InputAdornment position="end">
                        <Avatar
                          variant="rounded"
                          onClick={() => setSearchValue('')}
                          sx={{
                            ...theme.typography.smallAvatar,
                            bgcolor: 'orange.light',
                            color: 'orange.dark',
                            cursor: 'pointer',
                            '&:hover': {
                              bgcolor: 'orange.dark',
                              color: 'orange.light'
                            }
                          }}
                        >
                          <IconX stroke={1.5} size={16} />
                        </Avatar>
                      </InputAdornment>
                    )
                  }
                  sx={{
                    '& .MuiOutlinedInput-input': {
                      py: 1,
                      fontSize: '0.875rem'
                    }
                  }}
                />
              </Stack>
            </Collapse>

            {/* Inline Filters */}
            <Collapse in={showFilters}>
              <SubCard
                sx={{
                  bgcolor: 'grey.50',
                  ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
                }}
              >
                <Stack spacing={gridSpacing}>
                  {/* Channel */}
                  <Box>
                    <Typography variant="subtitle1" sx={{ mb: 1 }}>
                      Canal
                    </Typography>
                    <ToggleButtonGroup
                      value={filters.channel || ''}
                      exclusive
                      onChange={(_, value) => onFiltersChange({ ...filters, channel: value || '' })}
                      size="small"
                      fullWidth
                    >
                      <ToggleButton value="">Todos</ToggleButton>
                      <ToggleButton value="whatsapp">WhatsApp</ToggleButton>
                      <ToggleButton value="instagram">Instagram</ToggleButton>
                    </ToggleButtonGroup>
                  </Box>

                  {/* Queues */}
                  <Box>
                    <Typography variant="subtitle1" sx={{ mb: 1 }}>
                      Filas
                    </Typography>
                    <Autocomplete
                      multiple
                      size="small"
                      options={queues}
                      getOptionLabel={(option) => option.name}
                      value={queues.filter(q => filters.queueIds?.includes(q.id))}
                      onChange={(_, newValue) => onFiltersChange({ ...filters, queueIds: newValue.map(v => v.id) })}
                      disableCloseOnSelect
                      renderInput={(params) => (
                        <TextField {...params} placeholder="Selecione as filas..." />
                      )}
                      renderOption={(props, option, { selected }) => {
                        const { key, ...otherProps } = props;
                        return (
                          <li key={option.id} {...otherProps}>
                            <Checkbox checked={selected} size="small" sx={{ mr: 1 }} />
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: option.color,
                                mr: 1
                              }}
                            />
                            <Typography variant="body2">{option.name}</Typography>
                          </li>
                        );
                      }}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => {
                          const { key, ...tagProps } = getTagProps({ index });
                          return (
                            <Chip
                              key={option.id}
                              {...tagProps}
                              label={option.name}
                              size="small"
                              sx={{
                                bgcolor: option.color,
                                color: '#fff',
                                '& .MuiChip-deleteIcon': {
                                  color: 'rgba(255,255,255,0.7)',
                                  '&:hover': { color: '#fff' }
                                }
                              }}
                            />
                          );
                        })
                      }
                    />
                  </Box>

                  {/* Users */}
                  <Box>
                    <Typography variant="subtitle1" sx={{ mb: 1 }}>
                      Atendentes
                    </Typography>
                    <Autocomplete
                      multiple
                      size="small"
                      options={users}
                      getOptionLabel={(option) => option.name}
                      value={users.filter(u => filters.userIds?.includes(u.id))}
                      onChange={(_, newValue) => onFiltersChange({ ...filters, userIds: newValue.map(v => v.id) })}
                      disableCloseOnSelect
                      renderInput={(params) => (
                        <TextField {...params} placeholder="Selecione os atendentes..." />
                      )}
                      renderOption={(props, option, { selected }) => {
                        const { key, ...otherProps } = props;
                        return (
                          <li key={option.id} {...otherProps}>
                            <Checkbox checked={selected} size="small" sx={{ mr: 1 }} />
                            <Typography variant="body2">{option.name}</Typography>
                          </li>
                        );
                      }}
                      renderTags={(value, getTagProps) =>
                        value.map((option, index) => {
                          const { key, ...tagProps } = getTagProps({ index });
                          return (
                            <Chip
                              key={option.id}
                              {...tagProps}
                              label={option.name}
                              size="small"
                            />
                          );
                        })
                      }
                    />
                  </Box>

                  {/* Connections */}
                  {connections.length > 1 && (
                    <Box>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Conexões
                      </Typography>
                      <Autocomplete
                        multiple
                        size="small"
                        options={connections}
                        getOptionLabel={(option) => option.name}
                        value={connections.filter(c => filters.connectionIds?.includes(c.id))}
                        onChange={(_, newValue) => onFiltersChange({ ...filters, connectionIds: newValue.map(v => v.id) })}
                        disableCloseOnSelect
                        renderInput={(params) => (
                          <TextField {...params} placeholder="Selecione as conexões..." />
                        )}
                        renderOption={(props, option, { selected }) => {
                          const { key, ...otherProps } = props;
                          return (
                            <li key={option.id} {...otherProps}>
                              <Checkbox checked={selected} size="small" sx={{ mr: 1 }} />
                              <Typography variant="body2">{option.name}</Typography>
                            </li>
                          );
                        }}
                        renderTags={(value, getTagProps) =>
                          value.map((option, index) => {
                            const { key, ...tagProps } = getTagProps({ index });
                            return (
                              <Chip
                                key={option.id}
                                {...tagProps}
                                label={option.name}
                                size="small"
                              />
                            );
                          })
                        }
                      />
                    </Box>
                  )}
                </Stack>
              </SubCard>
            </Collapse>

            {/* Status Buttons */}
            <Stack direction="row" spacing={0.5}>
                {statusButtons.map((btn) => {
                  const Icon = btn.icon;
                  const isActive = tabValue === btn.value;
                  
                  return (
                    <Box
                      key={btn.value}
                      onClick={() => onTabChange(null, btn.value)}
                      sx={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 0.5,
                        py: 0.75,
                        px: 0.25,
                        minHeight: 44,
                        minWidth: 44,
                        borderRadius: `${borderRadius}px`,
                        cursor: 'pointer',
                        transition: 'all .2s ease-in-out',
                        position: 'relative',
                        ...(isActive && {
                          bgcolor: 'primary.main',
                          color: 'primary.contrastText',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                          '&:hover': {
                            bgcolor: 'primary.dark'
                          }
                        }),
                        ...(!isActive && {
                          bgcolor: 'background.paper',
                          color: 'text.primary',
                          border: '1px solid',
                          borderColor: 'grey.300',
                          '&:hover': {
                            bgcolor: 'grey.50',
                            borderColor: 'primary.main',
                            color: 'primary.main'
                          },
                          ...theme.applyStyles('dark', {
                            borderColor: 'dark.800',
                            '&:hover': {
                              bgcolor: 'dark.800',
                              borderColor: 'primary.main'
                            }
                          })
                        })
                      }}
                    >
                      <Badge 
                        badgeContent={btn.count} 
                        color="error"
                        max={99}
                        sx={{
                          '& .MuiBadge-badge': {
                            fontWeight: 700,
                            fontSize: '0.55rem',
                            height: 15,
                            width: 15,
                            minWidth: 15,
                            borderRadius: '50%',
                            padding: 0
                          }
                        }}
                      >
                        <Icon size={20} stroke={isActive ? 2 : 1.5} />
                      </Badge>
                      {!downSM && (
                        <Typography 
                          variant="caption" 
                          sx={{ 
                            fontSize: '0.675rem',
                            fontWeight: isActive ? 700 : 500,
                            lineHeight: 1.1,
                            textAlign: 'center',
                            color: isActive ? 'primary.contrastText' : 'text.primary'
                          }}
                        >
                          {btn.label}
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Stack>
          </Stack>
        </Box>

        {/* List */}
        <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden', '& > div': { height: '100%' } }}>
        <SimpleBar
          sx={{ 
            overflowX: 'hidden',
            height: '100%'
          }}
        >
          <Box sx={{ px: 2, pb: 2 }}>
            {loading ? (
              <Stack sx={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
                <CircularProgress size={32} />
              </Stack>
            ) : filteredTickets.length === 0 ? (
              <Stack sx={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
                <IconMessageCircle size={48} style={{ color: 'var(--mui-palette-grey-400)', marginBottom: 8 }} />
                <Typography variant="body2" color="textSecondary" textAlign="center">
                  {searchValue ? 'Nenhum atendimento encontrado' : 'Nenhum atendimento nesta lista'}
                </Typography>
              </Stack>
            ) : (
              <List component="nav" disablePadding>
                {filteredTickets.map((ticket) => (
                  <TicketListItem
                    key={ticket.id}
                    ticket={ticket}
                    selected={selectedTicket?.id === ticket.id}
                    onClick={() => onSelectTicket(ticket)}
                    onAccept={onAcceptTicket}
                    onTransfer={onTransferTicket}
                    onResolve={onResolveTicket}
                    isPinned={pinnedTicketIds.includes(ticket.id)}
                    onPin={onPinTicket}
                    onUnpin={onUnpinTicket}
                  />
                ))}
              </List>
            )}
          </Box>
        </SimpleBar>
        </Box>
      </MainCard>

      {/* New Ticket Modal */}
      <NewTicketModal
        open={newTicketModalOpen}
        onClose={() => setNewTicketModalOpen(false)}
        onCreated={handleTicketCreated}
      />

      {/* Sort Menu */}
      <TicketSortMenu
        anchorEl={sortMenuAnchor}
        open={Boolean(sortMenuAnchor)}
        onClose={() => setSortMenuAnchor(null)}
        currentSort={sortBy}
        onSortChange={onSortChange}
      />

      {/* Overflow Menu (small screens) */}
      <Menu
        anchorEl={overflowMenuAnchor}
        open={Boolean(overflowMenuAnchor)}
        onClose={() => setOverflowMenuAnchor(null)}
      >
        <MenuItem onClick={() => { onToggleShowAll(); setOverflowMenuAnchor(null); }}>
          <ListItemIcon>
            {showAll ? <IconEye size={20} stroke={1.5} /> : <IconEyeOff size={20} stroke={1.5} />}
          </ListItemIcon>
          <ListItemText>{showAll ? 'Ver apenas meus' : 'Ver todos'}</ListItemText>
        </MenuItem>
        <MenuItem onClick={(e) => { setSortMenuAnchor(e.currentTarget); setOverflowMenuAnchor(null); }}>
          <ListItemIcon>
            <IconArrowsSort size={20} stroke={1.5} />
          </ListItemIcon>
          <ListItemText>Ordenar</ListItemText>
        </MenuItem>
        {user?.profile === 'admin' && tabValue !== 'closed' && onCloseAll && (
          <MenuItem onClick={() => { onCloseAll(); setOverflowMenuAnchor(null); }}>
            <ListItemIcon>
              <IconCircleCheck size={20} stroke={1.5} />
            </ListItemIcon>
            <ListItemText>Encerrar todos</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
}

TicketDrawer.propTypes = {
  open: PropTypes.bool,
  tickets: PropTypes.array,
  loading: PropTypes.bool,
  selectedTicket: PropTypes.object,
  onSelectTicket: PropTypes.func,
  tabValue: PropTypes.string,
  onTabChange: PropTypes.func,
  ticketCounts: PropTypes.object,
  onRefresh: PropTypes.func,
  onAcceptTicket: PropTypes.func,
  onTransferTicket: PropTypes.func,
  onResolveTicket: PropTypes.func,
  showAll: PropTypes.bool,
  onToggleShowAll: PropTypes.func,
  sortBy: PropTypes.string,
  onSortChange: PropTypes.func,
  filters: PropTypes.object,
  onFiltersChange: PropTypes.func,
  onCloseAll: PropTypes.func,
  isMobile: PropTypes.bool,
  pinnedTicketIds: PropTypes.array,
  onPinTicket: PropTypes.func,
  onUnpinTicket: PropTypes.func
};
