import React from "react";
import { makeStyles } from "@material-ui/core";
import { format, parseISO } from "date-fns";
import { i18n } from "../../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  dailyTimestamp: {
    alignItems: "center",
    textAlign: "center",
    alignSelf: "center",
    padding: "6px 12px",
    backgroundColor: theme.mode === "light"
      ? "rgba(225, 245, 254, 0.85)"
      : "rgba(18, 28, 33, 0.8)",
    margin: "10px",
    borderRadius: "12px",
    boxShadow: theme.mode === "light"
      ? "0 4px 10px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.7)"
      : "0 4px 10px rgba(0, 0, 0, 0.2), 0 1px 2px rgba(0, 0, 0, 0.1), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border: theme.mode === "light"
      ? "1px solid rgba(255, 255, 255, 0.4)"
      : "1px solid rgba(255, 255, 255, 0.08)",
  },

  dailyTimestampText: {
    color: theme.mode === "light" ? "#616161" : "#e9edef",
    fontWeight: 500,
    fontSize: "0.75rem",
  },
}));

const DailyTimestamp = ({ date }) => {
  const classes = useStyles();
  const today = format(new Date(), "dd/MM/yyyy");
  const messageDate = format(parseISO(date), "dd/MM/yyyy");

  return (
    <span className={classes.dailyTimestamp}>
      <div className={classes.dailyTimestampText}>
        {today === messageDate
          ? i18n.t("messagesList.body.today").toUpperCase()
          : messageDate}
      </div>
    </span>
  );
};

export default DailyTimestamp; 