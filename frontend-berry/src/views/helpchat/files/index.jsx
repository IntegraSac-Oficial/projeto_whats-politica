// material-ui
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// ==============================|| HELPCHAT FILES ||============================== //

const HelpChatFiles = () => {
  return (
    <MainCard title="Arquivos">
      <Grid container spacing={3}>
        <Grid size={12}>
          <Typography variant="body1">
            Lista de Arquivos - Em desenvolvimento
          </Typography>
        </Grid>
      </Grid>
    </MainCard>
  );
};

export default HelpChatFiles;
