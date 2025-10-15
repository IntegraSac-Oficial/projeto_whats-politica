import React, { useContext } from "react";
import {
  makeStyles,
  Paper,
  Typography,
  IconButton,
  Button,
} from "@material-ui/core";
import { Close } from "@material-ui/icons";
import ReplyIcon from "@material-ui/icons/Reply";
import { ForwardMessageContext } from "../../context/ForwarMessage/ForwardMessageContext";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  forwardBar: {
    position: "relative",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: theme.spacing(0, 2),
    backgroundColor: theme.palette.background.dark,
    borderRadius: "20px",
    minHeight: "48px",
    zIndex: 10,
  },
  messageCount: {
    display: "flex",
    alignItems: "center",
    "& h6": {
      fontWeight: 500,
      marginRight: theme.spacing(1),
      color: theme.palette.text.primary,
    },
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  forwardButton: {
    color: theme.palette.primary.main,
    padding: 8,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },
  mirroredIcon: {
    transform: "scaleY(-1) rotate(180deg)",
  },
  closeButton: {
    color: theme.palette.text.secondary,
    padding: 8,
  },
  forwardBarContainer: {
    background: theme.palette.background.default,
    width: "100%",
    display: "flex",
    padding: "7px",
    alignItems: "center",
    minHeight: 48,
  },
}));

const ForwardMessageBar = () => {
  const classes = useStyles();
  const {
    showSelectMessageCheckbox,
    setShowSelectMessageCheckbox,
    selectedMessages,
    setForwardMessageModalOpen,
  } = useContext(ForwardMessageContext);

  const handleClose = () => {
    setShowSelectMessageCheckbox(false);
  };

  const handleForward = () => {
    if (selectedMessages.length > 0) {
      setForwardMessageModalOpen(true);
    }
  };

  if (!showSelectMessageCheckbox) {
    return null;
  }

  return (
    <div className={classes.forwardBarContainer}>
      <Paper className={classes.forwardBar} elevation={0}>
        <div className={classes.messageCount}>
          <Typography variant="subtitle1">
            {selectedMessages.length > 0
              ? `${selectedMessages.length} ${i18n.t(
                  "forwardMessageBar.messagesSelected"
                )}`
              : i18n.t("forwardMessageBar.selectMessages")}
          </Typography>
        </div>
        <div className={classes.actions}>
          <IconButton
            className={classes.forwardButton}
            onClick={handleForward}
            size="small"
            disabled={selectedMessages.length === 0}
          >
            <ReplyIcon className={classes.mirroredIcon} />
          </IconButton>
          <IconButton
            className={classes.closeButton}
            onClick={handleClose}
            size="small"
          >
            <Close />
          </IconButton>
        </div>
      </Paper>
    </div>
  );
};

export default ForwardMessageBar;
