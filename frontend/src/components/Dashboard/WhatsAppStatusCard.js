import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Box, Typography, Chip } from "@material-ui/core";
import WhatsAppIcon from "@material-ui/icons/WhatsApp";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    padding: theme.spacing(2),
    border: `1px solid ${theme.palette.divider}`,
    height: "100%",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(1.5),
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  waIcon: {
    color: "#25d366",
    fontSize: "1.3rem",
  },
  title: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
  },
  openLink: {
    fontSize: "0.75rem",
    color: theme.palette.primary.main,
    cursor: "pointer",
    fontWeight: 500,
    "&:hover": { textDecoration: "underline" },
  },
  statsRow: {
    display: "flex",
    justifyContent: "space-around",
    textAlign: "center",
  },
  statItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  statValue: {
    fontSize: "1.5rem",
    fontWeight: 700,
    color: theme.palette.text.primary,
  },
  statLabel: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
  },
}));

const WhatsAppStatusCard = ({ counters = {} }) => {
  const classes = useStyles();

  const activeConversations = counters.supportHappening || 0;
  const unread = counters.supportPending || 0;
  const totalConversations = (counters.supportHappening || 0) + (counters.supportFinished || 0);

  return (
    <Box className={classes.card}>
      <Box className={classes.header}>
        <Box className={classes.titleRow}>
          <WhatsAppIcon className={classes.waIcon} />
          <Typography className={classes.title}>WhatsApp</Typography>
        </Box>
        <Typography className={classes.openLink}>{i18n.t("dashboardHome.whatsapp.open")}</Typography>
      </Box>
      <Box className={classes.statsRow}>
        <Box className={classes.statItem}>
          <Typography className={classes.statValue}>{activeConversations}</Typography>
          <Typography className={classes.statLabel}>{i18n.t("dashboardHome.whatsapp.activeConversations")}</Typography>
        </Box>
        <Box className={classes.statItem}>
          <Typography className={classes.statValue}>{unread}</Typography>
          <Typography className={classes.statLabel}>{i18n.t("dashboardHome.whatsapp.unread")}</Typography>
        </Box>
        <Box className={classes.statItem}>
          <Typography className={classes.statValue}>{totalConversations}</Typography>
          <Typography className={classes.statLabel}>{i18n.t("dashboardHome.whatsapp.totalConversations")}</Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default React.memo(WhatsAppStatusCard);
