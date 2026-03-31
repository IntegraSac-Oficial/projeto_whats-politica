import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Box, Typography, List, ListItem, ListItemText } from "@material-ui/core";
import EventIcon from "@material-ui/icons/Event";
import EventBusyIcon from "@material-ui/icons/EventBusy";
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
    marginBottom: theme.spacing(1),
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  icon: {
    color: theme.palette.primary.main,
    fontSize: "1.2rem",
  },
  title: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
  },
  link: {
    fontSize: "0.75rem",
    color: theme.palette.primary.main,
    cursor: "pointer",
    fontWeight: 500,
    "&:hover": { textDecoration: "underline" },
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(3),
    color: theme.palette.text.secondary,
  },
  emptyIcon: {
    fontSize: "2.5rem",
    color: theme.palette.text.disabled,
    marginBottom: theme.spacing(1),
  },
  emptyText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
  },
  listItem: {
    padding: theme.spacing(0.5, 0),
    borderBottom: `1px solid ${theme.palette.divider}`,
    "&:last-child": { borderBottom: "none" },
  },
}));

const TodayAgendaCard = () => {
  const classes = useStyles();
  const [schedules, setSchedules] = useState([]);

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const { data } = await api.get("/schedules", {
          params: { date: new Date().toISOString().split("T")[0] },
        });
        setSchedules(Array.isArray(data) ? data.slice(0, 5) : []);
      } catch {
        setSchedules([]);
      }
    };
    fetchSchedules();
  }, []);

  return (
    <Box className={classes.card}>
      <Box className={classes.header}>
        <Box className={classes.titleRow}>
          <EventIcon className={classes.icon} />
          <Typography className={classes.title}>{i18n.t("dashboardHome.agenda.title")}</Typography>
        </Box>
        <Typography className={classes.link}>{i18n.t("dashboardHome.agenda.viewFull")}</Typography>
      </Box>
      {schedules.length === 0 ? (
        <Box className={classes.emptyState}>
          <EventBusyIcon className={classes.emptyIcon} />
          <Typography className={classes.emptyText}>
            {i18n.t("dashboardHome.agenda.noAppointments")}
          </Typography>
        </Box>
      ) : (
        <List dense disablePadding>
          {schedules.map((s, i) => (
            <ListItem key={i} className={classes.listItem} disableGutters>
              <ListItemText
                primary={s.body || s.title || i18n.t("dashboardHome.agenda.appointment")}
                secondary={s.sendAt ? new Date(s.sendAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
                primaryTypographyProps={{ variant: "body2", noWrap: true }}
                secondaryTypographyProps={{ variant: "caption" }}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default React.memo(TodayAgendaCard);
