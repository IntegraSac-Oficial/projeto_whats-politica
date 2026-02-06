import React, {
  useContext,
  useState,
  useEffect,
  useReducer,
  useRef,
  useCallback,
} from "react";
import { isSameDay, parseISO, format } from "date-fns";
import clsx from "clsx";
import { isNil } from "lodash";
import { blue, green } from "@material-ui/core/colors";
import {
  CircularProgress,
  IconButton,
  makeStyles,
  Zoom,
  Tooltip,
  useTheme,
} from "@material-ui/core";

import {
  AccessTime,
  Done,
  DoneAll,
  ExpandMore,
  GetApp,
  Facebook,
  Instagram,
  Language,
  Reply,
  VerticalAlignBottom,
  VerticalAlignTop,
  SentimentSatisfiedAlt,
  Person,
} from "@material-ui/icons";

import MarkdownWrapper from "../MarkdownWrapper";
import applyMessageVariables from "../../utils/applyMessageVariables";
import VcardPreview from "./components/VcardPreview";
import LocationPreview from "../LocationPreview";
import ModalImageCors from "../ModalImageCors";
import ModalVideoCors from "../ModalVideoCors";
import MessageOptionsMenu from "../MessageOptionsMenu";
import MessageReactions from "../MessageReactions";
import YouTubePreview from "../YouTubePreview";
import FilePreview from "../FilePreview";
import StructuredMessage from "./components/StructuredMessage";
import PrivateMessage from "./components/PrivateMessage";
import SystemMessage from "./components/SystemMessage";
import DailyTimestamp from "./components/DailyTimestamp";
import TicketSeparator from "./components/TicketSeparator";
import QuotedMessage from "./components/QuotedMessage";

import { ReplyMessageContext } from "../../context/ReplyingMessage/ReplyingMessageContext";
import { ForwardMessageContext } from "../../context/ForwarMessage/ForwardMessageContext";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import { i18n } from "../../translate/i18n";
import SelectMessageCheckbox from "./SelectMessageCheckbox";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import { AuthContext } from "../../context/Auth/AuthContext";
import { EditMessageContext } from "../../context/EditingMessage/EditingMessageContext";
import { QueueSelectedContext } from "../../context/QueuesSelected/QueuesSelectedContext";
import AudioModal from "../AudioModal";
import { useParams, useHistory, useLocation } from "react-router-dom";
import { downloadResource } from "../../utils";
import { useToast } from "../../hooks/useToast";
import { KeyboardArrowUp, KeyboardArrowDown, Search as SearchIcon } from "@material-ui/icons";

const GROUP_FALLBACK_KEY = "__groupParticipantFallback";

const sanitizeDigits = (value = "") =>
  typeof value === "string" ? value.replace(/\D/g, "") : "";

const extractParticipantFallback = (message = {}) => {
  if (!message || typeof message !== "object") return null;

  const buildFromSource = (source) => {
    if (!source || typeof source !== "object") return null;

    const rawNumber = source.number || source.jid || "";
    const number = sanitizeDigits(rawNumber);
    const name =
      source.name ||
      (typeof rawNumber === "string" ? rawNumber.replace(/@.+$/, "") : "") ||
      number ||
      null;

    if (!name && !number) {
      return null;
    }

    return {
      name,
      number,
    };
  };

  const directFallback = buildFromSource(message.groupParticipantFallback);
  if (directFallback) return directFallback;

  if (message.dataJson) {
    try {
      const parsed = JSON.parse(message.dataJson);
      const serializedFallback = buildFromSource(parsed?.[GROUP_FALLBACK_KEY]);
      if (serializedFallback) {
        return serializedFallback;
      }
    } catch (err) {
      // ignore
    }
  }

  const participantNumber = sanitizeDigits(
    message.participant || message.remoteJid || ""
  );
  if (participantNumber) {
    return {
      name: participantNumber,
      number: participantNumber,
    };
  }

  return null;
};

const getContactWithFallback = (message = {}) => {
  const fallback = extractParticipantFallback(message);
  const contact = message?.contact;

  const name =
    (contact && contact.name) || fallback?.name || fallback?.number || null;
  const number =
    (contact && contact.number) || fallback?.number || contact?.number || null;

  if (!contact && !name && !number) {
    return null;
  }

  if (!contact) {
    return {
      id: null,
      name,
      number,
    };
  }

  return {
    ...contact,
    name: name ?? null,
    number: number ?? null,
  };
};

