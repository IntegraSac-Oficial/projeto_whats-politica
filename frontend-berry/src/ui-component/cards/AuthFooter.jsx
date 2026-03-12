// material-ui
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';

// ==============================|| FOOTER - AUTHENTICATION ||============================== //

export default function AuthFooter() {
  const appName = localStorage.getItem('appName') || 'HelpChats';
  return (
    <Stack direction="row" sx={{ justifyContent: 'center' }}>
      <Typography variant="subtitle2" color="text.secondary">
        &copy; {new Date().getFullYear()} {appName}
      </Typography>
    </Stack>
  );
}
