import React from "react";
import { makeStyles } from "@material-ui/core/styles";
import { Grid, Box, Typography, Chip } from "@material-ui/core";
import PeopleIcon from "@material-ui/icons/People";
import HeadsetMicIcon from "@material-ui/icons/HeadsetMic";
import AssignmentIcon from "@material-ui/icons/Assignment";
import TrendingUpIcon from "@material-ui/icons/TrendingUp";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: 12,
    padding: theme.spacing(2),
    border: `1px solid ${theme.palette.divider}`,
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    transition: "box-shadow 0.2s",
    "&:hover": {
      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
    },
  },
  topRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: theme.spacing(0.5),
  },
  label: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    fontWeight: 500,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: "1.1rem",
    color: "#fff",
  },
  value: {
    fontSize: "1.8rem",
    fontWeight: 700,
    color: theme.palette.text.primary,
    lineHeight: 1.2,
  },
  subtitle: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    marginTop: 2,
  },
  changeChip: {
    height: 20,
    fontSize: "0.65rem",
    fontWeight: 600,
    marginTop: theme.spacing(0.5),
  },
}));

const KPICards = ({ counters = {}, extendedMetrics }) => {
  const classes = useStyles();

  const cards = [
    {
      label: i18n.t("dashboardHome.kpi.totalContacts"),
      value: counters.contacts || 0,
      subtitle: `${counters.leads || 0} ${i18n.t("dashboardHome.kpi.newThisMonth")}`,
      change: counters.contactsChange || 0,
      color: "#4254cb",
      Icon: PeopleIcon,
    },
    {
      label: i18n.t("dashboardHome.kpi.attendances"),
      value: counters.supportFinished || 0,
      subtitle: `${counters.supportPending || 0} ${i18n.t("dashboardHome.kpi.pending")}`,
      change: counters.ticketsChange || 0,
      changeLabel: i18n.t("dashboardHome.kpi.completedThisMonth"),
      color: "#06c270",
      Icon: HeadsetMicIcon,
    },
    {
      label: i18n.t("dashboardHome.kpi.propositions"),
      value: extendedMetrics?.propositions || 0,
      subtitle: `${extendedMetrics?.openPropositions || 0} ${i18n.t("dashboardHome.kpi.open")}`,
      change: extendedMetrics?.propositionsChange || 0,
      changeLabel: i18n.t("dashboardHome.kpi.resolvedThisMonth"),
      color: "#03a9f4",
      Icon: AssignmentIcon,
    },
    {
      label: i18n.t("dashboardHome.kpi.conversionRate"),
      value: extendedMetrics?.conversionRate || counters.pipelineStages || 0,
      subtitle: `${extendedMetrics?.pipelineStages || 0} ${i18n.t("dashboardHome.kpi.stages")}`,
      change: extendedMetrics?.conversionChange || 0,
      changeLabel: i18n.t("dashboardHome.kpi.ofPipeline"),
      color: "#7c4dff",
      Icon: TrendingUpIcon,
      isPercentage: false,
    },
  ];

  const getChangeColor = (val) => (val >= 0 ? "#06c270" : "#e53935");
  const getChangeBg = (val) => (val >= 0 ? "#e8f5e9" : "#ffebee");

  return (
    <Grid container spacing={2}>
      {cards.map((card, idx) => (
        <Grid item xs={6} sm={6} md={3} key={idx}>
          <Box className={classes.card}>
            <Box className={classes.topRow}>
              <Typography className={classes.label}>{card.label}</Typography>
              <Box className={classes.iconBox} style={{ backgroundColor: card.color }}>
                <card.Icon className={classes.icon} />
              </Box>
            </Box>
            <Typography className={classes.value}>{card.value}</Typography>
            <Typography className={classes.subtitle}>{card.subtitle}</Typography>
            <Chip
              size="small"
              label={`${card.change >= 0 ? "+" : ""}${card.change}% ${card.changeLabel || i18n.t("dashboardHome.kpi.vsLastMonth")}`}
              className={classes.changeChip}
              style={{
                backgroundColor: getChangeBg(card.change),
                color: getChangeColor(card.change),
              }}
            />
          </Box>
        </Grid>
      ))}
    </Grid>
  );
};

export default React.memo(KPICards);
