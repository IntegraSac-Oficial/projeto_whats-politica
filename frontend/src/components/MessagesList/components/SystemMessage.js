import React from "react";
import { makeStyles } from "@material-ui/core";
import { format, parseISO } from "date-fns";
import { ExpandMore } from "@material-ui/icons";
import { IconButton } from "@material-ui/core";

const useStyles = makeStyles((theme) => ({
  messageCenter: {
    marginTop: 5,
    alignItems: "center",
    verticalAlign: "center",
    alignContent: "center",
    backgroundColor: theme.mode === "light"
      ? "rgba(225, 245, 254, 0.85)"
      : "rgba(18, 28, 33, 0.8)",
    fontSize: "12px",
    minWidth: 100,
    maxWidth: 270,
    color: theme.mode === "light" ? "#272727" : "#e9edef",
    borderRadius: 12,
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 8,
    paddingBottom: 8,
    boxShadow: theme.mode === "light"
      ? "0 4px 10px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.7)"
      : "0 4px 10px rgba(0, 0, 0, 0.2), 0 1px 2px rgba(0, 0, 0, 0.1), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border: theme.mode === "light"
      ? "1px solid rgba(255, 255, 255, 0.4)"
      : "1px solid rgba(255, 255, 255, 0.08)",
    alignSelf: "center",
    position: "relative",
  },

  messageActionsButton: {
    position: "absolute",
    right: 0,
    top: 0,
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.4)"
        : "rgba(255, 255, 255, 0.4)",
    padding: 4,
    backgroundColor: "transparent",
    borderRadius: 12,
    zIndex: 10,
    "&:hover": {
      backgroundColor:
        theme.mode === "light"
          ? "rgba(0, 0, 0, 0.05)"
          : "rgba(255, 255, 255, 0.1)",
      color:
        theme.mode === "light"
          ? "rgba(0, 0, 0, 0.7)"
          : "rgba(255, 255, 255, 0.7)",
    },
    display: "none",
  },
}));

const SystemMessage = ({ message, onOptionsMenuOpen, isGroup }) => {
  const classes = useStyles();

  // Mensagem de chamada perdida
  if (message.mediaType === "call_log") {
    return (
      <div className={classes.messageCenter}>
        <IconButton
          variant="contained"
          size="small"
          id="messageActionsButton"
          disabled={message.isDeleted}
          className={classes.messageActionsButton}
          onClick={(e) => onOptionsMenuOpen(e, message)}
        >
          <ExpandMore fontSize="small" />
        </IconButton>
        {isGroup && (
          <span className={classes.messageContactName}>
            {message.contact?.name}
          </span>
        )}
        <div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 17"
            width="20"
            height="17"
          >
            <path
              fill="#df3333"
              d="M18.2 12.1c-1.5-1.8-5-2.7-8.2-2.7s-6.7 1-8.2 2.7c-.7.8-.3 2.3.2 2.8.2.2.3.3.5.3 1.4 0 3.6-.7 3.6-.7.5-.2.8-.5.8-1v-1.3c.7-1.2 5.4-1.2 6.4-.1l.1.1v1.3c0 .2.1.4.2.6.1.2.3.3.5.4 0 0 2.2.7 3.6.7.2 0 1.4-2 .5-3.1zM5.4 3.2l4.7 4.6 5.8-5.7-.9-.8L10.1 6 6.4 2.3h2.5V1H4.1v4.8h1.3V3.2z"
            ></path>
          </svg>{" "}
          <span>
            Chamada perdida {format(parseISO(message.createdAt), "HH:mm")}
          </span>
        </div>
      </div>
    );
  }

  return null;
};

export default SystemMessage; 