import React, { useMemo } from "react";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import { Box, Typography } from "@material-ui/core";
import StarIcon from "@material-ui/icons/Star";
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
    alignItems: "center",
    gap: theme.spacing(0.5),
    marginBottom: theme.spacing(1.5),
  },
  icon: {
    color: theme.palette.warning.main,
    fontSize: "1.2rem",
  },
  title: {
    fontSize: "0.95rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
  },
  row: {
    display: "flex",
    alignItems: "center",
    marginBottom: theme.spacing(1),
  },
  label: {
    fontSize: "0.8rem",
    color: theme.palette.text.primary,
    minWidth: 80,
  },
  barContainer: {
    flex: 1,
    height: 10,
    backgroundColor: theme.palette.type === "dark" ? "rgba(255,255,255,0.08)" : "#f0f0f0",
    borderRadius: 5,
    marginLeft: theme.spacing(1),
    marginRight: theme.spacing(1),
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    borderRadius: 5,
    transition: "width 0.5s ease",
  },
  value: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    minWidth: 55,
    textAlign: "right",
  },
  emptyText: {
    fontSize: "0.85rem",
    color: theme.palette.text.secondary,
    textAlign: "center",
    padding: theme.spacing(3),
  },
}));

const ORIGIN_COLORS = ["#25d366", "#42a5f5", "#ffa726", "#ab47bc", "#ef5350", "#26c6da"];

const ContactsByOriginCard = ({ channelData = [] }) => {
  const classes = useStyles();

  const data = useMemo(() => {
    if (!channelData || channelData.length === 0) return [];
    const total = channelData.reduce((sum, c) => sum + (c.count || 0), 0);
    return channelData.map((c, i) => ({
      label: c.channel || i18n.t("dashboardHome.origin.other"),
      count: c.count || 0,
      percent: total > 0 ? Math.round((c.count / total) * 100) : 0,
      color: ORIGIN_COLORS[i % ORIGIN_COLORS.length],
    }));
  }, [channelData]);

  return (
    <Box className={classes.card}>
      <Box className={classes.header}>
        <StarIcon className={classes.icon} />
        <Typography className={classes.title}>{i18n.t("dashboardHome.origin.title")}</Typography>
      </Box>
      {data.length === 0 ? (
        <Typography className={classes.emptyText}>{i18n.t("dashboardHome.origin.noData")}</Typography>
      ) : (
        data.map((item, i) => (
          <Box key={i} className={classes.row}>
            <Typography className={classes.label}>{item.label}</Typography>
            <Box className={classes.barContainer}>
              <Box
                className={classes.bar}
                style={{ width: `${item.percent}%`, backgroundColor: item.color }}
              />
            </Box>
            <Typography className={classes.value}>
              {item.count} ({item.percent}%)
            </Typography>
          </Box>
        ))
      )}
    </Box>
  );
};

export default React.memo(ContactsByOriginCard);