const useStyles = makeStyles((theme) => ({
  messagesListWrapper: {
    overflow: "hidden",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    width: "100%",
    minWidth: 300,
    minHeight: 200,
    background: "transparent",
  },

  messagesList: {
    background: "transparent",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    padding: "10px 10px 10px 10px",
    overflowY: "scroll",
    overflowX: "hidden",
    ...theme.scrollbarStyles,
  },
  dragElement: {
    background: "rgba(0, 0, 0, 0.5)",
    position: "absolute",
    width: "100%",
    height: "100%",
    zIndex: 999999,
    textAlign: "center",
    fontSize: "2em",
    color: "#fff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: "8px",
  },
  circleLoading: {
    color: blue[500],
    position: "absolute",
    opacity: "70%",
    top: 0,
    left: "50%",
    marginTop: 12,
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

  messageActionsContainer: {
    position: "absolute",
    right: 5,
    top: -15,
    display: "none",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(255, 255, 255, 0.9)"
        : "rgba(32, 44, 51, 0.9)",
    borderRadius: 18,
    padding: "2px 4px",
    boxShadow:
      theme.mode === "light"
        ? "0 4px 12px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05)"
        : "0 4px 12px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border:
      theme.mode === "light"
        ? "1px solid rgba(255, 255, 255, 0.7)"
        : "1px solid rgba(255, 255, 255, 0.1)",
    zIndex: 11,
    transform: "translateY(-50%)",
  },

  actionButton: {
    padding: 5,
    margin: "0 2px",
    color:
      theme.mode === "light"
        ? theme.palette.text.primary
        : theme.palette.text.secondary,
    backgroundColor: "transparent",
    borderRadius: "50%",
    transition: "all 0.2s ease",
    "&:hover": {
      backgroundColor:
        theme.mode === "light"
          ? "rgba(0, 0, 0, 0.04)"
          : "rgba(255, 255, 255, 0.1)",
      color:
        theme.mode === "light"
          ? theme.palette.primary.main
          : theme.palette.primary.light,
      transform: "translateY(-1px)",
      boxShadow:
        theme.mode === "light"
          ? "0 2px 5px rgba(0, 0, 0, 0.08)"
          : "0 2px 5px rgba(0, 0, 0, 0.2)",
    },
  },

  forwardIcon: {
    transform: "scaleY(-1) rotate(180deg)",
    fontSize: "18px",
    color:
      theme.mode === "light"
        ? theme.palette.primary.main
        : theme.palette.primary.light,
  },

  messageLeft: {
    marginRight: 20,
    marginTop: 2,
    minWidth: 100,
    maxWidth: 600,
    height: "auto",
    display: "block",
    position: "relative",
    paddingLeft: 5,
    paddingRight: 5,
    paddingTop: 5,
    paddingBottom: 0,
    "&:hover #messageActionsButton": {
      display: "flex",
      position: "absolute",
      top: 0,
      right: 0,
    },
    "&:hover $messageActionsContainer": {
      display: "flex",
    },
    whiteSpace: "pre-wrap",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(255, 255, 255, 0.85)"
        : "rgba(32, 44, 51, 0.85)",
    color: theme.mode === "light" ? "#303030" : "#ffffff",
    alignSelf: "flex-start",
    borderRadius: "12px",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    boxShadow:
      theme.mode === "light"
        ? "0 4px 15px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.7)"
        : "0 4px 15px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2), inset 0 0 0 1px rgba(255, 255, 255, 0.1)",
    border:
      theme.mode === "light"
        ? "1px solid rgba(255, 255, 255, 0.2)"
        : "1px solid rgba(255, 255, 255, 0.05)",
    "&.first-in-sequence": {
      borderRadius: "0 12px 12px 12px",
      "&.with-tail::before": {
        content: '""',
        position: "absolute",
        top: 0,
        left: -7,
        width: 0,
        height: 0,
        borderStyle: "solid",
        borderWidth: "0 10px 10px 0",
        borderColor:
          theme.mode === "light"
            ? `transparent rgba(255, 255, 255, 0.85) transparent transparent`
            : `transparent rgba(32, 44, 51, 0.85) transparent transparent`,
        transform: "translateY(0px) translateX(-1px) rotate(180deg)",
        zIndex: 0,
      },
    },
  },

  quotedContainerLeft: {
    width: "100%",
    maxWidth: "320px",
    marginBottom: "3px",
    padding: "4px",
    overflow: "hidden",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(240, 240, 240, 0.8)"
        : "rgba(29, 40, 47, 0.8)",
    borderRadius: "10px",
    display: "flex",
    borderLeft: "4px solid #388aff",
    backdropFilter: "blur(5px)",
    WebkitBackdropFilter: "blur(5px)",
    boxShadow:
      theme.mode === "light"
        ? "0 2px 8px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.5)"
        : "0 2px 8px rgba(0, 0, 0, 0.15), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
  },

  quotedMsg: {
    width: "100%",
    maxWidth: "320px",
    height: "auto",
    display: "block",
    whiteSpace: "pre-wrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    "-webkit-line-clamp": "2",
    "-webkit-box-orient": "vertical",
    fontSize: "0.9rem",
  },

  messageRight: {
    marginLeft: 20,
    marginTop: 2,
    minWidth: 100,
    maxWidth: 600,
    height: "auto",
    display: "block",
    position: "relative",
    paddingLeft: 5,
    paddingRight: 5,
    paddingTop: 5,
    paddingBottom: 0,
    "&:hover #messageActionsButton": {
      display: "flex",
      position: "absolute",
      top: 0,
      right: 0,
    },
    "&:hover $messageActionsContainer": {
      display: "flex",
    },
    whiteSpace: "pre-wrap",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(220, 248, 198, 0.85)"
        : "rgba(0, 92, 75, 0.85)",
    color: theme.mode === "light" ? "#303030" : "#ffffff",
    alignSelf: "flex-end",
    borderRadius: "12px",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    boxShadow:
      theme.mode === "light"
        ? "0 4px 15px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.7)"
        : "0 4px 15px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2), inset 0 0 0 1px rgba(255, 255, 255, 0.1)",
    border:
      theme.mode === "light"
        ? "1px solid rgba(200, 240, 170, 0.7)"
        : "1px solid rgba(0, 110, 90, 0.7)",
    "&.first-in-sequence": {
      borderRadius: "12px 0 12px 12px",
      "&.with-tail::before": {
        content: '""',
        position: "absolute",
        top: 0,
        right: -7,
        width: 0,
        height: 0,
        borderStyle: "solid",
        borderWidth: "0 0 10px 10px",
        borderColor:
          theme.mode === "light"
            ? `transparent transparent transparent rgba(220, 248, 198, 0.85)`
            : `transparent transparent transparent rgba(0, 92, 75, 0.85)`,
        transform: "translateY(0px) translateX(1px) rotate(180deg)",
        zIndex: 0,
      },
    },
  },

  quotedContainerRight: {
    width: "100%",
    maxWidth: "320px",
    marginBottom: "3px",
    padding: "4px",
    overflow: "hidden",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(207, 233, 186, 0.8)"
        : "rgba(2, 81, 68, 0.8)",
    borderRadius: "10px",
    display: "flex",
    borderLeft: "4px solid #35cd96",
    backdropFilter: "blur(5px)",
    WebkitBackdropFilter: "blur(5px)",
    boxShadow:
      theme.mode === "light"
        ? "0 2px 8px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.5)"
        : "0 2px 8px rgba(0, 0, 0, 0.15), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
  },

  messageContactName: {
    display: "flex",
    color: "#6bcbef",
    fontWeight: 500,
    marginBottom: 2,
  },

  textContentItem: {
    overflowWrap: "break-word",
    wordBreak: "break-word",
    padding: "3px 3px 16px 3px",
    fontSize: "0.93rem",
    lineHeight: "1.4",
  },

  textContentItemDeleted: {
    fontStyle: "italic",
    color: "rgba(0, 0, 0, 0.45)",
    overflowWrap: "break-word",
    wordBreak: "break-word",
    padding: "3px 3px 16px 3px",
    fontSize: "0.93rem",
    lineHeight: "1.4",
  },

  messageMedia: {
    objectFit: "contain",
    width: "auto",
    height: "auto",
    maxWidth: "330px",
    maxHeight: "330px",
    borderRadius: "8px",
    margin: "0 auto",
    display: "block",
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

  forwardMessage: {
    fontSize: 12,
    fontStyle: "italic",
    position: "absolute",
    top: 0,
    left: 5,
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.45)"
        : "rgba(255, 255, 255, 0.6)",
    display: "flex",
    alignItems: "center",
  },

  ackIcons: {
    fontSize: 16,
    verticalAlign: "middle",
    marginLeft: 4,
  },

  deletedIcon: {
    fontSize: 16,
    verticalAlign: "middle",
    marginRight: 4,
  },

  ackDoneAllIcon: {
    color: blue[500],
    fontSize: 16,
    verticalAlign: "middle",
    marginLeft: 4,
  },

  ackPlayedIcon: {
    color: green[500],
    fontSize: 16,
    verticalAlign: "middle",
    marginLeft: 4,
  },
  downloadMedia: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "inherit",
    padding: 10,
    borderRadius: 8,
    marginBottom: 5,
  },

  deletedMessage: {
    color: "#f55d65",
  },

  metaContainer: {
    width: "100%",
    display: "flex",
    padding: "10px",
    alignItems: "center",
    backgroundColor: "#E1F3FB",
    borderRadius: "8px 8px 0 0",
    boxShadow: "0 -1px 1px rgba(0, 0, 0, 0.1)",
    gap: 10,
    position: "relative",
    zIndex: 1,
  },

  metaText: {
    fontSize: "0.85rem",
    color: "#555",
    flex: 1,
    fontWeight: 500,
  },
  greetting: {
    padding: "10px",
    textAlign: "center",
    color: theme.palette.text.primary,
    fontSize: "16px",
    fontWeight: 500,
    backgroundColor: theme.palette.background.dark,
    borderRadius: "12px",
    margin: "10px auto",
    width: "60%",
    boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
  },

  scrollButtons: {
    background: "transparent",
    borderRadius: "50%",
    padding: 0,
    color: theme.palette.primary.main,
    "&:hover": {
      background: "transparent",
    },
    "& svg": {
      fontSize: "28px",
    },
  },

  scrollUpButtonAbs: {
    position: "absolute",
    right: 16,
    padding: 0,
    top: "calc(50% - 32px)",
    zIndex: 999,
    background: "transparent",
    "&:hover": { background: "transparent" },
    "& svg": { fontSize: "28px" },
  },

  scrollDownButtonAbs: {
    position: "absolute",
    right: 16,
    padding: 0,
    top: "calc(50% + 32px)",
    zIndex: 999,
    background: "transparent",
    "&:hover": { background: "transparent" },
    "& svg": { fontSize: "28px" },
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

  selectedMessage: {
    boxShadow: `0 0 0 1px ${theme.palette.primary.main}`,
    position: "relative",
    "&::before": {
      content: '""',
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0, 0, 0, 0.04)",
      borderRadius: 8,
      zIndex: -1,
    },
  },

  replyingToMessage: {
    animation: `$pulse 2s ${theme.transitions.easing.easeInOut}`,
    boxShadow: `0 0 0 2px ${theme.palette.success.main}`,
  },

  editingMessage: {
    animation: `$pulse 2s ${theme.transitions.easing.easeInOut}`,
    boxShadow: `0 0 0 2px ${theme.palette.warning.main}`,
  },

  "@keyframes pulse": {
    "0%": {
      boxShadow: `0 0 0 0 rgba(${theme.palette.primary.main
        .replace(/^#/, "")
        .match(/.{2}/g)
        .map((x) => parseInt(x, 16))
        .join(",")}, 0.7)`,
    },
    "70%": {
      boxShadow: `0 0 0 6px rgba(${theme.palette.primary.main
        .replace(/^#/, "")
        .match(/.{2}/g)
        .map((x) => parseInt(x, 16))
        .join(",")}, 0)`,
    },
    "100%": {
      boxShadow: `0 0 0 0 rgba(${theme.palette.primary.main
        .replace(/^#/, "")
        .match(/.{2}/g)
        .map((x) => parseInt(x, 16))
        .join(",")}, 0)`,
    },
  },

  messageWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    marginBottom: 2,
    width: "100%",
  },

  messageWrapperWithReaction: {
    marginBottom: 22,
  },

  messageWrapperRight: {
    justifyContent: "flex-end",
  },

  mediaContainer: {
    width: "100%",
    maxWidth: "320px",
    height: "auto",
    maxHeight: "320px",
    margin: "0 auto 5px auto",
    padding: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: "8px 8px 0 0",
    position: "relative",
  },

  textContentWithMedia: {
    overflowWrap: "break-word",
    wordBreak: "break-word",
    padding: "6px 8px 16px 8px",
    fontSize: "0.93rem",
    lineHeight: "1.4",
    maxWidth: "330px",
    width: "100%",
    boxSizing: "border-box",
    position: "relative",
  },

  messageWithMedia: {
    maxWidth: "330px",
    width: "auto",
    paddingBottom: "0",
    boxSizing: "border-box",
    padding: "5px 5px 0 5px",
  },

  youtubeContainer: {
    width: "100%",
    maxWidth: "320px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0",
    padding: "0",
    position: "relative",
    overflow: "hidden",
    borderRadius: "8px",
  },

  videoContainerLandscape: {
    maxWidth: "330px",
    width: "100%",
    height: "auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto",
    position: "relative",
    overflow: "hidden",
    borderRadius: "8px",
  },

  videoContainerPortrait: {
    maxHeight: "330px",
    minWidth: "240px",
    width: "auto",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto",
    position: "relative",
    overflow: "hidden",
    borderRadius: "8px",
  },

  reactionBubble: {
    position: "absolute",
    bottom: "-20px",
    left: "15px",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(255, 255, 255, 0.9)"
        : "rgba(32, 44, 51, 0.9)",
    borderRadius: "50%",
    padding: "3px 8px",
    fontSize: "14px",
    boxShadow:
      theme.mode === "light"
        ? "0 4px 10px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.05)"
        : "0 4px 10px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)",
    zIndex: 2,
    border:
      theme.mode === "light"
        ? "1px solid rgba(255, 255, 255, 0.7)"
        : "1px solid rgba(255, 255, 255, 0.1)",
    display: "flex",
    alignItems: "center",
    gap: "3px",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
  },

  reactionCount: {
    fontSize: "10px",
    color: theme.mode === "light" ? "#555" : "#aaa",
    marginLeft: "2px",
  },

  emojiButtonLeft: {
    position: "absolute",
    right: "-27px",
    top: "5px",
    transform: "none",
    padding: 2,
    backgroundColor:
      theme.mode === "light"
        ? "rgba(255, 255, 255, 0.9)"
        : "rgba(32, 44, 51, 0.9)",
    borderRadius: "50%",
    boxShadow:
      theme.mode === "light"
        ? "0 4px 10px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.05)"
        : "0 4px 10px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)",
    backdropFilter: "blur(8px)",
    WebkitBackdropFilter: "blur(8px)",
    border:
      theme.mode === "light"
        ? "1px solid rgba(255, 255, 255, 0.7)"
        : "1px solid rgba(255, 255, 255, 0.1)",
    "& svg": {
      width: 18,
      height: 18,
      color:
        theme.mode === "light"
          ? theme.palette.primary.main
          : theme.palette.primary.light,
    },
  },

  textContentWithQuoted: {
    maxWidth: "320px",
    width: "100%",
  },

  filePreviewContainer: {
    display: "flex",
    width: "100%",
    margin: "2px 0",
    padding: 0,
  },
  filePreviewContainerLeft: {
    justifyContent: "flex-start",
    alignSelf: "flex-start",
  },
  filePreviewContainerRight: {
    justifyContent: "flex-end",
    alignSelf: "flex-end",
  },

  vcardPreviewContainer: {
    display: "flex",
    width: "100%",
    margin: "2px 0",
    padding: 0,
  },
  vcardPreviewContainerLeft: {
    justifyContent: "flex-start",
    alignSelf: "flex-start",
  },
  vcardPreviewContainerRight: {
    justifyContent: "flex-end",
    alignSelf: "flex-end",
  },
  
  // Estilos para busca e navegação de mensagens
  searchNavigationBar: {
    position: "absolute",
    top: 10,
    left: "50%",
    transform: "translateX(-50%)",
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "8px 16px",
    backgroundColor: theme.mode === "light" 
      ? "rgba(255, 255, 255, 0.95)" 
      : "rgba(32, 44, 51, 0.95)",
    borderRadius: 24,
    boxShadow: theme.mode === "light"
      ? "0 4px 12px rgba(0, 0, 0, 0.15)"
      : "0 4px 12px rgba(0, 0, 0, 0.4)",
    backdropFilter: "blur(8px)",
    zIndex: 100,
    border: theme.mode === "light"
      ? "1px solid rgba(0, 0, 0, 0.1)"
      : "1px solid rgba(255, 255, 255, 0.1)",
  },
  searchNavigationText: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: "0.875rem",
    color: theme.palette.text.primary,
    fontWeight: 500,
  },
  searchNavigationTerm: {
    backgroundColor: "#fff3cd",
    padding: "2px 8px",
    borderRadius: 4,
    color: "#856404",
    fontWeight: 600,
    maxWidth: 150,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  searchNavigationCount: {
    color: theme.palette.text.secondary,
    fontSize: "0.8rem",
  },
  searchNavigationButton: {
    minWidth: 32,
    width: 32,
    height: 32,
    padding: 0,
    borderRadius: "50%",
    backgroundColor: theme.palette.primary.main,
    color: "#fff",
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
    "&:disabled": {
      backgroundColor: theme.palette.action.disabledBackground,
      color: theme.palette.action.disabled,
    },
  },
  searchNavigationClose: {
    minWidth: 24,
    width: 24,
    height: 24,
    padding: 0,
    marginLeft: 4,
    color: theme.palette.text.secondary,
    "&:hover": {
      color: theme.palette.error.main,
      backgroundColor: "transparent",
    },
  },
  
  // Estilos para mensagem destacada
  highlightedMessage: {
    backgroundColor: "#fff3cd !important",
    borderLeft: "4px solid #ffc107 !important",
    animation: "$highlightPulse 0.5s ease-in-out",
  },
  "@keyframes highlightPulse": {
    "0%": {
      backgroundColor: "#ffc107",
    },
    "100%": {
      backgroundColor: "#fff3cd",
    },
  },
  
  // Classe global para animação de flash
  "@global": {
    ".highlight-flash": {
      animation: "$highlightFlash 2s ease-in-out",
    },
    "@keyframes highlightFlash": {
      "0%": {
        backgroundColor: "#ffc107",
        boxShadow: "0 0 20px rgba(255, 193, 7, 0.5)",
      },
      "50%": {
        backgroundColor: "#fff3cd",
        boxShadow: "0 0 10px rgba(255, 193, 7, 0.3)",
      },
      "100%": {
        backgroundColor: "inherit",
        boxShadow: "none",
      },
    },
  },
}));

