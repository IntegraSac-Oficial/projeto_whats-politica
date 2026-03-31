import React from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Box, Typography } from "@material-ui/core";
import EventBusyIcon from "@material-ui/icons/EventBusy";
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
    marginBottom: theme.spacing(2),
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
  },
}));

const PriorityAttendanceCard = ({ title = i18n.t("dashboardHome.priority.title"), data = [] }) => {
  const classes = useStyles();

  return (
    <Box className={classes.card}>
      <Typography className={classes.title}>{title}</Typography>
      {data.length === 0 ? (
        <Box className={classes.emptyState}>
          <EventBusyIcon className={classes.emptyIcon} />
          <Typography className={classes.emptyText}>
            {i18n.t("dashboardHome.priority.noData")}
          </Typography>
        </Box>
      ) : null}
    </Box>
  );
};

export default React.memo(PriorityAttendanceCard);
