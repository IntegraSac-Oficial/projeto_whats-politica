import React, { useState } from "react";
import {
  Avatar,
  Typography,
  Tooltip,
  IconButton,
  useMediaQuery,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { TagsContainer } from "../TagsContainer";
import TicketBadges from "../TicketBadges";
import { useHistory } from "react-router-dom";
import { ChevronLeft, Pin, PinOff } from "lucide-react";
import { resolveContactAvatar } from "../../utils/avatar";

const useStyles = makeStyles((theme) => ({
  container: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    padding: theme.spacing(1, 1),
    margin: theme.spacing(0.6),
    position: "relative",
    background: theme.palette.background.paper,
    zIndex: 10,
  },
  headerRow: {
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  backButton: {
    marginRight: theme.spacing(1),
    color: theme.palette.primary.main,
    backgroundColor: theme.palette.background.default,
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
    [theme.breakpoints.down("xs")]: {
      marginRight: theme.spacing(0.5),
    },
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: "50%",
    flexShrink: 0,
    marginRight: theme.spacing(2),
  },
  contentSection: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "visible",
    minWidth: 0,
    justifyContent: "center",
  },
  contactInfo: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    overflow: "hidden",
    cursor: "pointer",
  },
  contactName: {
    fontWeight: 600,
    fontSize: "1rem",
    lineHeight: "1",
    color: theme.palette.text.primary,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    display: "flex",
    alignItems: "center",
  },
  ticketInfo: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    overflow: "hidden",
    whiteSpace: "nowrap",
    display: "flex",
    alignItems: "center",
  },
  tagsContainer: {
    display: "flex",
    alignItems: "center",
    marginLeft: theme.spacing(0.5),
    transform: "scale(0.8)",
    transformOrigin: "left center",
    height: 20,
  },
  actionButtons: {
    display: "flex",
    alignItems: "center",
    marginLeft: "auto",
    marginTop: theme.spacing(1),
  },
  infoContainer: {
    display: "flex",
    alignItems: "center",
  },
  pinButton: {
    marginLeft: theme.spacing(0.5),
    marginTop: theme.spacing(0.1),
    color: theme.palette.primary.main,
    "&:hover": {
      backgroundColor: "transparent",
    },
  },
  nameWithPinContainer: {
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  nameContainer: {
    display: "flex",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
}));

const TicketInfo = ({
  contact,
  ticket,
  onClick,
  children,
  isPinned,
  onPinContact,
  onUnpinContact,
}) => {
  const classes = useStyles();
  const history = useHistory();
  const [selecteds, setSelecteds] = useState([]);
  const showPinButton = useMediaQuery("(min-width:1366px)");

  const handleBack = () => {
    history.push("/tickets");
  };

  const handleTagClick = (e) => {
    e.stopPropagation();
  };

  const handlePinClick = (e) => {
    e.stopPropagation();
    if (isPinned && onUnpinContact) {
      onUnpinContact();
    } else if (!isPinned && onPinContact) {
      onPinContact();
    }
  };

  const contactName = contact?.name || "Sem nome";

  return (
    <div className={classes.container}>
      <div className={classes.headerRow}>
        <IconButton
          className={classes.backButton}
          size="small"
          onClick={handleBack}
          aria-label="Voltar"
        >
          <ChevronLeft size={20} />
        </IconButton>

        <Avatar
          className={classes.avatar}
          src={resolveContactAvatar(contact, ticket?.channel, ticket)}
          alt={contactName}
        />

        <div className={classes.contentSection}>
          <div className={classes.contactInfo} onClick={onClick}>
            <div className={classes.nameWithPinContainer}>
              <Tooltip
                title={
                  typeof contactName === "object"
                    ? JSON.stringify(contactName)
                    : contactName
                }
                placement="top-start"
                arrow
              >
                <div className={classes.nameContainer}>
                  <Typography className={classes.contactName}>
                    {contactName}
                  </Typography>
                </div>
              </Tooltip>

              {showPinButton && (onPinContact || onUnpinContact) && (
                <Tooltip
                  title={isPinned ? "Desfixar contato" : "Fixar contato"}
                >
                  <IconButton
                    size="small"
                    className={classes.pinButton}
                    onClick={handlePinClick}
                  >
                    {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                  </IconButton>
                </Tooltip>
              )}
            </div>

            <div className={classes.infoContainer}>
              <Typography className={classes.ticketInfo}>
                Conversa Nº {ticket?.id || ""}
              </Typography>

              {contact && contact.id && (
                <div className={classes.tagsContainer} onClick={handleTagClick}>
                  <TagsContainer
                    contact={contact}
                    selecteds={selecteds}
                    setSelecteds={setSelecteds}
                  />
                </div>
              )}
              <TicketBadges ticket={ticket} />
            </div>
          </div>
        </div>

        {children && <div className={classes.actionButtons}>{children}</div>}
      </div>
    </div>
  );
};

export default TicketInfo;
