import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Box, Typography, Avatar, List, ListItem,
  ListItemAvatar, ListItemText, Chip,
} from "@material-ui/core";
import CakeIcon from "@material-ui/icons/Cake";
import api from "../../services/api";
import { format } from "date-fns";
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
    color: "#e91e63",
    fontSize: "1.2rem",
  },
  title: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
  },
  countChip: {
    height: 22,
    fontSize: "0.7rem",
    fontWeight: 600,
    backgroundColor: "#fce4ec",
    color: "#c62828",
  },
  subtitle: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(1),
  },
  avatar: {
    width: 32,
    height: 32,
    fontSize: "0.8rem",
    fontWeight: 600,
  },
  listItem: {
    padding: theme.spacing(0.5, 0),
  },
  dateText: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
  },
  emptyText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
    padding: theme.spacing(2),
  },
}));

const AVATAR_COLORS = ["#4254cb", "#e91e63", "#ff9800", "#4caf50", "#9c27b0"];

const BirthdaysCard = () => {
  const classes = useStyles();
  const [birthdays, setBirthdays] = useState([]);

  useEffect(() => {
    const fetchBirthdays = async () => {
      try {
        const { data } = await api.get("/contacts/birthdays", {
          params: { days: 7 },
        });
        setBirthdays(Array.isArray(data) ? data.slice(0, 5) : []);
      } catch {
        setBirthdays([]);
      }
    };
    fetchBirthdays();
  }, []);

  return (
    <Box className={classes.card}>
      <Box className={classes.header}>
        <Box className={classes.titleRow}>
          <CakeIcon className={classes.icon} />
          <Typography className={classes.title}>{i18n.t("dashboardHome.birthdays.title")}</Typography>
        </Box>
        <Chip size="small" label={birthdays.length} className={classes.countChip} />
      </Box>
      <Typography className={classes.subtitle}>{i18n.t("dashboardHome.birthdays.next7days")}</Typography>
      {birthdays.length === 0 ? (
        <Typography className={classes.emptyText}>
          {i18n.t("dashboardHome.birthdays.noUpcoming")}
        </Typography>
      ) : (
        <List dense disablePadding>
          {birthdays.map((contact, i) => (
            <ListItem key={contact.id || i} className={classes.listItem} disableGutters>
              <ListItemAvatar>
                <Avatar
                  className={classes.avatar}
                  style={{ backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                >
                  {(contact.name || "?").charAt(0).toUpperCase()}
                  {(contact.name || "").split(" ")[1]?.charAt(0)?.toUpperCase() || ""}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={contact.name}
                primaryTypographyProps={{ variant: "body2", style: { fontWeight: 500 } }}
              />
              <Typography className={classes.dateText}>
                {contact.birthday
                  ? format(new Date(contact.birthday), "dd/MM")
                  : ""}
              </Typography>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default React.memo(BirthdaysCard);
