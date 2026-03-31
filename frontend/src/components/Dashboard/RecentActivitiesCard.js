import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Box, Typography, List, ListItem, ListItemText } from "@material-ui/core";
import HistoryIcon from "@material-ui/icons/History";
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
  title: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
    marginBottom: theme.spacing(1.5),
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(3),
  },
  emptyIcon: {
    fontSize: "2.5rem",
    color: theme.palette.text.disabled,
    marginBottom: theme.spacing(1),
  },
  emptyText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: "0.75rem",
    color: theme.palette.text.disabled,
    textAlign: "center",
    marginTop: theme.spacing(0.5),
  },
}));

const RecentActivitiesCard = () => {
  const classes = useStyles();
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const { data } = await api.get("/dashboard/recent-activities");
        setActivities(Array.isArray(data) ? data.slice(0, 5) : []);
      } catch {
        setActivities([]);
      }
    };
    fetchActivities();
  }, []);

  return (
    <Box className={classes.card}>
      <Typography className={classes.title}>{i18n.t("dashboardHome.activities.title")}</Typography>
      {activities.length === 0 ? (
        <Box className={classes.emptyState}>
          <HistoryIcon className={classes.emptyIcon} />
          <Typography className={classes.emptyText}>
            {i18n.t("dashboardHome.activities.noRecent")}
          </Typography>
          <Typography className={classes.emptySubtext}>
            {i18n.t("dashboardHome.activities.hint")}
          </Typography>
        </Box>
      ) : (
        <List dense disablePadding>
          {activities.map((a, i) => (
            <ListItem key={i} disableGutters>
              <ListItemText
                primary={a.description || a.title}
                secondary={a.createdAt ? new Date(a.createdAt).toLocaleString("pt-BR") : ""}
                primaryTypographyProps={{ variant: "body2" }}
                secondaryTypographyProps={{ variant: "caption" }}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default React.memo(RecentActivitiesCard);
