import React, { useContext, useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Typography,
  Box,
  makeStyles,
} from "@material-ui/core";
import DeleteIcon from "@material-ui/icons/Delete";
import LocalOfferIcon from "@material-ui/icons/LocalOffer";
import api from "../../services/api";
import { AuthContext } from "../../context/Auth/AuthContext";
import StandardModal from "../ui/StandardModal";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  tableContainer: {
    maxHeight: "50vh",
    "& .MuiTableCell-root": {
      padding: "6px 16px",
    },
    overflow: "auto",
    ...theme.scrollbarStyles,
  },
  stickyHeader: {
    position: "sticky",
    top: 0,
    backgroundColor: theme.palette.background.paper,
    fontWeight: "bold",
    zIndex: 1,
  },
  smallIconButton: {
    padding: 6,
  },
}));

const handleRemoveContactTag = async (contactId, tagId) => {
  await api.delete(`/tags-contacts/${tagId}/${contactId}`);
};

const ContactTagListModal = ({ open, onClose, tag }) => {
  const classes = useStyles();
  const [tagList, setTagList] = useState(tag.contacts);
  const { user, socket } = useContext(AuthContext);

  useEffect(() => {
    const onCompanyTags = (data) => {
      if (data.action === "update" || data.action === "create") {
        if (data.tag.id === tag.id && data.tag?.contacts?.length > 0) {
          setTagList(data.tag.contacts);
        }
        if (data.tag.id === tag.id && data.tag?.contacts?.length === 0) {
          setTagList([]);
          onClose();
        }
      }
    };
    socket.on(`company${user.companyId}-tag`, onCompanyTags);

    return () => {
      socket.off(`company${user.companyId}-tag`, onCompanyTags);
    };
  }, []);

  if (tagList?.length === 0) {
    return null;
  }

  return (
    <StandardModal
      open={open}
      onClose={onClose}
      title={`${tag.name} - ${i18n.t("tagModal.contacts")}`}
      maxWidth="sm"
      titleIcon={<LocalOfferIcon />}
      secondaryButton={{
        text: i18n.t("confirmationModal.buttons.cancel"),
        onClick: onClose,
        color: "secondary",
      }}
      primaryButton={{
        visible: false,
      }}
    >
      <Box>
        <TableContainer component={Paper} className={classes.tableContainer}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell className={classes.stickyHeader}>ID</TableCell>
                <TableCell className={classes.stickyHeader}>
                  {i18n.t("contacts.table.name")}
                </TableCell>
                <TableCell className={classes.stickyHeader}>
                  {i18n.t("contacts.table.number")}
                </TableCell>
                <TableCell className={classes.stickyHeader} align="center">
                  {i18n.t("contacts.table.actions")}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tagList?.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell>{contact.id}</TableCell>
                  <TableCell>{contact.name}</TableCell>
                  <TableCell>{contact.number}</TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      className={classes.smallIconButton}
                      onClick={() => handleRemoveContactTag(contact.id, tag.id)}
                      color="secondary"
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {tagList?.length === 0 && (
          <Typography variant="body2" align="center" style={{ padding: 5 }}>
            {i18n.t("tagModal.noContactsMessage")}
          </Typography>
        )}
      </Box>
    </StandardModal>
  );
};

export default ContactTagListModal;
