import React from "react";
import { makeStyles } from "@material-ui/core";
import { i18n } from "../../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  ticketSeparator: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    margin: "12px 0",
  },

  ticketSeparatorLine: {
    flex: 1,
    height: "1px",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.15)"
        : "rgba(255, 255, 255, 0.15)",
    backdropFilter: "blur(4px)",
    WebkitBackdropFilter: "blur(4px)",
  },

  ticketSeparatorText: {
    fontSize: "0.75rem",
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.6)"
        : "rgba(255, 255, 255, 0.6)",
    fontWeight: 500,
    whiteSpace: "nowrap",
    backgroundColor: theme.mode === "light"
      ? "rgba(225, 245, 254, 0.85)"
      : "rgba(18, 28, 33, 0.8)",
    borderRadius: "12px",
    padding: "4px 12px",
    boxShadow: theme.mode === "light"
      ? "0 2px 8px rgba(0, 0, 0, 0.04), 0 1px 1px rgba(0, 0, 0, 0.02)"
      : "0 2px 8px rgba(0, 0, 0, 0.12), 0 1px 1px rgba(0, 0, 0, 0.05)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border: theme.mode === "light"
      ? "1px solid rgba(255, 255, 255, 0.4)"
      : "1px solid rgba(255, 255, 255, 0.08)",
  },

  ticketSeparatorDot: {
    width: "4px",
    height: "4px",
    borderRadius: "50%",
    margin: "0 4px",
    backgroundColor: theme.palette.primary.main,
  },
}));

const TicketSeparator = ({ ticketId, queueName }) => {
  const classes = useStyles();

  return (
    <div className={classes.ticketSeparator}>
      <div className={classes.ticketSeparatorLine} />
      <div className={classes.ticketSeparatorText}>
        {queueName ? (
          <>
            #{i18n.t("ticketsList.called")} {ticketId} -{" "}
            <span className={classes.ticketSeparatorDot} />
            {queueName}
          </>
        ) : (
          <>
            #{i18n.t("ticketsList.called")} {ticketId} -{" "}
            <span className={classes.ticketSeparatorDot} />
            {i18n.t("ticketsList.noQueue")}
          </>
        )}
      </div>
      <div className={classes.ticketSeparatorLine} />
    </div>
  );
};

export default TicketSeparator; 