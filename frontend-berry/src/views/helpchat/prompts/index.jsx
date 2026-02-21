// material-ui
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// ==============================|| HELPCHAT PROMPTS ||============================== //

const HelpChatPrompts = () => {
  return (
    <MainCard title="Prompts de IA">
      <Grid container spacing={3}>
        <Grid size={12}>
          <Typography variant="body1">
            Lista de Prompts - Em desenvolvimento
          </Typography>
        </Grid>
      </Grid>
    </MainCard>
  );
};

export default HelpChatPrompts;
