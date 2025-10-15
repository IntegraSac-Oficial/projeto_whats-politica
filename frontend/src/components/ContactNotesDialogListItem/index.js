import React from "react";
import PropTypes from "prop-types";
import { makeStyles } from "@material-ui/core/styles";
import moment from "moment";

import {
  IconButton,
  ListItem,
  ListItemText,
  ListItemAvatar,
  ListItemSecondaryAction,
  Avatar,
  Typography,
  Tooltip,
  Fade
} from "@material-ui/core";

import DeleteIcon from "@material-ui/icons/Delete";
import PersonIcon from "@material-ui/icons/Person";

const useStyles = makeStyles((theme) => ({
  listItem: {
    transition: 'all 0.2s',
    borderRadius: 8,
    margin: theme.spacing(0.3, 0),
    padding: theme.spacing(0.3, 0.5, 0.3, 1),
    width: '100%',
    overflowX: 'hidden',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark'
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(0, 0, 0, 0.04)',
    },
  },
  noteText: {
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    marginBottom: theme.spacing(0.3),
    fontSize: '0.78rem',
    lineHeight: 1.3,
    maxWidth: '100%',
  },
  avatar: {
    backgroundColor: theme.palette.primary.main,
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    width: 28,
    height: 28,
  },
  timestamp: {
    fontSize: '0.65rem',
    color: theme.palette.text.secondary,
    display: 'flex',
    alignItems: 'center',
  },
  deleteButton: {
    color: theme.palette.text.disabled,
    padding: 4,
    width: 24,
    height: 24,
    position: 'absolute',
    top: 2,
    right: 2,
    '&:hover': {
      color: theme.palette.error.main,
      backgroundColor: 'transparent',
    },
    '& svg': {
      fontSize: '0.8rem'
    }
  },
  userName: {
    fontWeight: 500,
    fontSize: '0.7rem',
    color: theme.palette.primary.main,
    marginRight: theme.spacing(0.3),
  },
  noteHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(0.3),
  },
  listItemAvatar: {
    minWidth: 38,
  },
  textContainer: {
    width: '100%',
    maxWidth: '100%',
    overflowWrap: 'break-word',
  }
}));

export default function ContactNotesDialogListItem(props) {
  const { note, deleteItem, editItem } = props;
  const classes = useStyles();

  const handleDelete = (item) => {
    deleteItem(item);
  };

  const handleDoubleClick = () => {
    if (editItem) {
      editItem(note);
    }
  };

  return (
    <Fade in={true} timeout={300}>
      <div style={{ width: '100%' }}>
        <ListItem alignItems="flex-start" className={classes.listItem}>
          <ListItemAvatar className={classes.listItemAvatar}>
            <Avatar className={classes.avatar}>
              <PersonIcon fontSize="small" />
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            disableTypography
            className={classes.textContainer}
            primary={
              <div onDoubleClick={handleDoubleClick}>
                <div className={classes.noteHeader}>
                  <Typography className={classes.userName}>
                    {note.user.name}
                  </Typography>
                  <Typography variant="caption" className={classes.timestamp}>
                    {moment(note.createdAt).format("DD/MM HH:mm")}
                  </Typography>
                </div>
                <Typography
                  component="p"
                  variant="body2"
                  className={classes.noteText}
                  color="textPrimary"
                >
                  {note.note}
                </Typography>
              </div>
            }
          />
          <ListItemSecondaryAction style={{ top: 0, right: 0, position: 'absolute' }}>
            <Tooltip title="Excluir">
              <IconButton
                onClick={() => handleDelete(note)}
                edge="end"
                aria-label="delete"
                className={classes.deleteButton}
                size="small"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </ListItemSecondaryAction>
        </ListItem>
      </div>
    </Fade>
  );
}

ContactNotesDialogListItem.propTypes = {
  note: PropTypes.object.isRequired,
  deleteItem: PropTypes.func.isRequired,
  editItem: PropTypes.func,
};
