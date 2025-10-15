import React from "react";
import { makeStyles } from "@material-ui/core";
import { format, parseISO } from "date-fns";
import MarkdownWrapper from "../../MarkdownWrapper";
import applyMessageVariables from "../../../utils/applyMessageVariables";
import clsx from "clsx";

const useStyles = makeStyles((theme) => ({
  messagePrivate: {
    marginTop: 2,
    minWidth: 100,
    maxWidth: 600,
    height: "auto",
    display: "block",
    position: "relative",
    whiteSpace: "pre-wrap",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(255, 248, 220, 0.85)"
        : "rgba(63, 62, 54, 0.85)",
    color: theme.mode === "light" ? "#303030" : "#ffffff",
    borderRadius: 12,
    paddingLeft: 10,
    paddingRight: 10,
    paddingTop: 8,
    paddingBottom: 5,
    boxShadow:
      theme.mode === "light"
        ? "0 4px 15px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.7)"
        : "0 4px 15px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
    border:
      theme.mode === "light"
        ? "1px dashed rgba(212, 179, 53, 0.7)"
        : "1px dashed rgba(150, 139, 77, 0.7)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    "&:hover #messageActionsButton": {
      display: "flex",
      position: "absolute",
      top: 0,
      right: 0,
    },
    "&.first-in-sequence": {
      "&.messagePrivateLeft": {
        borderRadius: "0 12px 12px 12px",
      },
      "&.messagePrivateRight": {
        borderRadius: "12px 0 12px 12px",
      },
    },
  },

  messagePrivateLeft: {
    marginRight: 20,
    alignSelf: "flex-start",
  },

  messagePrivateRight: {
    marginLeft: 20,
    alignSelf: "flex-end",
  },

  textContentItem: {
    overflowWrap: "break-word",
    wordBreak: "break-word",
    padding: "3px 3px 16px 3px",
    fontSize: "0.93rem",
    lineHeight: "1.4",
  },

  timestamp: {
    fontSize: 11,
    position: "absolute",
    bottom: 2,
    right: 5,
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.45)"
        : "rgba(255, 255, 255, 0.6)",
    display: "flex",
    alignItems: "center",
    gap: 2,
  },

  blockQuote: {
    backgroundColor:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.05)"
        : "rgba(255, 255, 255, 0.1)",
    borderLeft: `4px solid ${theme.palette.primary.main}`,
    padding: "8px 12px",
    margin: "8px 0",
    borderRadius: "0 4px 4px 0",
    fontStyle: "italic",
    display: "block",
    overflow: "hidden",
    wordBreak: "break-word",
  },
}));

const PrivateMessage = ({
  message,
  renderMessageAck,
  className,
  messageActions,
}) => {
  const classes = useStyles();

  if (!message.isPrivate) {
    return null;
  }

  const processMessageText = (text) => {
    if (!text) return null;

    let safeText = text;
    try {
      safeText = applyMessageVariables(text, { message });
    } catch (e) {
      // ignore
    }

    const lines = safeText.split("\n");
    return lines.map((line, idx) => {
      if (line.startsWith("> ")) {
        return (
          <div key={`quote-${idx}`} className={classes.blockQuote}>
            {line.substring(2)}
          </div>
        );
      }
      return (
        <span key={`line-${idx}`}>
          <MarkdownWrapper>{line}</MarkdownWrapper>
          <br />
        </span>
      );
    });
  };

  const messageActionsWithId = React.cloneElement(messageActions, {
    id: "messageActionsButton",
  });

  return (
    <div
      className={clsx(
        classes.messagePrivate,
        message.fromMe
          ? classes.messagePrivateRight
          : classes.messagePrivateLeft,
        className,
        className && className.includes("first-in-sequence")
          ? "first-in-sequence"
          : "",
        message.fromMe ? "messagePrivateRight" : "messagePrivateLeft"
      )}
    >
      {messageActionsWithId}
      <div className={classes.textContentItem}>
        {processMessageText(message.body)}
        <span className={classes.timestamp}>
          {message.isEdited
            ? "Editada " + format(parseISO(message.createdAt), "HH:mm")
            : format(parseISO(message.createdAt), "HH:mm")}
          {message.fromMe && renderMessageAck && renderMessageAck(message)}
        </span>
      </div>
    </div>
  );
};

export default PrivateMessage;
