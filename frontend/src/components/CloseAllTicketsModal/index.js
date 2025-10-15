import React from "react";
import { Typography } from "@material-ui/core";
import { CheckCircle } from "@material-ui/icons";
import StandardModal from "../ui/StandardModal";
import { i18n } from "../../translate/i18n";
import { makeStyles } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  content: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  icon: {
    fontSize: 60,
    color: theme.palette.success.main,
    marginBottom: theme.spacing(2),
  },
  message: {
    textAlign: "center",
    fontSize: "1.1rem",
  },
}));

const CloseAllTicketsModal = ({ open, onClose, onConfirm }) => {
  const classes = useStyles();

  return (
    <StandardModal
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      title={i18n.t("tickets.inbox.closedAllTickets")}
      maxWidth="xs"
      titleIcon={<CheckCircle />}
      confirmationText={i18n.t("tickets.inbox.yes")}
      cancelText={i18n.t("tickets.inbox.no")}
    >
      <div className={classes.content}>
        <Typography variant="body1" className={classes.message}>
          {i18n.t("tickets.inbox.closedAllTickets")}
        </Typography>
      </div>
    </StandardModal>
  );
};

export default CloseAllTicketsModal;
