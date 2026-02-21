import PropTypes from 'prop-types';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardActions from '@mui/material/CardActions';
import Modal from '@mui/material/Modal';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// assets
import { IconAlertTriangle, IconX } from '@tabler/icons-react';

// ==============================|| CONFIRMATION MODAL ||============================== //

export default function ConfirmationModal({ open, title, message, onClose, onConfirm }) {
  return (
    <Modal open={open} onClose={onClose} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <MainCard
        sx={{ width: { xs: '90%', sm: 400 } }}
        title={
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconAlertTriangle size={22} stroke={1.5} color="var(--mui-palette-warning-main)" />
            <Typography variant="h4">{title}</Typography>
          </Stack>
        }
        secondary={
          <Box component="span" sx={{ cursor: 'pointer' }} onClick={onClose}><IconX size={20} stroke={1.5} /></Box>
        }
        content={false}
      >
        <Box sx={{ p: 3 }}>
          <Typography variant="body1" color="textSecondary">{message}</Typography>
        </Box>
        <CardActions sx={{ p: 2, justifyContent: 'flex-end' }}>
          <Button size="small" color="inherit" onClick={onClose}>Cancelar</Button>
          <Button size="small" variant="contained" color="error" onClick={onConfirm}>Confirmar</Button>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

ConfirmationModal.propTypes = {
  open: PropTypes.bool,
  title: PropTypes.string,
  message: PropTypes.string,
  onClose: PropTypes.func,
  onConfirm: PropTypes.func
};
