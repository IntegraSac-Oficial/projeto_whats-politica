import React, { useMemo } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Box, Typography, Chip } from "@material-ui/core";
import WbSunnyIcon from "@material-ui/icons/WbSunny";
import NightsStayIcon from "@material-ui/icons/NightsStay";
import Brightness3Icon from "@material-ui/icons/Brightness3";
import { format } from "date-fns";
import { ptBR, enUS, es } from "date-fns/locale";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  root: {
    marginBottom: theme.spacing(2),
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greetingRow: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  greetingIcon: {
    fontSize: "1.5rem",
    color: theme.palette.warning.main,
  },
  greetingText: {
    fontSize: "1.5rem",
    fontWeight: 700,
    color: theme.palette.text.primary,
  },
  dateText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    marginTop: 2,
  },
  rightSection: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: theme.spacing(0.5),
  },
  cabinetLink: {
    fontSize: "0.8rem",
    color: theme.palette.primary.main,
    cursor: "pointer",
    "&:hover": { textDecoration: "underline" },
  },
  statusChip: {
    height: 22,
    fontSize: "0.7rem",
  },
}));

const GreetingHeader = ({ userName, connectionStatus }) => {
  const classes = useStyles();

  const localeMap = { pt: ptBR, en: enUS, es: es };
  const currentLocale = localeMap[i18n.language] || ptBR;

  const { greeting, Icon } = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return { greeting: i18n.t("dashboardHome.greeting.morning"), Icon: WbSunnyIcon };
    if (hour >= 12 && hour < 18) return { greeting: i18n.t("dashboardHome.greeting.afternoon"), Icon: WbSunnyIcon };
    if (hour >= 18 && hour < 24) return { greeting: i18n.t("dashboardHome.greeting.evening"), Icon: NightsStayIcon };
    return { greeting: i18n.t("dashboardHome.greeting.dawn"), Icon: Brightness3Icon };
  }, []);

  const dateStr = useMemo(() => {
    const now = new Date();
    return format(now, i18n.t("dashboardHome.greeting.dateFormat"), { locale: currentLocale })
      .replace(/^\w/, (c) => c.toUpperCase());
  }, [currentLocale]);

  return (
    <Box className={classes.root}>
      <Box>
        <Box className={classes.greetingRow}>
          <Icon className={classes.greetingIcon} />
          <Typography className={classes.greetingText}>{greeting}</Typography>
        </Box>
        <Typography className={classes.dateText}>{dateStr}</Typography>
      </Box>
      <Box className={classes.rightSection}>
        <Chip
          size="small"
          label={connectionStatus === "connected" ? i18n.t("dashboardHome.greeting.realtimeActive") : i18n.t("dashboardHome.greeting.disconnected")}
          className={classes.statusChip}
          style={{
            backgroundColor: connectionStatus === "connected" ? "#e8f5e9" : "#ffebee",
            color: connectionStatus === "connected" ? "#2e7d32" : "#c62828",
          }}
        />
      </Box>
    </Box>
  );
};

export default React.memo(GreetingHeader);
