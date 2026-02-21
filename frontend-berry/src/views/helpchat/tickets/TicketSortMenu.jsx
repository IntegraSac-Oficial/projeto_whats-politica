import PropTypes from 'prop-types';

// material-ui
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

// assets
import {
  IconSortAscending,
  IconSortDescending,
  IconClock,
  IconClockDown,
  IconSortAZ,
  IconSortZA,
  IconMessageCircle,
  IconCheck
} from '@tabler/icons-react';

// ==============================|| TICKET SORT MENU ||============================== //

const sortOptions = [
  {
    value: 'updatedAt-desc',
    label: 'Mais recentes primeiro',
    icon: IconSortDescending,
    description: 'Última atualização'
  },
  {
    value: 'updatedAt-asc',
    label: 'Mais antigos primeiro',
    icon: IconSortAscending,
    description: 'Última atualização'
  },
  { divider: true },
  {
    value: 'name-asc',
    label: 'Nome (A-Z)',
    icon: IconSortAZ,
    description: 'Ordem alfabética'
  },
  {
    value: 'name-desc',
    label: 'Nome (Z-A)',
    icon: IconSortZA,
    description: 'Ordem alfabética inversa'
  },
  { divider: true },
  {
    value: 'unread-desc',
    label: 'Mais mensagens não lidas',
    icon: IconMessageCircle,
    description: 'Por quantidade'
  },
  {
    value: 'createdAt-desc',
    label: 'Criados recentemente',
    icon: IconClock,
    description: 'Data de criação'
  },
  {
    value: 'createdAt-asc',
    label: 'Criados há mais tempo',
    icon: IconClockDown,
    description: 'Data de criação'
  }
];

export default function TicketSortMenu({ anchorEl, open, onClose, currentSort, onSortChange }) {
  const handleSelect = (value) => {
    onSortChange(value);
    onClose();
  };

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      PaperProps={{
        sx: {
          minWidth: 280,
          mt: 0.5
        }
      }}
    >
      <Box sx={{ px: 2, py: 1.5 }}>
        <Typography variant="subtitle2" fontWeight={600}>
          Ordenar por
        </Typography>
        <Typography variant="caption" color="textSecondary">
          Escolha como ordenar os atendimentos
        </Typography>
      </Box>
      
      <Divider />

      {sortOptions.map((option, index) => {
        if (option.divider) {
          return <Divider key={`divider-${index}`} sx={{ my: 0.5 }} />;
        }

        const Icon = option.icon;
        const isSelected = currentSort === option.value;

        return (
          <MenuItem
            key={option.value}
            onClick={() => handleSelect(option.value)}
            selected={isSelected}
            sx={{ py: 1.5 }}
          >
            <ListItemIcon>
              <Icon size={18} />
            </ListItemIcon>
            <ListItemText
              primary={option.label}
              secondary={option.description}
              primaryTypographyProps={{
                variant: 'body2',
                fontWeight: isSelected ? 600 : 400
              }}
              secondaryTypographyProps={{
                variant: 'caption'
              }}
            />
            {isSelected && (
              <IconCheck size={16} style={{ marginLeft: 8, color: 'var(--mui-palette-primary-main)' }} />
            )}
          </MenuItem>
        );
      })}
    </Menu>
  );
}

TicketSortMenu.propTypes = {
  anchorEl: PropTypes.object,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  currentSort: PropTypes.string,
  onSortChange: PropTypes.func.isRequired
};
