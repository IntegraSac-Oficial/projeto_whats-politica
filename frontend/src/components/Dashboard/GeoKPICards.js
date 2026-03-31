import React from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { Grid, Box, Typography, Tooltip } from "@material-ui/core";
import RoomIcon from "@material-ui/icons/Room";
import PeopleIcon from "@material-ui/icons/People";
import PublicIcon from "@material-ui/icons/Public";

const useStyles = makeStyles((theme) => ({
  miniCard: {
    display: "flex",
    flexDirection: "column",
    borderRadius: theme.borderRadius?.medium || 12,
    overflow: "hidden",
    boxShadow: theme.palette.shadow?.light || theme.shadows[1],
    height: "100%",
    transition: "transform 0.2s ease-in-out",
    "&:hover": {
      transform: "translateY(-2px)",
      boxShadow: theme.palette.shadow?.medium || theme.shadows[3],
    },
  },
  miniCardHeader: {
    padding: theme.spacing(0.75, 1),
    color: "#FFF",
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: "0.85rem",
  },
  miniCardContent: {
    padding: theme.spacing(0.75, 1),
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  miniCardValue: {
    fontSize: "1.4rem",
    fontWeight: 600,
    lineHeight: 1.2,
  },
  miniCardSubtext: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
  },
  headerIcon: {
    fontSize: "1rem",
  },
}));

const GeoKPICards = ({ neighborhoodData = [], totalContacts = 0, totalWithCoords = 0 }) => {
  const theme = useTheme();
  const classes = useStyles();

  const totalNeighborhoods = neighborhoodData.length;
  const coveragePercent =
    totalContacts > 0
      ? Math.round((totalWithCoords / totalContacts) * 100)
      : 0;
  const topNeighborhood =
    neighborhoodData.length > 0 ? neighborhoodData[0] : null;

  return (
    <Grid container spacing={2}>
      <Grid item xs={6} sm={4} md={3}>
        <Box className={classes.miniCard}>
          <Box
            className={classes.miniCardHeader}
            style={{ backgroundColor: theme.palette.primary.main }}
          >
            <Typography variant="body2">Contatos no Mapa</Typography>
            <RoomIcon className={classes.headerIcon} />
          </Box>
          <Box className={classes.miniCardContent}>
            <Typography className={classes.miniCardValue}>
              {totalWithCoords}
            </Typography>
            <Tooltip title="Contatos com coordenadas geográficas" arrow>
              <Typography variant="caption" className={classes.miniCardSubtext}>
                Com localização
              </Typography>
            </Tooltip>
          </Box>
        </Box>
      </Grid>

      <Grid item xs={6} sm={4} md={3}>
        <Box className={classes.miniCard}>
          <Box
            className={classes.miniCardHeader}
            style={{ backgroundColor: theme.palette.success.main }}
          >
            <Typography variant="body2">Cobertura Geográfica</Typography>
            <PublicIcon className={classes.headerIcon} />
          </Box>
          <Box className={classes.miniCardContent}>
            <Typography className={classes.miniCardValue}>
              {coveragePercent}%
            </Typography>
            <Tooltip
              title={`${totalWithCoords} de ${totalContacts} contatos com coordenadas`}
              arrow
            >
              <Typography variant="caption" className={classes.miniCardSubtext}>
                Contatos geolocalizados
              </Typography>
            </Tooltip>
          </Box>
        </Box>
      </Grid>

      <Grid item xs={6} sm={4} md={3}>
        <Box className={classes.miniCard}>
          <Box
            className={classes.miniCardHeader}
            style={{ backgroundColor: theme.palette.info.main }}
          >
            <Typography variant="body2">Bairros</Typography>
            <PeopleIcon className={classes.headerIcon} />
          </Box>
          <Box className={classes.miniCardContent}>
            <Typography className={classes.miniCardValue}>
              {totalNeighborhoods}
            </Typography>
            <Tooltip title="Total de bairros com contatos" arrow>
              <Typography variant="caption" className={classes.miniCardSubtext}>
                Com contatos
              </Typography>
            </Tooltip>
          </Box>
        </Box>
      </Grid>

      <Grid item xs={6} sm={4} md={3}>
        <Box className={classes.miniCard}>
          <Box
            className={classes.miniCardHeader}
            style={{ backgroundColor: theme.palette.warning.main }}
          >
            <Typography variant="body2">Principal Bairro</Typography>
            <RoomIcon className={classes.headerIcon} />
          </Box>
          <Box className={classes.miniCardContent}>
            <Typography className={classes.miniCardValue}>
              {topNeighborhood ? topNeighborhood.count : 0}
            </Typography>
            <Tooltip
              title={
                topNeighborhood
                  ? `Bairro: ${topNeighborhood.neighborhood}`
                  : "Nenhum bairro encontrado"
              }
              arrow
            >
              <Typography
                variant="caption"
                className={classes.miniCardSubtext}
                noWrap
              >
                {topNeighborhood
                  ? topNeighborhood.neighborhood
                  : "N/A"}
              </Typography>
            </Tooltip>
          </Box>
        </Box>
      </Grid>
    </Grid>
  );
};

export default React.memo(GeoKPICards);
