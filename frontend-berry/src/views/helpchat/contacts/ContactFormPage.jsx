import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';

// project imports
import ContactModal from './ContactModal';

// ==============================|| CONTACT FORM PAGE (FULL WIDTH) ||============================== //

export default function ContactFormPage() {
  const { contactId } = useParams();
  const navigate = useNavigate();

  // Pass minimal contact object with id so ContactModal fetches full data internally
  const contact = useMemo(() => {
    if (!contactId || contactId === 'new') return null;
    return { id: Number(contactId) };
  }, [contactId]);

  const handleSave = () => {
    navigate('/helpchat/contacts');
  };

  const handleCancel = () => {
    navigate('/helpchat/contacts');
  };

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', width: '100%' }}>
      <ContactModal
        open={true}
        inline={true}
        fullWidth={true}
        contact={contact}
        onSave={handleSave}
        onCancel={handleCancel}
        onClose={handleCancel}
      />
    </Box>
  );
}