const getBasename = (url) => {
  if (!url) return "";
  const urlWithoutQuery = url.split("?")[0];
  const segments = urlWithoutQuery.split("/");
  return segments[segments.length - 1];
};

const handleDrag = (event, setDragActive) => {
  event.preventDefault();
  event.stopPropagation();
  if (event.type === "dragenter" || event.type === "dragover") {
    setDragActive(true);
  } else if (event.type === "dragleave") {
    setDragActive(false);
  }
};

const isYouTubeLink = (url) => {
  if (!url || typeof url !== "string") return false;

  const youtubeRegex =
    /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})(\S*)?$/;

  return youtubeRegex.test(url.trim());
};

const handleDrop = (event, setDragActive, onDrop) => {
  event.preventDefault();
  event.stopPropagation();
  setDragActive(false);
  if (event.dataTransfer.files && event.dataTransfer.files[0]) {
    if (onDrop) {
      onDrop(event.dataTransfer.files);
    }
  }
};

const xmlRegex = /<([^>]+)>/g;
const boldRegex = /\*(.*?)\*/g;

const formatXml = (xmlString) => {
  if (boldRegex.test(xmlString)) {
    xmlString = xmlString.replace(boldRegex, "**$1**");
  }
  return xmlString;
};

const processMessageText = (text, classes, { message, user } = {}) => {
  if (!text) return null;

  if (text === "Contato" || text.startsWith("Contato:")) {
    const contactName =
      text === "Contato" ? "" : text.replace("Contato:", "").trim();
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <Person style={{ fontSize: 16 }} />
        <span>Contato{contactName ? `: ${contactName}` : ""}</span>
      </span>
    );
  }

  if (text.startsWith("[TEMPLATE]")) {
    return <StructuredMessage text={text} />;
  }

  let safeText = text;
  try {
    safeText = applyMessageVariables(text, { message, user });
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

const reducer = (state, action) => {
  if (action.type === "LOAD_MESSAGES") {
    const messages = action.payload;
    const stateMap = new Map(state.map(m => [m.id, m]));
    
    // Atualiza mensagens existentes e adiciona novas
    messages.forEach((message) => {
      stateMap.set(message.id, message);
    });

    return Array.from(stateMap.values()).sort((a, b) => {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }

  if (action.type === "ADD_MESSAGE") {
    const newMessage = action.payload;
    const messageIndex = state.findIndex((m) => m.id === newMessage.id);

    // CORREÇÃO: Não mutar o estado diretamente, criar novo array
    if (messageIndex !== -1) {
      // Atualiza mensagem existente
      const newState = [...state];
      newState[messageIndex] = newMessage;
      return newState.sort((a, b) => {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
    } else {
      // Adiciona nova mensagem
      return [...state, newMessage].sort((a, b) => {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
    }
  }

  if (action.type === "UPDATE_MESSAGE") {
    const messageToUpdate = action.payload;
    const messageIndex = state.findIndex((m) => m.id === messageToUpdate.id);

    // CORREÇÃO: Não mutar o estado diretamente
    if (messageIndex !== -1) {
      const newState = [...state];
      newState[messageIndex] = messageToUpdate;
      return newState.sort((a, b) => {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
    }
    return state;
  }

  if (action.type === "DELETE_MESSAGE") {
    const messageId = action.payload;
    return state.filter((m) => m.id !== messageId);
  }

  if (action.type === "RESET") {
    return [];
  }
  
  return state;
};

const MessagesList = ({ isGroup, onDrop, whatsappId, queueId, channel, websiteUrl }) => {
  const classes = useStyles();

  const toast = useToast();
  const theme = useTheme();
  const [messagesList, dispatch] = useReducer(reducer, []);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const history = useHistory();
  const lastMessageRef = useRef();
  const messagesListRef = useRef();
  const [showScrollUpButton, setShowScrollUpButton] = useState(false);
  const [showScrollDownButton, setShowScrollDownButton] = useState(false);

  const [selectedMessage, setSelectedMessage] = useState({});
  const { setReplyingMessage, replyingMessage } =
    useContext(ReplyMessageContext);
  const { setEditingMessage, editingMessage } = useContext(EditMessageContext);
  const [anchorEl, setAnchorEl] = useState(null);
  const messageOptionsMenuOpen = Boolean(anchorEl);
  const { ticketId } = useParams();
  const location = useLocation();
  const [messageWithReactionOpen, setMessageWithReactionOpen] = useState(null);
  const [reactionAnchorEl, setReactionAnchorEl] = useState(null);

  // Estados para busca e navegação de mensagens
  const [highlightedMessageId, setHighlightedMessageId] = useState(null);
  const [searchTerm, setSearchTerm] = useState(null);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [totalMatches, setTotalMatches] = useState(0);
  const [matchingMessageIds, setMatchingMessageIds] = useState([]);
  const highlightedMessageRef = useRef(null);

  const currentTicketId = useRef(ticketId);
  const { getAll } = useCompanySettings();
  const [dragActive, setDragActive] = useState(false);

  const [lgpdDeleteMessage, setLGPDDeleteMessage] = useState(false);
  const { selectedQueuesMessage } = useContext(QueueSelectedContext);

  const {
    showSelectMessageCheckbox,
    isMessageSelected,
    setForwardMessageModalOpen,
    setSelectedMessages,
  } = useContext(ForwardMessageContext);

  const { user, socket } = useContext(AuthContext);

  const companyId = user.companyId;

  const markAsReadThrottleRef = useRef(false);
  const markMessagesAsRead = useCallback(async () => {
    if (!ticketId || ticketId === "undefined") return;
    if (markAsReadThrottleRef.current) return;
    markAsReadThrottleRef.current = true;
    try {
      await api.get("/tickets/u/" + ticketId);
    } catch (err) {
      // ignore
    } finally {
      setTimeout(() => {
        markAsReadThrottleRef.current = false;
      }, 800);
    }
  }, [ticketId]);

  const isBeingRepliedTo = (messageId) => {
    return replyingMessage && replyingMessage.id === messageId;
  };

  const isBeingEdited = (messageId) => {
    return editingMessage && editingMessage.id === messageId;
  };

  useEffect(() => {
    async function fetchData() {
      const settings = await getAll(companyId);

      let settinglgpdDeleteMessage;
      let settingEnableLGPD;

      for (const [key, value] of Object.entries(settings)) {
        if (key === "lgpdDeleteMessage") settinglgpdDeleteMessage = value;
        if (key === "enableLGPD") settingEnableLGPD = value;
      }
      if (
        settingEnableLGPD === "enabled" &&
        settinglgpdDeleteMessage === "enabled"
      ) {
        setLGPDDeleteMessage(true);
      }
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ler parâmetros de busca da URL e resetar quando muda o ticket
  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
    currentTicketId.current = ticketId;

    // Ler parâmetros de busca da URL
    const urlParams = new URLSearchParams(location.search);
    const highlightMessageParam = urlParams.get("highlightMessage");
    const searchTermParam = urlParams.get("searchTerm");
    const totalMatchesParam = urlParams.get("totalMatches");

    // Se há parâmetros de busca na URL, usar eles
    if (highlightMessageParam) {
      const messageId = Number(highlightMessageParam);
      setHighlightedMessageId(messageId);
      setSearchTerm(searchTermParam ? decodeURIComponent(searchTermParam) : null);
      setTotalMatches(totalMatchesParam ? Number(totalMatchesParam) : 0);
      setCurrentMatchIndex(0);
      setMatchingMessageIds([]);
    } else {
      // Resetar estados de busca quando muda o ticket sem parâmetros de busca
      setHighlightedMessageId(null);
      setSearchTerm(null);
      setCurrentMatchIndex(0);
      setTotalMatches(0);
      setMatchingMessageIds([]);
    }
  }, [ticketId, selectedQueuesMessage, location.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      // Só fazer scroll para baixo se não houver mensagem destacada
      if (!highlightedMessageId) {
        scrollToBottom();
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [highlightedMessageId]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchMessages = async () => {
        if (ticketId === "undefined") {
          history.push("/tickets");
          return;
        }
        if (isNil(ticketId)) return;
        try {
          const params = {
            pageNumber,
            allUserChat: user.allUserChat === "enabled",
          };
          if (
            Array.isArray(selectedQueuesMessage) &&
            selectedQueuesMessage.length > 0
          ) {
            params.selectedQueues = JSON.stringify(selectedQueuesMessage);
          }
          
          // Se há uma mensagem destacada e é a primeira página, carregar ao redor dela
          if (highlightedMessageId && pageNumber === 1) {
            params.aroundMessageId = highlightedMessageId;
          }

          const { data } = await api.get("/messages/" + ticketId, {
            params,
          });

          if (currentTicketId.current === ticketId) {
            dispatch({ type: "LOAD_MESSAGES", payload: data.messages });
            setHasMore(data.hasMore);
            setLoading(false);
            setLoadingMore(false);

            if (pageNumber === 1) {
              setTimeout(() => {
                // Se há mensagem destacada, fazer scroll até ela
                if (highlightedMessageId) {
                  scrollToHighlightedMessage(highlightedMessageId);
                } else {
                  scrollToBottom();
                }
              }, 200);
            }
          }
        } catch (err) {
          setLoading(false);
          toastError(err);
          setLoadingMore(false);
        }
      };

      fetchMessages();
    }, 500);
    return () => {
      clearTimeout(delayDebounceFn);
    };
  }, [pageNumber, ticketId, selectedQueuesMessage, history, user.allUserChat, highlightedMessageId]);

  useEffect(() => {
    if (ticketId === "undefined") {
      return;
    }

    const companyId = user.companyId;

    const isComponentMounted = { current: true };

    const connectEventMessagesList = () => {
      socket.emit("joinChatBox", `${ticketId}`);
    };

    const onAppMessageMessagesList = (data) => {
      if (!isComponentMounted.current) return;

      if (data.action === "create" && data.ticket.uuid === ticketId) {
        dispatch({ type: "ADD_MESSAGE", payload: data.message });

        if (!data.message.fromMe) {
          markMessagesAsRead();
        }

        const messagesList = document.getElementById("messagesList");
        if (messagesList) {
          const isNearBottom =
            messagesList.scrollHeight -
              messagesList.scrollTop -
              messagesList.clientHeight <
            300;

          if (isNearBottom) {
            scrollToBottom();
          } else {
            setShowScrollDownButton(true);
          }
        } else {
          scrollToBottom();
        }
      }

      if (
        data.action === "update" &&
        data?.message?.ticket?.uuid === ticketId
      ) {
        const updatedMessage = {
          ...data.message,
          ticket: data.message.ticket || {},
        };
        dispatch({ type: "UPDATE_MESSAGE", payload: updatedMessage });
      }

      if (data.action === "delete" && data.message.ticket?.uuid === ticketId) {
        dispatch({ type: "DELETE_MESSAGE", payload: data.message.id });
      }
    };
    socket.on("connect", connectEventMessagesList);
    socket.on(`company-${companyId}-appMessage`, onAppMessageMessagesList);
    socket.on(`company-${companyId}-mediaQuotaBlock`, (data) => {
      if (
        isComponentMounted.current &&
        data.action === "receivedMediaBlockedByQuota" &&
        data.ticketId === parseInt(ticketId)
      ) {
        toast.warning(data.messageText);
      }
    });

    return () => {
      isComponentMounted.current = false;
      socket.emit("joinChatBoxLeave", `${ticketId}`);

      socket.off("connect", connectEventMessagesList);
      socket.off(`company-${companyId}-appMessage`, onAppMessageMessagesList);
      socket.off(`company-${companyId}-mediaQuotaBlock`);
    };
  }, [ticketId, socket, user.companyId, markMessagesAsRead, toast]);

  useEffect(() => {
    const t = setTimeout(() => {
      markMessagesAsRead();
    }, 200);
    return () => clearTimeout(t);
  }, [markMessagesAsRead]);

  const loadMore = () => {
    if (loadingMore) return;
    setLoadingMore(true);
    setPageNumber((prevPageNumber) => prevPageNumber + 1);
  };

  useEffect(() => {
    const messagesListDiv = document.getElementById("messagesList");
    if (!messagesListDiv) return;

    const handleScrollVisibility = () => {
      if (!messagesListDiv) return;

      const showUp = messagesListDiv.scrollTop > 150;

      const scrollBottom =
        messagesListDiv.scrollHeight -
        messagesListDiv.scrollTop -
        messagesListDiv.clientHeight;
      const isNearBottom = scrollBottom < 150;
      const showDown =
        !isNearBottom &&
        messagesListDiv.scrollHeight > messagesListDiv.clientHeight + 200;

      setShowScrollUpButton(showUp);
      setShowScrollDownButton(showDown);
    };

    messagesListDiv.addEventListener("scroll", handleScrollVisibility);

    if (messagesListDiv.scrollHeight > messagesListDiv.clientHeight) {
      handleScrollVisibility();
    } else {
      setShowScrollUpButton(false);
      setShowScrollDownButton(false);
    }

    return () => {
      messagesListDiv.removeEventListener("scroll", handleScrollVisibility);
    };
  }, [messagesList]);

  useEffect(() => {
    const messagesListDiv = document.getElementById("messagesList");
    if (!messagesListDiv) return;

    const isAtBottom =
      messagesListDiv.scrollHeight -
        messagesListDiv.scrollTop -
        messagesListDiv.clientHeight <
      150;
    const showDown =
      !isAtBottom &&
      messagesListDiv.scrollHeight > messagesListDiv.clientHeight + 200;

    const showUp = messagesListDiv.scrollTop > 150;

    setShowScrollUpButton(showUp);
    setShowScrollDownButton(showDown);
  }, [messagesList.length]);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      const messagesList = document.getElementById("messagesList");
      if (!messagesList) return;

      setTimeout(() => {
        try {
          messagesList.scrollTo({
            top: messagesList.scrollHeight,
            behavior: "smooth",
          });

          setTimeout(() => {
            messagesList.scrollTop = messagesList.scrollHeight;
          }, 100);
        } catch (err) {
          messagesList.scrollTop = messagesList.scrollHeight;
        }
      }, 100);
    });
  };

  const scrollToTop = () => {
    const messagesList = document.getElementById("messagesList");
    if (messagesList) {
      messagesList.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Scroll para mensagem destacada
  const scrollToHighlightedMessage = useCallback((messageIdToHighlight = null) => {
    const targetId = messageIdToHighlight || highlightedMessageId;
    if (!targetId) return;
    
    setTimeout(() => {
      const element = document.getElementById(`message-${targetId}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        // Adicionar classe de animação
        element.classList.add("highlight-flash");
        setTimeout(() => {
          element.classList.remove("highlight-flash");
        }, 2000);
      }
    }, 300);
  }, [highlightedMessageId]);

  // Navegar para próxima ocorrência
  const navigateToNextMatch = useCallback(async () => {
    if (!searchTerm || matchingMessageIds.length === 0) return;
    
    const nextIndex = (currentMatchIndex + 1) % matchingMessageIds.length;
    setCurrentMatchIndex(nextIndex);
    const nextMessageId = matchingMessageIds[nextIndex];
    
    // Verificar se a mensagem já está carregada
    const messageInList = messagesList.find(m => m.id === nextMessageId);
    if (messageInList) {
      setHighlightedMessageId(nextMessageId);
      setTimeout(() => {
        const element = document.getElementById(`message-${nextMessageId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
    } else {
      // Carregar mensagens ao redor da próxima
      setHighlightedMessageId(nextMessageId);
      dispatch({ type: "RESET" });
      setPageNumber(1);
    }
  }, [searchTerm, matchingMessageIds, currentMatchIndex, messagesList]);

  // Navegar para ocorrência anterior
  const navigateToPrevMatch = useCallback(async () => {
    if (!searchTerm || matchingMessageIds.length === 0) return;
    
    const prevIndex = currentMatchIndex === 0 ? matchingMessageIds.length - 1 : currentMatchIndex - 1;
    setCurrentMatchIndex(prevIndex);
    const prevMessageId = matchingMessageIds[prevIndex];
    
    // Verificar se a mensagem já está carregada
    const messageInList = messagesList.find(m => m.id === prevMessageId);
    if (messageInList) {
      setHighlightedMessageId(prevMessageId);
      setTimeout(() => {
        const element = document.getElementById(`message-${prevMessageId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 100);
    } else {
      // Carregar mensagens ao redor da anterior
      setHighlightedMessageId(prevMessageId);
      dispatch({ type: "RESET" });
      setPageNumber(1);
    }
  }, [searchTerm, matchingMessageIds, currentMatchIndex, messagesList]);

  // Limpar busca
  const clearSearch = useCallback(() => {
    setHighlightedMessageId(null);
    setSearchTerm(null);
    setCurrentMatchIndex(0);
    setTotalMatches(0);
    setMatchingMessageIds([]);
    
    // Remover parâmetros da URL
    history.replace(`/tickets/${ticketId}`);
  }, [history, ticketId]);

  // Buscar todas as mensagens que correspondem ao termo de busca quando as mensagens carregam
  useEffect(() => {
    if (!searchTerm || messagesList.length === 0) return;
    
    const termLower = searchTerm.toLowerCase();
    const matches = messagesList
      .filter(m => m.body && m.body.toLowerCase().includes(termLower))
      .map(m => m.id)
      .sort((a, b) => b - a); // Ordenar do mais recente para o mais antigo
    
    setMatchingMessageIds(matches);
    
    // Encontrar o índice da mensagem destacada atual
    if (highlightedMessageId) {
      const currentIndex = matches.indexOf(highlightedMessageId);
      if (currentIndex >= 0) {
        setCurrentMatchIndex(currentIndex);
      }
    }
  }, [messagesList, searchTerm, highlightedMessageId]);

  const handleScroll = (e) => {
    if (!hasMore) return;
    const { scrollTop } = e.currentTarget;

    if (scrollTop === 0) {
      document.getElementById("messagesList").scrollTop = 1;
    }

    if (loading) {
      return;
    }

    if (scrollTop < 50) {
      loadMore();
    }
  };

  const handleOpenMessageOptionsMenu = (e, message) => {
    if (showSelectMessageCheckbox) return;

    setAnchorEl(e.currentTarget);
    setSelectedMessage(message);
  };

  const handleCloseMessageOptionsMenu = () => {
    setAnchorEl(null);
  };

  const handleEditMessage = (message) => {
    setEditingMessage(message);
    setAnchorEl(null);
  };

  const handleShowReactions = (message, event) => {
    if (showSelectMessageCheckbox) return;
    if (message.fromMe) return;
    setMessageWithReactionOpen(message);
    setReactionAnchorEl(event.currentTarget);
  };

  const handleCloseReactions = () => {
    setMessageWithReactionOpen(null);
    setReactionAnchorEl(null);
  };

  const hanldeReplyMessage = (e, message) => {
    if (showSelectMessageCheckbox) return;

    setAnchorEl(null);
    setReplyingMessage(message);
  };

  const checkMessageMedia = (message) => {
    if (
      message.mediaType === "locationMessage" &&
      message.body.split("|").length >= 2
    ) {
      let locationParts = message.body.split("|");
      let imageLocation = locationParts[0];
      let linkLocation = locationParts[1];

      let descriptionLocation = null;

      if (locationParts.length > 2)
        descriptionLocation = message.body.split("|")[2];

      return (
        <LocationPreview
          image={imageLocation}
          link={linkLocation}
          description={descriptionLocation}
        />
      );
    } else if (message.mediaType === "image") {
      const hasText =
        message.body &&
        getBasename(message.mediaUrl).trim() !== message.body.trim();

      return (
        <div
          className={classes.mediaContainer}
          style={{
            width: "100%",
            maxWidth: "320px",
            height: "auto",
            maxHeight: "320px",
            position: "relative",
            overflow: "hidden",
            borderRadius: hasText ? "8px 8px 0 0" : "8px",
            margin: "0 0 5px 0",
          }}
        >
          <ModalImageCors
            imageUrl={message.mediaUrl}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              borderRadius: hasText ? "8px 8px 0 0" : "8px",
            }}
          />
        </div>
      );
    } else if (message.mediaType === "contactMessage") {
      let array = message.body.split("\n");
      let obj = [];
      let contact = "";
      for (let index = 0; index < array.length; index++) {
        const v = array[index];
        let values = v.split(":");
        for (let ind = 0; ind < values.length; ind++) {
          if (values[ind].indexOf("+") !== -1) {
            obj.push({ number: values[ind] });
          }
          if (values[ind].indexOf("FN") !== -1) {
            contact = values[ind + 1];
          }
        }
      }
      return (
        <VcardPreview
          contact={contact || message.body}
          numbers={obj[0]?.number}
          queueId={message?.ticket?.queueId}
          whatsappId={message?.ticket?.whatsappId}
          channel={channel}
          fromMe={message.fromMe}
        />
      );
    } else if (message.mediaType === "contactsArrayMessage") {
      return (
        <VcardPreview
          contact={message.body}
          numbers={message.body}
          queueId={message?.ticket?.queueId}
          whatsappId={message?.ticket?.whatsappId}
          channel={channel}
          isMultiple={true}
          fromMe={message.fromMe}
        />
      );
    } else if (message.mediaType === "audio") {
      try {
        return (
          <AudioModal
            url={message.mediaUrl}
            contact={getContactWithFallback(message)}
          />
        );
      } catch (error) {
        console.error("Erro ao renderizar áudio:", error);
        return (
          <div
            style={{
              padding: "10px",
              color: "#f44336",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15 9L9 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 9L15 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Áudio indisponível
          </div>
        );
      }
    } else if (message.mediaType === "video") {
      return (
        <ModalVideoCors
          videoUrl={message.mediaUrl}
          containerClassName={(videoOrientation) =>
            videoOrientation === "portrait"
              ? classes.videoContainerPortrait
              : classes.videoContainerLandscape
          }
          style={(videoOrientation) => ({
            width: videoOrientation === "portrait" ? "auto" : "100%",
            height: videoOrientation === "portrait" ? "330px" : "auto",
            maxHeight: "330px",
            minWidth: videoOrientation === "portrait" ? "240px" : "auto",
            objectFit: "contain",
            borderRadius: "8px",
          })}
        />
      );
    } else {
      return null;
    }
  };

  const renderMessageAck = (message) => {
    if (message.ack === 0) {
      return <AccessTime fontSize="small" className={classes.ackIcons} />;
    } else if (message.ack === 1) {
      return <Done fontSize="small" className={classes.ackIcons} />;
    } else if (message.ack === 2) {
      return <DoneAll fontSize="small" className={classes.ackIcons} />;
    } else if (message.ack === 3) {
      // Mensagem entregue - dois checks cinza
      return (
        <DoneAll
          fontSize="small"
          className={
            message.mediaType === "audio"
              ? classes.ackPlayedIcon
              : classes.ackIcons
          }
        />
      );
    } else if (message.ack === 4 || message.ack === 5) {
      // Mensagem visualizada - dois checks azul
      return <DoneAll fontSize="small" className={classes.ackDoneAllIcon} />;
    }
    return null;
  };

  const renderMessages = () => {
    if (messagesList.length > 0) {
      const filteredMessagesList = messagesList.filter(
        (message) => message.mediaType !== "reactionMessage"
      );
      const processMessagesFlattened = () => {
        const result = [];
        for (let i = 0; i < filteredMessagesList.length; i++) {
          const message = filteredMessagesList[i];
          if (
            message.mediaType === "mediaGroup" &&
            Array.isArray(message.albumItems) &&
            message.albumItems.length >= 1
          ) {
            const contactFallback = getContactWithFallback(message);
            const items = message.albumItems.map((it, idx) => ({
              id: it.id || `${message.id}-item-${idx}`,
              mediaUrl: it.mediaUrl,
              mediaType: it.mediaType,
              fromMe: message.fromMe,
              createdAt: it.createdAt || message.createdAt,
              contact: contactFallback || null,
              ticket: message.ticket || null,
              ticketId:
                message.ticketId ||
                (message.ticket && message.ticket.id) ||
                null,
              ack: message.ack || 2,
              isDeleted: false,
              body: it.body || "",
            }));
            items.forEach((msg) =>
              result.push({
                type: "single",
                message: msg,
                timestamp: new Date(msg.createdAt).getTime(),
              })
            );
          } else {
            result.push({
              type: "single",
              message,
              timestamp: new Date(message.createdAt).getTime(),
            });
          }
        }
        result.sort((a, b) => a.timestamp - b.timestamp);
        return result;
      };

      const processedMessages = processMessagesFlattened();

      const viewMessagesList = processedMessages.map((item, index) => {
        const message = item.message;
        const contactWithFallback = getContactWithFallback(message);
        const participantDisplayName =
          contactWithFallback?.name || contactWithFallback?.number || null;

        const isFirstInSequence =
          index === 0 ||
          (processedMessages[index - 1].type === "single" &&
            processedMessages[index - 1].message.fromMe !== message.fromMe);

        const messageIsYouTubeLink = isYouTubeLink(message.body);
        const hasMedia =
          message.mediaType === "image" || message.mediaType === "video";
        const isContactMessage =
          message.mediaType === "contactMessage" ||
          message.mediaType === "contactsArrayMessage";
        const isFileMessage =
          message.mediaType !== "image" &&
          message.mediaType !== "video" &&
          message.mediaType !== "audio" &&
          message.mediaType !== "locationMessage" &&
          message.mediaType !== "contactMessage" &&
          message.mediaType !== "contactsArrayMessage" &&
          message.mediaType !== "call_log" &&
          (message.mediaUrl || message.mediaType === "application");

        if (message.mediaType === "call_log") {
          return (
            <React.Fragment key={message.id}>
              {renderDailyTimestamps(message, index)}
              {renderTicketsSeparator(message, index, processedMessages)}
              {renderMessageDivider(message, index)}
              <SystemMessage
                message={message}
                onOptionsMenuOpen={handleOpenMessageOptionsMenu}
                isGroup={isGroup}
              />
            </React.Fragment>
          );
        }

        if (isContactMessage) {
          return (
            <React.Fragment key={message.id}>
              {renderDailyTimestamps(message, index)}
              {renderTicketsSeparator(message, index, processedMessages)}
              {renderMessageDivider(message, index)}
              <div
                id={`message-${message.id}`}
                className={clsx(
                  classes.messageWrapper,
                  message.fromMe ? classes.messageWrapperRight : null,
                  message.reaction ? classes.messageWrapperWithReaction : null,
                  highlightedMessageId === message.id && classes.highlightedMessage
                )}
                style={{
                  justifyContent: message.fromMe ? "flex-end" : "flex-start",
                }}
              >
                <div
                  className={clsx(
                    message.fromMe ? classes.messageRight : classes.messageLeft,
                    {
                      [classes.selectedMessage]:
                        showSelectMessageCheckbox &&
                        isMessageSelected(message.id),
                      [classes.replyingToMessage]: isBeingRepliedTo(message.id),
                      [classes.editingMessage]: isBeingEdited(message.id),
                      "first-in-sequence": isFirstInSequence,
                    }
                  )}
                  title={message.queueId && message.queue?.name}
                  onDoubleClick={(e) => hanldeReplyMessage(e, message)}
                  style={{ position: "relative" }}
                >
                  {showSelectMessageCheckbox && (
                    <SelectMessageCheckbox
                      message={message}
                      position={message.fromMe ? "right" : "left"}
                    />
                  )}

                  <div className={classes.messageActionsContainer}>
                    <Tooltip title={i18n.t("messageOptionsMenu.forward")}>
                      <IconButton
                        size="small"
                        className={classes.actionButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (showSelectMessageCheckbox) return;
                          setSelectedMessages([message]);
                          setForwardMessageModalOpen(true);
                          handleCloseMessageOptionsMenu();
                        }}
                        disabled={message.isDeleted}
                      >
                        <Reply className={classes.forwardIcon} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={i18n.t("messageOptionsMenu.title")}>
                      <IconButton
                        size="small"
                        className={classes.actionButton}
                        onClick={(e) =>
                          handleOpenMessageOptionsMenu(e, message)
                        }
                        disabled={message.isDeleted}
                      >
                        <ExpandMore fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </div>

                  {isGroup && participantDisplayName && (
                    <span className={classes.messageContactName}>
                      {participantDisplayName}
                    </span>
                  )}

                  {checkMessageMedia(message)}

                  <span className={classes.timestamp}>
                    {format(parseISO(message.createdAt), "HH:mm")}
                    {message.fromMe && renderMessageAck(message)}
                  </span>

                  {!message.isDeleted &&
                    !showSelectMessageCheckbox &&
                    !message.fromMe && (
                      <IconButton
                        size="small"
                        onClick={(e) => handleShowReactions(message, e)}
                        className={classes.emojiButtonLeft}
                      >
                        <SentimentSatisfiedAlt fontSize="small" />
                      </IconButton>
                    )}

                  {messageWithReactionOpen &&
                    messageWithReactionOpen.id === message.id && (
                      <MessageReactions
                        message={message}
                        onClose={handleCloseReactions}
                        ticketId={ticketId}
                        anchorEl={reactionAnchorEl}
                      />
                    )}

                  {message.reaction && !showSelectMessageCheckbox && (
                    <Tooltip
                      title={
                        message.fromMe
                          ? "Reação recebida"
                          : "Você reagiu a esta mensagem"
                      }
                      placement="bottom"
                    >
                      <div className={classes.reactionBubble}>
                        <span>{message.reaction}</span>
                      </div>
                    </Tooltip>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        }

        if (isFileMessage) {
          return (
            <React.Fragment key={message.id}>
              {renderDailyTimestamps(message, index)}
              {renderTicketsSeparator(message, index, processedMessages)}
              {renderMessageDivider(message, index)}
              <div
                id={`message-${message.id}`}
                className={clsx(
                  classes.messageWrapper,
                  message.fromMe ? classes.messageWrapperRight : null,
                  message.reaction ? classes.messageWrapperWithReaction : null,
                  highlightedMessageId === message.id && classes.highlightedMessage
                )}
                style={{
                  justifyContent: message.fromMe ? "flex-end" : "flex-start",
                }}
              >
                <div
                  className={clsx(
                    message.fromMe ? classes.messageRight : classes.messageLeft,
                    {
                      [classes.selectedMessage]:
                        showSelectMessageCheckbox &&
                        isMessageSelected(message.id),
                      [classes.replyingToMessage]: isBeingRepliedTo(message.id),
                      [classes.editingMessage]: isBeingEdited(message.id),
                      "first-in-sequence": isFirstInSequence,
                    }
                  )}
                  title={message.queueId && message.queue?.name}
                  onDoubleClick={(e) => hanldeReplyMessage(e, message)}
                  style={{ position: "relative" }}
                >
                  {showSelectMessageCheckbox && (
                    <SelectMessageCheckbox
                      message={message}
                      position={message.fromMe ? "right" : "left"}
                    />
                  )}

                  <div className={classes.messageActionsContainer}>
                    <Tooltip title={i18n.t("messageOptionsMenu.forward")}>
                      <IconButton
                        size="small"
                        className={classes.actionButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (showSelectMessageCheckbox) return;
                          setSelectedMessages([message]);
                          setForwardMessageModalOpen(true);
                          handleCloseMessageOptionsMenu();
                        }}
                        disabled={message.isDeleted}
                      >
                        <Reply className={classes.forwardIcon} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={i18n.t("messageOptionsMenu.title")}>
                      <IconButton
                        size="small"
                        className={classes.actionButton}
                        onClick={(e) =>
                          handleOpenMessageOptionsMenu(e, message)
                        }
                        disabled={message.isDeleted}
                      >
                        <ExpandMore fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </div>

                  {isGroup && participantDisplayName && (
                    <span className={classes.messageContactName}>
                      {participantDisplayName}
                    </span>
                  )}

                  <FilePreview
                    filename={getBasename(message.mediaUrl || message.body)}
                    url={message.mediaUrl || message.body}
                    onDownload={() =>
                      downloadResource(message.mediaUrl || message.body)
                    }
                    onMenuClick={(e) =>
                      handleOpenMessageOptionsMenu(e, message)
                    }
                    isDeleted={message.isDeleted}
                    bodyText={
                      getBasename(message.mediaUrl || message.body) ===
                      message.body
                        ? null
                        : message.body
                    }
                    fromMe={message.fromMe}
                  />

                  <span className={classes.timestamp}>
                    {format(parseISO(message.createdAt), "HH:mm")}
                    {message.fromMe && renderMessageAck(message)}
                  </span>

                  {!message.isDeleted &&
                    !showSelectMessageCheckbox &&
                    !message.fromMe && (
                      <IconButton
                        size="small"
                        onClick={(e) => handleShowReactions(message, e)}
                        className={classes.emojiButtonLeft}
                      >
                        <SentimentSatisfiedAlt fontSize="small" />
                      </IconButton>
                    )}

                  {messageWithReactionOpen &&
                    messageWithReactionOpen.id === message.id && (
                      <MessageReactions
                        message={message}
                        onClose={handleCloseReactions}
                        ticketId={ticketId}
                        anchorEl={reactionAnchorEl}
                      />
                    )}

                  {message.reaction && !showSelectMessageCheckbox && (
                    <Tooltip
                      title={
                        message.fromMe
                          ? "Reação recebida"
                          : "Você reagiu a esta mensagem"
                      }
                      placement="bottom"
                    >
                      <div className={classes.reactionBubble}>
                        <span>{message.reaction}</span>
                      </div>
                    </Tooltip>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        }

        if (!message.fromMe) {
          return (
            <React.Fragment key={message.id}>
              {renderDailyTimestamps(message, index)}
              {renderTicketsSeparator(message, index, processedMessages)}
              {renderMessageDivider(message, index)}
              <div
                id={`message-${message.id}`}
                className={clsx(
                  classes.messageWrapper,
                  message.fromMe ? classes.messageWrapperRight : null,
                  message.reaction ? classes.messageWrapperWithReaction : null,
                  highlightedMessageId === message.id && classes.highlightedMessage
                )}
              >
                {message.isPrivate ? (
                  <PrivateMessage
                    message={message}
                    renderMessageAck={renderMessageAck}
                    messageActions={
                      <div className={classes.messageActionsContainer}>
                        <Tooltip title={i18n.t("messageOptionsMenu.forward")}>
                          <IconButton
                            size="small"
                            className={classes.actionButton}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (showSelectMessageCheckbox) return;
                              setSelectedMessages([message]);
                              setForwardMessageModalOpen(true);
                              handleCloseMessageOptionsMenu();
                            }}
                            disabled={message.isDeleted}
                          >
                            <Reply className={classes.forwardIcon} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={i18n.t("messageOptionsMenu.title")}>
                          <IconButton
                            size="small"
                            className={classes.actionButton}
                            onClick={(e) =>
                              handleOpenMessageOptionsMenu(e, message)
                            }
                            disabled={message.isDeleted}
                          >
                            <ExpandMore fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    }
                    className={clsx({
                      [classes.selectedMessage]:
                        showSelectMessageCheckbox &&
                        isMessageSelected(message.id),
                      [classes.replyingToMessage]: isBeingRepliedTo(message.id),
                      [classes.editingMessage]: isBeingEdited(message.id),
                      "first-in-sequence": isFirstInSequence,
                    })}
                  />
                ) : (
                  <div
                    className={clsx(classes.messageLeft, {
                      [classes.messageWithMedia]:
                        hasMedia || messageIsYouTubeLink,
                      [classes.selectedMessage]:
                        showSelectMessageCheckbox &&
                        isMessageSelected(message.id),
                      [classes.replyingToMessage]: isBeingRepliedTo(message.id),
                      [classes.editingMessage]: isBeingEdited(message.id),
                      "first-in-sequence": isFirstInSequence,
                    })}
                    title={message.queueId && message.queue?.name}
                    onDoubleClick={(e) => hanldeReplyMessage(e, message)}
                    style={{ position: "relative" }}
                  >
                    {isFirstInSequence && (
                      <div
                        className={`${classes.messageTailLeft} ${classes.messageTail}`}
                      />
                    )}

                    {showSelectMessageCheckbox && (
                      <SelectMessageCheckbox
                        message={message}
                        position="left"
                      />
                    )}

                    <div className={classes.messageActionsContainer}>
                      <Tooltip title={i18n.t("messageOptionsMenu.forward")}>
                        <IconButton
                          size="small"
                          className={classes.actionButton}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (showSelectMessageCheckbox) return;
                            setSelectedMessages([message]);
                            setForwardMessageModalOpen(true);
                            handleCloseMessageOptionsMenu();
                          }}
                          disabled={message.isDeleted}
                        >
                          <Reply className={classes.forwardIcon} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={i18n.t("messageOptionsMenu.title")}>
                        <IconButton
                          size="small"
                          className={classes.actionButton}
                          onClick={(e) =>
                            handleOpenMessageOptionsMenu(e, message)
                          }
                          disabled={message.isDeleted}
                        >
                          <ExpandMore fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>

                    {message.isForwarded && (
                      <div>
                        <span className={classes.forwardMessage}>
                          <Reply
                            style={{ color: "grey", transform: "scaleX(-1)" }}
                          />{" "}
                          Encaminhada
                        </span>
                        <br />
                      </div>
                    )}

                    {isGroup && participantDisplayName && (
                      <span className={classes.messageContactName}>
                        {participantDisplayName}
                      </span>
                    )}

                    {messageIsYouTubeLink ? (
                      <div
                        className={classes.youtubeContainer}
                        style={{
                          width: "100%",
                          maxWidth: "320px",
                          boxSizing: "border-box",
                          padding: 0,
                          paddingBottom: "20px",
                          margin: 0,
                          position: "relative",
                        }}
                      >
                        <YouTubePreview videoUrl={message.body} />

                        <span
                          className={classes.timestamp}
                          style={{
                            position: "absolute",
                            bottom: 0,
                            right: 0,
                            backgroundColor: "transparent",
                            color: message.fromMe
                              ? theme.mode === "light"
                                ? "rgba(0, 0, 0, 0.45)"
                                : "rgba(255, 255, 255, 0.6)"
                              : theme.mode === "light"
                              ? "rgba(0, 0, 0, 0.45)"
                              : "rgba(255, 255, 255, 0.6)",
                            padding: "2px 4px",
                            fontSize: "11px",
                            zIndex: 2,
                          }}
                        >
                          {message.isEdited
                            ? "Editada " +
                              format(parseISO(message.createdAt), "HH:mm")
                            : format(parseISO(message.createdAt), "HH:mm")}
                          {message.fromMe && renderMessageAck(message)}
                        </span>
                      </div>
                    ) : (
                      <>
                        {!lgpdDeleteMessage && message.isDeleted && (
                          <div>
                            <span className={classes.deletedMessage}>
                              <span role="img" aria-label="mensagem apagada">
                                🚫
                              </span>{" "}
                              Essa mensagem foi apagada &nbsp;
                            </span>
                          </div>
                        )}
                        {!lgpdDeleteMessage &&
                          !message.isDeleted &&
                          message.deletedForMe && (
                            <div>
                              <span
                                className={classes.deletedMessage}
                                style={{ color: "#8a6d3b" }}
                              >
                                <span
                                  role="img"
                                  aria-label="mensagem apagada para mim"
                                >
                                  👁️‍🗨️
                                </span>{" "}
                                Esta mensagem foi apagada apenas para você
                                &nbsp;
                              </span>
                            </div>
                          )}
                        {(isContactMessage ||
                          message.mediaUrl ||
                          message.mediaType === "locationMessage") &&
                          checkMessageMedia(message)}

                        <div
                          className={clsx(
                            message.quotedMsg
                              ? clsx(
                                  classes.textContentItem,
                                  classes.textContentWithQuoted
                                )
                              : classes.textContentItem,
                            {
                              [classes.textContentItemDeleted]:
                                message.isDeleted,
                            }
                          )}
                        >
                          {message.quotedMsg && (
                            <QuotedMessage message={message} />
                          )}
                          {((message.mediaUrl !== null &&
                            (message.mediaType === "image" ||
                              message.mediaType === "video") &&
                            getBasename(message.mediaUrl).trim() !==
                              message.body.trim()) ||
                            (message.mediaType !== "audio" &&
                              message.mediaType !== "image" &&
                              message.mediaType !== "video" &&
                              message.mediaType !== "locationMessage" &&
                              message.mediaType !== "contactMessage" &&
                              message.mediaType !==
                                "contactsArrayMessage")) && (
                            <>
                              {xmlRegex.test(message.body) && (
                                <span>{formatXml(message.body)}</span>
                              )}
                              {!xmlRegex.test(message.body) && (
                                <>
                                  {lgpdDeleteMessage && message.isDeleted ? (
                                    <>
                                      <span
                                        role="img"
                                        aria-label="mensagem apagada"
                                      >
                                        🚫
                                      </span>{" "}
                                      _Mensagem apagada_{" "}
                                    </>
                                  ) : (
                                    processMessageText(message.body, classes, {
                                      message,
                                      user,
                                    })
                                  )}
                                </>
                              )}
                            </>
                          )}

                          <span className={classes.timestamp}>
                            {message.isEdited
                              ? "Editada " +
                                format(parseISO(message.createdAt), "HH:mm")
                              : format(parseISO(message.createdAt), "HH:mm")}
                          </span>
                        </div>
                      </>
                    )}

                    {!message.isDeleted && !showSelectMessageCheckbox && (
                      <IconButton
                        size="small"
                        onClick={(e) => handleShowReactions(message, e)}
                        className={classes.emojiButtonLeft}
                      >
                        <SentimentSatisfiedAlt fontSize="small" />
                      </IconButton>
                    )}

                    {messageWithReactionOpen &&
                      messageWithReactionOpen.id === message.id && (
                        <MessageReactions
                          message={message}
                          onClose={handleCloseReactions}
                          ticketId={ticketId}
                          anchorEl={reactionAnchorEl}
                        />
                      )}

                    {message.reaction && !showSelectMessageCheckbox && (
                      <Tooltip
                        title="Você reagiu a esta mensagem"
                        placement="bottom"
                      >
                        <div className={classes.reactionBubble}>
                          <span>{message.reaction}</span>
                        </div>
                      </Tooltip>
                    )}
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        } else {
          return (
            <React.Fragment key={message.id}>
              {renderDailyTimestamps(message, index)}
              {renderTicketsSeparator(message, index, processedMessages)}
              {renderMessageDivider(message, index)}
              <div
                id={`message-${message.id}`}
                className={clsx(
                  classes.messageWrapper,
                  message.fromMe ? classes.messageWrapperRight : null,
                  message.reaction ? classes.messageWrapperWithReaction : null,
                  highlightedMessageId === message.id && classes.highlightedMessage
                )}
              >
                {message.isPrivate ? (
                  <PrivateMessage
                    message={message}
                    renderMessageAck={renderMessageAck}
                    messageActions={
                      <div className={classes.messageActionsContainer}>
                        <Tooltip title={i18n.t("messageOptionsMenu.forward")}>
                          <IconButton
                            size="small"
                            className={classes.actionButton}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (showSelectMessageCheckbox) return;
                              setSelectedMessages([message]);
                              setForwardMessageModalOpen(true);
                              handleCloseMessageOptionsMenu();
                            }}
                            disabled={message.isDeleted}
                          >
                            <Reply className={classes.forwardIcon} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={i18n.t("messageOptionsMenu.title")}>
                          <IconButton
                            size="small"
                            className={classes.actionButton}
                            onClick={(e) =>
                              handleOpenMessageOptionsMenu(e, message)
                            }
                            disabled={message.isDeleted}
                          >
                            <ExpandMore fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </div>
                    }
                    className={clsx({
                      [classes.selectedMessage]:
                        showSelectMessageCheckbox &&
                        isMessageSelected(message.id),
                      [classes.replyingToMessage]: isBeingRepliedTo(message.id),
                      [classes.editingMessage]: isBeingEdited(message.id),
                      "first-in-sequence": isFirstInSequence,
                    })}
                  />
                ) : (
                  <div
                    className={clsx(classes.messageRight, {
                      [classes.messageWithMedia]:
                        hasMedia || messageIsYouTubeLink,
                      [classes.selectedMessage]:
                        showSelectMessageCheckbox &&
                        isMessageSelected(message.id),
                      [classes.replyingToMessage]: isBeingRepliedTo(message.id),
                      [classes.editingMessage]: isBeingEdited(message.id),
                      "first-in-sequence": isFirstInSequence,
                    })}
                    title={message.queueId && message.queue?.name}
                    onDoubleClick={(e) => hanldeReplyMessage(e, message)}
                    style={{ position: "relative" }}
                  >
                    {isFirstInSequence && (
                      <div
                        className={`${classes.messageTailRight} ${classes.messageTail}`}
                      />
                    )}

                    {showSelectMessageCheckbox && (
                      <SelectMessageCheckbox
                        message={message}
                        position="right"
                      />
                    )}

                    <div className={classes.messageActionsContainer}>
                      <Tooltip title={i18n.t("messageOptionsMenu.forward")}>
                        <IconButton
                          size="small"
                          className={classes.actionButton}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (showSelectMessageCheckbox) return;
                            setSelectedMessages([message]);
                            setForwardMessageModalOpen(true);
                            handleCloseMessageOptionsMenu();
                          }}
                          disabled={message.isDeleted}
                        >
                          <Reply className={classes.forwardIcon} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={i18n.t("messageOptionsMenu.title")}>
                        <IconButton
                          size="small"
                          className={classes.actionButton}
                          onClick={(e) =>
                            handleOpenMessageOptionsMenu(e, message)
                          }
                          disabled={message.isDeleted}
                        >
                          <ExpandMore fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>

                    {message.isForwarded && (
                      <div>
                        <span className={classes.forwardMessage}>
                          <Reply
                            style={{ color: "grey", transform: "scaleX(-1)" }}
                          />{" "}
                          Encaminhada
                        </span>
                        <br />
                      </div>
                    )}
                    {messageIsYouTubeLink ? (
                      <div
                        className={classes.youtubeContainer}
                        style={{
                          width: "100%",
                          maxWidth: "320px",
                          boxSizing: "border-box",
                          padding: 0,
                          paddingBottom: "20px",
                          margin: 0,
                          position: "relative",
                        }}
                      >
                        <YouTubePreview videoUrl={message.body} />

                        <span
                          className={classes.timestamp}
                          style={{
                            position: "absolute",
                            bottom: 0,
                            right: 0,
                            backgroundColor: "transparent",
                            color: message.fromMe
                              ? theme.mode === "light"
                                ? "rgba(0, 0, 0, 0.45)"
                                : "rgba(255, 255, 255, 0.6)"
                              : theme.mode === "light"
                              ? "rgba(0, 0, 0, 0.45)"
                              : "rgba(255, 255, 255, 0.6)",
                            padding: "2px 4px",
                            fontSize: "11px",
                            zIndex: 2,
                          }}
                        >
                          {message.isEdited
                            ? "Editada " +
                              format(parseISO(message.createdAt), "HH:mm")
                            : format(parseISO(message.createdAt), "HH:mm")}
                          {message.fromMe && renderMessageAck(message)}
                        </span>
                      </div>
                    ) : (
                      <>
                        {!lgpdDeleteMessage && message.isDeleted && (
                          <div>
                            <span className={classes.deletedMessage}>
                              <span role="img" aria-label="mensagem apagada">
                                🚫
                              </span>{" "}
                              Essa mensagem foi apagada &nbsp;
                            </span>
                          </div>
                        )}
                        {!lgpdDeleteMessage &&
                          !message.isDeleted &&
                          message.deletedForMe && (
                            <div>
                              <span
                                className={classes.deletedMessage}
                                style={{ color: "#8a6d3b" }}
                              >
                                <span
                                  role="img"
                                  aria-label="mensagem apagada para mim"
                                >
                                  👁️‍🗨️
                                </span>{" "}
                                Esta mensagem foi apagada apenas para você
                                &nbsp;
                              </span>
                            </div>
                          )}
                        {(message.mediaUrl ||
                          message.mediaType === "locationMessage" ||
                          message.mediaType === "contactMessage" ||
                          message.mediaType === "contactsArrayMessage") &&
                          checkMessageMedia(message)}

                        <div
                          className={clsx(
                            message.quotedMsg
                              ? clsx(
                                  classes.textContentItem,
                                  classes.textContentWithQuoted
                                )
                              : classes.textContentItem,
                            {
                              [classes.textContentItemDeleted]:
                                message.isDeleted,
                            }
                          )}
                        >
                          {message.quotedMsg && (
                            <QuotedMessage message={message} />
                          )}
                          {((message.mediaUrl !== null &&
                            (message.mediaType === "image" ||
                              message.mediaType === "video") &&
                            getBasename(message.mediaUrl).trim() !==
                              message.body.trim()) ||
                            (message.mediaType !== "audio" &&
                              message.mediaType !== "image" &&
                              message.mediaType !== "video" &&
                              message.mediaType !== "locationMessage" &&
                              message.mediaType !== "contactMessage" &&
                              message.mediaType !==
                                "contactsArrayMessage")) && (
                            <>
                              {xmlRegex.test(message.body) && (
                                <span>{formatXml(message.body)}</span>
                              )}
                              {!xmlRegex.test(message.body) && (
                                <>
                                  {lgpdDeleteMessage && message.isDeleted ? (
                                    <>
                                      <span
                                        role="img"
                                        aria-label="mensagem apagada"
                                      >
                                        🚫
                                      </span>{" "}
                                      _Mensagem apagada_{" "}
                                    </>
                                  ) : (
                                    processMessageText(message.body, classes, {
                                      message,
                                      user,
                                    })
                                  )}
                                </>
                              )}
                            </>
                          )}

                          <span className={classes.timestamp}>
                            {message.isEdited
                              ? "Editada " +
                                format(parseISO(message.createdAt), "HH:mm")
                              : format(parseISO(message.createdAt), "HH:mm")}
                            {renderMessageAck(message)}
                          </span>
                        </div>
                      </>
                    )}

                    {message.reaction && !showSelectMessageCheckbox && (
                      <Tooltip title="Reação recebida" placement="bottom">
                        <div className={classes.reactionBubble}>
                          <span>{message.reaction}</span>
                        </div>
                      </Tooltip>
                    )}
                  </div>
                )}

                {message.reaction &&
                  !showSelectMessageCheckbox &&
                  message.isPrivate && (
                    <Tooltip title="Reação recebida" placement="bottom">
                      <div className={classes.reactionBubble}>
                        <span>{message.reaction}</span>
                      </div>
                    </Tooltip>
                  )}
              </div>
            </React.Fragment>
          );
        }
      });
      return viewMessagesList;
    }
    return null;
  };

  useEffect(() => {
    if (
      messagesList.length > 0 &&
      !loadingMore &&
      !loading &&
      pageNumber === 1
    ) {
      const timer = setTimeout(() => {
        scrollToBottom();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [messagesList, loadingMore, loading, pageNumber]);

  const renderDailyTimestamps = (message, index) => {
    if (index === 0) {
      return (
        <DailyTimestamp
          key={`timestamp-${message.id}`}
          date={messagesList[index].createdAt}
        />
      );
    } else if (index < messagesList.length - 1) {
      let messageDay = parseISO(messagesList[index].createdAt);
      let previousMessageDay = parseISO(messagesList[index - 1].createdAt);

      if (!isSameDay(messageDay, previousMessageDay)) {
        return (
          <DailyTimestamp
            key={`timestamp-${message.id}`}
            date={messagesList[index].createdAt}
          />
        );
      }
    } else if (index === messagesList.length - 1) {
      return (
        <div
          key={`ref-${message.id}`}
          ref={lastMessageRef}
          style={{ float: "left", clear: "both" }}
        />
      );
    }
  };

  const renderTicketsSeparator = (message, index, currentProcessedMessages) => {
    if (index === 0) return null;

    const previousItem = currentProcessedMessages[index - 1];
    let lastTicketId;

    if (previousItem) {
      if (previousItem.type === "mediaGroup") {
        lastTicketId =
          previousItem.messages[0]?.ticketId ||
          previousItem.messages[0]?.ticket?.id;
      } else {
        lastTicketId =
          previousItem.message?.ticketId || previousItem.message?.ticket?.id;
      }
    }

    const currentTicketId = message.ticketId || message.ticket?.id;

    const hasPrev = lastTicketId !== undefined && lastTicketId !== null;
    const hasCurr = currentTicketId !== undefined && currentTicketId !== null;
    if (hasPrev && hasCurr && currentTicketId !== lastTicketId) {
      return (
        <TicketSeparator
          key={`separator-${message.id}`}
          ticketId={currentTicketId}
          queueName={message.ticket?.queue?.name}
        />
      );
    }
    return null;
  };

  const renderMessageDivider = (message, index) => {
    if (index < messagesList.length && index > 0) {
      let messageUser = messagesList[index].fromMe;
      let previousMessageUser = messagesList[index - 1].fromMe;
      if (messageUser !== previousMessageUser) {
        return (
          <span style={{ marginTop: 16 }} key={`divider-${message.id}`}></span>
        );
      }
    }
  };

  return (
    <div
      className={classes.messagesListWrapper}
      onDragEnter={(e) => handleDrag(e, setDragActive)}
      ref={messagesListRef}
    >
      {/* Barra de navegação de busca */}
      {searchTerm && (
        <div className={classes.searchNavigationBar}>
          <div className={classes.searchNavigationText}>
            <SearchIcon style={{ fontSize: 18, color: "#666" }} />
            <span className={classes.searchNavigationTerm} title={searchTerm}>
              {searchTerm}
            </span>
            <span className={classes.searchNavigationCount}>
              {matchingMessageIds.length > 0 
                ? `${currentMatchIndex + 1} de ${matchingMessageIds.length}`
                : "0 resultados"
              }
            </span>
          </div>
          
          <Tooltip title="Anterior (mais antigo)">
            <span>
              <IconButton
                className={classes.searchNavigationButton}
                onClick={navigateToPrevMatch}
                disabled={matchingMessageIds.length <= 1}
                size="small"
              >
                <KeyboardArrowUp fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          
          <Tooltip title="Próximo (mais recente)">
            <span>
              <IconButton
                className={classes.searchNavigationButton}
                onClick={navigateToNextMatch}
                disabled={matchingMessageIds.length <= 1}
                size="small"
              >
                <KeyboardArrowDown fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          
          <Tooltip title="Fechar busca">
            <IconButton
              className={classes.searchNavigationClose}
              onClick={clearSearch}
              size="small"
            >
              ✕
            </IconButton>
          </Tooltip>
        </div>
      )}

      {dragActive && (
        <div
          className={classes.dragElement}
          onDragEnter={(e) => handleDrag(e, setDragActive)}
          onDragLeave={(e) => handleDrag(e, setDragActive)}
          onDragOver={(e) => handleDrag(e, setDragActive)}
          onDrop={(e) => handleDrop(e, setDragActive, onDrop)}
        >
          <GetApp style={{ fontSize: 40, marginBottom: 10 }} />
          Solte o arquivo aqui
        </div>
      )}

      <MessageOptionsMenu
        message={selectedMessage}
        anchorEl={anchorEl}
        menuOpen={messageOptionsMenuOpen}
        handleClose={handleCloseMessageOptionsMenu}
        isGroup={isGroup}
        whatsappId={whatsappId}
        queueId={queueId}
        handleEditMessage={handleEditMessage}
      />

      <div
        id="messagesList"
        className={classes.messagesList}
        onScroll={handleScroll}
      >
        {messagesList.length > 0
          ? renderMessages()
          : !loading && (
              <div className={classes.greetting}>
                {i18n.t("messagesList.body.greeting") ||
                  "Diga olá para seu novo contato!"}
              </div>
            )}
      </div>

      <Zoom in={showScrollUpButton}>
        <Tooltip title="Ir para o topo" placement="left">
          <IconButton
            className={`${classes.scrollButtons} ${classes.scrollUpButtonAbs}`}
            color="primary"
            onClick={scrollToTop}
            disableRipple
          >
            <VerticalAlignTop />
          </IconButton>
        </Tooltip>
      </Zoom>
      <Zoom in={showScrollDownButton}>
        <Tooltip title="Ir para o fim" placement="left">
          <IconButton
            className={`${classes.scrollButtons} ${classes.scrollDownButtonAbs}`}
            color="primary"
            onClick={scrollToBottom}
            disableRipple
          >
            <VerticalAlignBottom />
          </IconButton>
        </Tooltip>
      </Zoom>

      {channel !== "whatsapp" && channel !== undefined && (
        <div className={classes.metaContainer}>
          {channel === "website" ? (
            <Language style={{ color: "#1976d2" }} />
          ) : channel === "facebook" ? (
            <Facebook style={{ color: "#3b5998" }} />
          ) : (
            <Instagram style={{ color: "#c13584" }} />
          )}
          <span className={classes.metaText}>
            {channel === "website" ? (
              websiteUrl ? (() => {
                try {
                  // Garantir que a URL tenha protocolo
                  const urlWithProtocol = websiteUrl.startsWith('http://') || websiteUrl.startsWith('https://') 
                    ? websiteUrl 
                    : `https://${websiteUrl}`;
                  const url = new URL(urlWithProtocol);
                  const domain = url.hostname.replace(/^www\./, '');
                  return `Mensagem recebida do site ${domain}`;
                } catch (e) {
                  // Se não conseguir fazer parse, usar a URL original
                  return `Mensagem recebida do site ${websiteUrl.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0]}`;
                }
              })() : (
                "Mensagem recebida do site"
              )
            ) : (
              "Você tem 24h para responder após receber uma mensagem, de acordo com as políticas da Meta."
            )}
          </span>
        </div>
      )}

      {loading && (
        <div>
          <CircularProgress className={classes.circleLoading} />
        </div>
      )}
    </div>
  );
};

export default MessagesList;
