import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Box, Typography, List, ListItem, ListItemText } from "@material-ui/core";
import WarningIcon from "@material-ui/icons/Warning";
import ScheduleIcon from "@material-ui/icons/Schedule";
import EventBusyIcon from "@material-ui/icons/EventBusy";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    border: `1px solid ${theme.palette.divider}`,
    height: "100%",
    overflow: "hidden",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing(1.5, 2),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.5),
  },
  title: {
    fontSize: "0.85rem",
    fontWeight: 600,
  },
  count: {
    fontSize: "0.85rem",
    fontWeight: 700,
  },
  body: {
    padding: theme.spacing(2),
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 100,
  },
  emptyIcon: {
    fontSize: "2rem",
    color: theme.palette.text.disabled,
    marginBottom: theme.spacing(0.5),
  },
  emptyText: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
  },
  listItem: {
    padding: theme.spacing(0.5, 0),
    borderBottom: `1px solid ${theme.palette.divider}`,
    "&:last-child": { borderBottom: "none" },
  },
}));

const UrgentItemsCard = ({ type = "urgent" }) => {
  const classes = useStyles();
  const [items, setItems] = useState([]);

  const isUrgent = type === "urgent";
  const color = isUrgent ? "#e53935" : "#1565c0";
  const Icon = isUrgent ? WarningIcon : ScheduleIcon;
  const title = isUrgent ? i18n.t("dashboardHome.urgent.title") : i18n.t("dashboardHome.today.title");
  const emptyMsg = isUrgent ? i18n.t("dashboardHome.urgent.noItems") : i18n.t("dashboardHome.today.noItems");

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const endpoint = isUrgent ? "/tickets/urgent" : "/tickets/today";
        const { data } = await api.get(endpoint);
        setItems(Array.isArray(data) ? data.slice(0, 5) : []);
      } catch {
        setItems([]);
      }
    };
    fetchItems();
  }, [isUrgent]);

  return (
    <Box className={classes.card}>
      <Box className={classes.header} style={{ backgroundColor: `${color}08` }}>
        <Box className={classes.titleRow}>
          <Icon style={{ color, fontSize: "1rem" }} />
          <Typography className={classes.title} style={{ color }}>{title}</Typography>
        </Box>
        <Typography className={classes.count} style={{ color }}>{items.length}</Typography>
      </Box>
      <Box className={classes.body}>
        {items.length === 0 ? (
          <>
            <EventBusyIcon className={classes.emptyIcon} />
            <Typography className={classes.emptyText}>{emptyMsg}</Typography>
          </>
        ) : (
          <List dense disablePadding style={{ width: "100%" }}>
            {items.map((item, i) => (
              <ListItem key={i} className={classes.listItem} disableGutters>
                <ListItemText
                  primary={item.contact?.name || `Ticket #${item.id}`}
                  secondary={item.lastMessage || ""}
                  primaryTypographyProps={{ variant: "body2", noWrap: true }}
                  secondaryTypographyProps={{ variant: "caption", noWrap: true }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Box>
    </Box>
  );
};

export default React.memo(UrgentItemsCard);
