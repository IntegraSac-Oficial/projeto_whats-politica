import React, { useState, useEffect } from "react";
import { Box, Typography, Avatar } from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import SmartphoneIcon from "@material-ui/icons/Smartphone";
import PersonIcon from "@material-ui/icons/Person";
import DoneAllIcon from "@material-ui/icons/DoneAll";
import AttachFileIcon from "@material-ui/icons/AttachFile";
import api from "../../services/api";

const useStyles = makeStyles((theme) => ({
  previewWrapper: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
  },
  previewLabel: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    fontWeight: 600,
  },
  phoneFrame: {
    width: 260,
    height: 480,
    backgroundColor: "#1f2c34",
    borderRadius: 28,
    padding: 6,
    boxShadow: "0 8px 32px rgba(0,0,0,0.25), 0 2px 8px rgba(0,0,0,0.15)",
    position: "relative",
    overflow: "hidden",
  },
  phoneNotch: {
    position: "absolute",
    top: 6,
    left: "50%",
    transform: "translateX(-50%)",
    width: 60,
    height: 20,
    backgroundColor: "#1f2c34",
    borderRadius: "0 0 12px 12px",
    zIndex: 10,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    "&::after": {
      content: '""',
      width: 8,
      height: 8,
      backgroundColor: "#374045",
      borderRadius: "50%",
    },
  },
  phoneScreen: {
    width: "100%",
    height: "100%",
    backgroundColor: "#0b141a",
    borderRadius: 22,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
  statusBar: {
    height: 24,
    backgroundColor: "#1f2c34",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    padding: "0 12px",
    fontSize: "0.65rem",
    color: "#aebac1",
    gap: 4,
  },
  chatHeader: {
    backgroundColor: "#1f2c34",
    padding: "8px 10px",
    display: "flex",
    alignItems: "center",
    gap: 10,
    borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  backArrow: {
    color: "#00a884",
    fontSize: 18,
  },
  contactAvatar: {
    width: 34,
    height: 34,
    backgroundColor: "#00a884",
    fontSize: "0.9rem",
  },
  contactInfo: {
    flex: 1,
    minWidth: 0,
  },
  contactName: {
    fontSize: "0.85rem",
    fontWeight: 500,
    color: "#e9edef",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  contactStatus: {
    fontSize: "0.65rem",
    color: "#8696a0",
  },
  chatArea: {
    flex: 1,
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%230b141a'/%3E%3Cg fill='%231f2c34' fill-opacity='0.4'%3E%3Cpath d='M0 0h50v50H0zM50 50h50v50H50zM100 0h50v50h-50zM150 50h50v50h-50zM0 100h50v50H0zM50 150h50v50H50zM100 100h50v50h-50zM150 150h50v50h-50z'/%3E%3C/g%3E%3C/svg%3E")`,
    backgroundSize: "100px 100px",
    padding: 8,
    display: "flex",
    flexDirection: "column",
    overflowY: "auto",
  },
  messageBubble: {
    maxWidth: "85%",
    padding: "6px 8px",
    borderRadius: 6,
    marginBottom: 4,
    position: "relative",
    alignSelf: "flex-end",
    backgroundColor: "#005c4b",
    borderTopRightRadius: 0,
  },
  messageText: {
    fontSize: "0.8rem",
    lineHeight: 1.35,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    color: "#e9edef",
  },
  messageFooter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 3,
    marginTop: 2,
  },
  messageTime: {
    fontSize: "0.6rem",
    color: "rgba(255,255,255,0.6)",
  },
  checkIcon: {
    fontSize: 14,
    color: "#53bdeb",
  },
  attachmentBubble: {
    backgroundColor: "#005c4b",
    padding: 8,
    borderRadius: 6,
    marginBottom: 4,
    alignSelf: "flex-end",
    display: "flex",
    alignItems: "center",
    gap: 6,
    borderTopRightRadius: 0,
    maxWidth: "85%",
  },
  attachmentImage: {
    width: "100%",
    maxWidth: 200,
    borderRadius: 4,
    objectFit: "cover",
  },
  attachmentIcon: {
    fontSize: 16,
    color: "#00a884",
  },
  attachmentName: {
    fontSize: "0.7rem",
    color: "#e9edef",
    maxWidth: 120,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    color: "#8696a0",
    textAlign: "center",
    padding: 16,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
    opacity: 0.4,
    color: "#00a884",
  },
  emptyText: {
    fontSize: "0.7rem",
    lineHeight: 1.4,
  },
  inputBar: {
    backgroundColor: "#1f2c34",
    padding: "6px 8px",
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  inputField: {
    flex: 1,
    backgroundColor: "#2a3942",
    borderRadius: 20,
    padding: "6px 12px",
    fontSize: "0.7rem",
    color: "#8696a0",
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    backgroundColor: "#00a884",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
}));

const WhatsAppPreview = ({ message, contactListId, contact, mediaName, mediaUrl }) => {
  const classes = useStyles();
  const [previewContact, setPreviewContact] = useState(null);
  const [previewMessage, setPreviewMessage] = useState("");

  useEffect(() => {
    const fetchPreviewContact = async () => {
      if (contactListId) {
        try {
          const { data } = await api.get("/contact-list-items", {
            params: { contactListId, pageNumber: 1 },
          });
          if (data.contacts && data.contacts.length > 0) {
            setPreviewContact(data.contacts[0]);
          }
        } catch (err) {
          // Ignorar erro
        }
      }
    };

    if (contactListId && !contact) {
      fetchPreviewContact();
    } else if (contact) {
      setPreviewContact(contact);
    }
  }, [contactListId, contact]);

  useEffect(() => {
    if (message && previewContact) {
      let processedMessage = message
        .replace(/{nome}/gi, previewContact.name || "Nome")
        .replace(/{numero}/gi, previewContact.number || "Número")
        .replace(/{email}/gi, previewContact.email || "email@exemplo.com");
      setPreviewMessage(processedMessage);
    } else if (message) {
      setPreviewMessage(
        message
          .replace(/{nome}/gi, "Marcos Silva")
          .replace(/{numero}/gi, "11987654321")
          .replace(/{email}/gi, "marcos@exemplo.com")
      );
    } else {
      setPreviewMessage("");
    }
  }, [message, previewContact]);

  const displayName = previewContact?.name || "Contato";

  return (
    <Box className={classes.previewWrapper}>
      <Box className={classes.phoneFrame}>
        <Box className={classes.phoneNotch} />
        <Box className={classes.phoneScreen}>
          {/* Status Bar */}
          <Box className={classes.statusBar}>
            <span>100%</span>
          </Box>

          {/* Chat Header */}
          <Box className={classes.chatHeader}>
            <Typography className={classes.backArrow}>←</Typography>
            <Avatar className={classes.contactAvatar}>
              <PersonIcon style={{ fontSize: 18 }} />
            </Avatar>
            <Box className={classes.contactInfo}>
              <Typography className={classes.contactName}>{displayName}</Typography>
              <Typography className={classes.contactStatus}>online</Typography>
            </Box>
          </Box>

          {/* Chat Area */}
          <Box className={classes.chatArea}>
            {previewMessage || mediaName ? (
              (() => {
                const isImage = mediaName && mediaName.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i);
                
                // Se houver imagem, mostrar imagem primeiro com texto como legenda
                if (isImage && mediaUrl) {
                  return (
                    <Box className={classes.messageBubble} style={{ padding: 0, flexDirection: "column", alignItems: "stretch" }}>
                      <img 
                        src={mediaUrl} 
                        alt={mediaName}
                        className={classes.attachmentImage}
                        style={{ display: "block", borderTopLeftRadius: 6, borderTopRightRadius: 0 }}
                      />
                      {previewMessage && (
                        <Box style={{ padding: "6px 8px 4px 8px" }}>
                          <Typography className={classes.messageText}>
                            {previewMessage}
                          </Typography>
                        </Box>
                      )}
                      <Box style={{ padding: "0 8px 6px 8px" }}>
                        <Box className={classes.messageFooter}>
                          <Typography className={classes.messageTime}>
                            {new Date().toLocaleTimeString("pt-BR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </Typography>
                          <DoneAllIcon className={classes.checkIcon} />
                        </Box>
                      </Box>
                    </Box>
                  );
                }
                
                // Se houver apenas texto, mostrar texto normalmente
                if (previewMessage && !mediaName) {
                  return (
                    <Box className={classes.messageBubble}>
                      <Typography className={classes.messageText}>
                        {previewMessage}
                      </Typography>
                      <Box className={classes.messageFooter}>
                        <Typography className={classes.messageTime}>
                          {new Date().toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Typography>
                        <DoneAllIcon className={classes.checkIcon} />
                      </Box>
                    </Box>
                  );
                }
                
                // Se houver apenas anexo (não imagem), mostrar anexo
                if (mediaName && !isImage) {
                  return (
                    <Box className={classes.attachmentBubble}>
                      <AttachFileIcon className={classes.attachmentIcon} />
                      <Typography className={classes.attachmentName}>
                        {mediaName}
                      </Typography>
                    </Box>
                  );
                }
                
                return null;
              })()
            ) : (
              <Box className={classes.emptyState}>
                <SmartphoneIcon className={classes.emptyIcon} />
                <Typography className={classes.emptyText}>
                  Digite uma mensagem<br />para visualizar o preview
                </Typography>
              </Box>
            )}
          </Box>

          {/* Input Bar */}
          <Box className={classes.inputBar}>
            <Box className={classes.inputField}>Mensagem</Box>
            <Box className={classes.sendButton}>
              <span style={{ color: "#fff", fontSize: 14 }}>▶</span>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default WhatsAppPreview;
