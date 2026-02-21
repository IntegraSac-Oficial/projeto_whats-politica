import PropTypes from 'prop-types';

// material-ui
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';

// assets
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';

// ==============================|| IMAGE VIEWER MODAL ||============================== //

export default function ImageViewerModal({ open, onClose, imageUrl, imageName }) {
  const handleDownload = () => {
    if (!imageUrl) return;
    
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = imageName || 'image.jpg';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          bgcolor: 'rgba(0, 0, 0, 0.95)',
          boxShadow: 'none',
          m: 0,
          maxHeight: '100vh',
          maxWidth: '100vw'
        }
      }}
    >
      {/* Header */}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          p: 2,
          zIndex: 1,
          bgcolor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(10px)'
        }}
      >
        <Box sx={{ flex: 1 }}>
          {imageName && (
            <Typography variant="body2" color="white" noWrap>
              {imageName}
            </Typography>
          )}
        </Box>
        
        <Tooltip title="Download">
          <IconButton size="small" onClick={handleDownload} sx={{ color: 'white' }}>
            <DownloadIcon />
          </IconButton>
        </Tooltip>
        
        <Tooltip title="Fechar">
          <IconButton size="small" onClick={onClose} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      {/* Image */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          p: 8,
          cursor: 'zoom-in'
        }}
        onClick={onClose}
      >
        <img
          src={imageUrl}
          alt={imageName || 'Image'}
          style={{
            maxWidth: '100%',
            maxHeight: '90vh',
            objectFit: 'contain',
            borderRadius: 8
          }}
          onClick={(e) => e.stopPropagation()}
        />
      </Box>
    </Dialog>
  );
}

ImageViewerModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  imageUrl: PropTypes.string,
  imageName: PropTypes.string
};
