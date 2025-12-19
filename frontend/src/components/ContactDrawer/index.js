import React, { useEffect, useState, useContext } from "react";

import { makeStyles, useTheme } from "@material-ui/core/styles";
import Typography from "@material-ui/core/Typography";
import IconButton from "@material-ui/core/IconButton";
import Drawer from "@material-ui/core/Drawer";
import Link from "@material-ui/core/Link";
import Button from "@material-ui/core/Button";
import Avatar from "@material-ui/core/Avatar";
import Paper from "@material-ui/core/Paper";
import Box from "@material-ui/core/Box";
import Tooltip from "@material-ui/core/Tooltip";
import Chip from "@material-ui/core/Chip";
import Badge from "@material-ui/core/Badge";
import Fade from "@material-ui/core/Fade";
import Menu from "@material-ui/core/Menu";
import MenuItem from "@material-ui/core/MenuItem";
import ListItemText from "@material-ui/core/ListItemText";
import CircularProgress from "@material-ui/core/CircularProgress";
import clsx from "clsx";

import {
  X,
  Edit,
  ChevronDown,
  ChevronUp,
  Info,
  Copy,
  Phone,
  Mail,
  User,
  Wallet,
  ClipboardList,
  Ban,
  CheckCircle,
  Plus,
} from "lucide-react";

import formatSerializedId from "../../utils/formatSerializedId";
import { i18n } from "../../translate/i18n";
import ModalImageCors from "../ModalImageCors";
import { resolveContactAvatar } from "../../utils/avatar";
import ContactDrawerSkeleton from "../ContactDrawerSkeleton";
import MarkdownWrapper from "../MarkdownWrapper";
import ContactModal from "../ContactModal";
import { ContactNotes } from "../ContactNotes";

import { AuthContext } from "../../context/Auth/AuthContext";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import toastError from "../../errors/toastError";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { TagsKanbanContainer } from "../TagsKanbanContainer";

const drawerWidth = 300;

const useStyles = makeStyles((theme) => ({
  drawer: {
    width: drawerWidth,
    flexShrink: 0,
    zIndex: theme.zIndex.drawer + 1,
    "& .MuiBackdrop-root": {
      opacity: "0.3 !important",
    },
    "& .MuiDrawer-paper": {
      width: drawerWidth,
      position: "relative",
    },
  },
  drawerFixed: {
    width: drawerWidth,
    height: "100%",
    "& .MuiDrawer-paper": {
      width: drawerWidth,
    },
  },
  drawerPaper: {
    width: drawerWidth,
    display: "flex",
    flexDirection: "column",
    borderRadius: "16px 0 0 16px",
    boxShadow:
      theme.palette.type === "dark"
        ? "0 0 20px rgba(0, 0, 0, 0.5)"
        : "0 0 20px rgba(0, 0, 0, 0.1)",
    height: "100%",
    padding: 0,
    backgroundColor: theme.palette.background.paper,
    [theme.breakpoints.down("xs")]: {
      width: "100%",
      borderRadius: 0,
    },
  },
  drawerPaperPinned: {
    width: "100% !important",
    height: "100%",
    borderRadius: 0,
    borderTopRightRadius: "12px",
    borderBottomRightRadius: "12px",
    boxShadow: "none",
    borderLeft: `1px solid ${theme.palette.divider}`,
  },
  header: {
    display: "flex",
    borderBottom: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    alignItems: "center",
    padding: theme.spacing(2.5, 2),
    minHeight: "50px",
    justifyContent: "space-between",
    flexShrink: 0,
  },
  headerTitle: {
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(1),
      color: theme.palette.primary.main,
      fontSize: "1.2rem",
    },
  },
  headerTitleText: {
    fontSize: "0.9rem",
    fontWeight: 500,
  },
  content: {
    display: "flex",
    backgroundColor: theme.palette.background.paper,
    flexDirection: "column",
    height: "100%",
    flex: 1,
    overflowY: "auto",
    padding: theme.spacing(1),
    gap: theme.spacing(1),
    ...theme.scrollbarStyles,
  },
  profileSection: {
    position: "relative",
    padding: 0,
    borderRadius: 12,
    overflow: "visible",
    backgroundColor: theme.palette.background.contrast,
    boxShadow: theme.palette.shadow.light,
    flexShrink: 0,
    border: `1px solid ${theme.palette.divider}`,
  },
  profileHeader: {
    height: "60px",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    background: theme.palette.gradients.primary,
    position: "relative",
    overflow: "hidden",
    "&::before": {
      content: '""',
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      background:
        "url(\"data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='%23ffffff' fill-opacity='0.1' fill-rule='evenodd'/%3E%3C/svg%3E\")",
      backgroundSize: "cover",
      opacity: 0.3,
    },
  },
  chatbotButton: {
    position: "absolute",
    top: theme.spacing(0.5),
    right: theme.spacing(0.5),
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    backdropFilter: "blur(8px)",
    color: "#fff",
    borderRadius: 8,
    padding: 4,
    "& svg": {
      fontSize: "1rem",
    },
    "&:hover": {
      backgroundColor: "rgba(255, 255, 255, 0.25)",
      transform: "scale(1.05)",
    },
  },
  avatarWrapper: {
    position: "absolute",
    left: "50%",
    transform: "translateX(-50%)",
    top: "20px",
    display: "flex",
    justifyContent: "center",
    zIndex: 5,
  },
  avatarBadge: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    border: `2px solid ${theme.palette.background.paper}`,
    backgroundColor: (props) =>
      props.hasResponsibleUser
        ? theme.palette.success.main
        : theme.palette.error.main,
  },
  profileAvatar: {
    width: "72px",
    height: "72px",
    border: `3px solid ${theme.palette.background.paper}`,
    boxShadow: theme.palette.shadow.light,
    cursor: "pointer",
  },
  profileInfo: {
    padding: theme.spacing(4.5, 1.5, 1.5, 1.5),
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  contactName: {
    fontWeight: 600,
    marginBottom: theme.spacing(0.5),
    wordBreak: "break-word",
    cursor: "pointer",
    textAlign: "center",
    fontSize: "1rem",
    "&:hover": {
      color: theme.palette.primary.main,
    },
  },
  statusChip: {
    marginBottom: theme.spacing(1.5),
    borderRadius: 12,
    fontWeight: 500,
    fontSize: "0.7rem",
    height: 24,
    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
  },
  contactLinks: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    gap: theme.spacing(0.7),
    marginBottom: theme.spacing(1.5),
  },
  contactLink: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(0.8, 1.5),
    borderRadius: 8,
    fontSize: "0.8rem",
    textDecoration: "none",
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255, 255, 255, 0.07)"
        : "rgba(0, 0, 0, 0.04)",
    color: theme.palette.primary.main,
    border: `1px solid ${
      theme.palette.type === "dark"
        ? "rgba(255, 255, 255, 0.1)"
        : "rgba(0, 0, 0, 0.05)"
    }`,
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.1)"
          : "rgba(0, 0, 0, 0.08)",
    },
    "& svg": {
      marginRight: theme.spacing(1),
      fontSize: "1rem",
    },
  },
  buttonContainer: {
    display: "flex",
    width: "100%",
    gap: theme.spacing(1),
    marginTop: theme.spacing(0.5),
  },
  actionButton: {
    borderRadius: 8,
    padding: theme.spacing(0.7),
    fontSize: "0.75rem",
    minHeight: "32px",
    fontWeight: 500,
    textTransform: "none",
    boxShadow: "none",
    "&:hover": {
      boxShadow: theme.palette.shadow.light,
    },
    "& .MuiButton-startIcon": {
      marginRight: theme.spacing(0.5),
      "& svg": {
        fontSize: "1rem",
      },
    },
  },
  sectionContainer: {
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: theme.palette.background.contrast,
    boxShadow: theme.palette.shadow.light,
    display: "flex",
    flexDirection: "column",
    border: `1px solid ${theme.palette.divider}`,
    "&:hover": {
      boxShadow: theme.palette.shadow.medium,
    },
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(1, 1.5),
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(0, 0, 0, 0.2)"
        : "rgba(0, 0, 0, 0.05)",
    borderBottom: `1px solid ${theme.palette.divider}`,
    justifyContent: "space-between",
    "& .leftContent": {
      display: "flex",
      alignItems: "center",
      "& svg": {
        marginRight: theme.spacing(0.5),
        color: theme.palette.primary.main,
        fontSize: "1rem",
      },
    },
  },
  sectionTitle: {
    fontWeight: 600,
    margin: 0,
    fontSize: "0.85rem",
  },
  sectionContent: {
    padding: theme.spacing(0.5),
    minHeight: 0,
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  extraInfoItem: {
    position: "relative",
    padding: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
    borderRadius: 8,
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(0, 0, 0, 0.2)"
        : "rgba(0, 0, 0, 0.03)",
    border: `1px solid ${theme.palette.divider}`,
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(0, 0, 0, 0.3)"
          : "rgba(0, 0, 0, 0.05)",
      boxShadow: theme.palette.shadow.light,
    },
    "&:last-child": {
      marginBottom: 0,
    },
  },
  infoTitle: {
    fontWeight: 600,
    marginBottom: theme.spacing(0.5),
    paddingRight: theme.spacing(3),
    fontSize: "0.8rem",
  },
  infoContent: {
    marginTop: theme.spacing(0.5),
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    overflow: "hidden",
  },
  truncated: {
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  copyButton: {
    position: "absolute",
    top: theme.spacing(0.5),
    right: theme.spacing(0.5),
    padding: 4,
    "& svg": {
      fontSize: "0.9rem",
    },
    color: theme.palette.text.disabled,
    "&:hover": {
      color: theme.palette.primary.main,
      backgroundColor: "transparent",
    },
  },
  noInfoText: {
    padding: theme.spacing(1.5),
    textAlign: "center",
    color: theme.palette.text.primary,
    fontSize: "0.8rem",
    fontStyle: "italic",
  },
  formContainer: {
    marginTop: theme.spacing(1.5),
    padding: theme.spacing(1.5),
    borderRadius: 10,
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255, 255, 255, 0.03)"
        : "rgba(0, 0, 0, 0.02)",
    boxShadow: theme.palette.shadow.light,
  },
  addNotesButton: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    borderRadius: 8,
    padding: 4,
    width: 24,
    height: 24,
    minWidth: 0,
    boxShadow: theme.palette.shadow.light,
    zIndex: 10,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
      boxShadow: theme.palette.shadow.medium,
    },
    "& svg": {
      fontSize: "0.9rem",
    },
  },
  tagsContainer: {
    flexShrink: 0,
  },
  notesSection: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  extraInfoSection: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  drawerContainer: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  extraInfoContent: {
    overflowY: "auto",
    overflowX: "hidden",
    flex: 1,
    ...theme.scrollbarStyles,
  },
  notesContent: {
    overflowX: "hidden",
    width: "100%",
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    ...theme.scrollbarStyles,
  },
}));

const ContactDrawer = ({
  open,
  handleDrawerClose,
  contact,
  ticket,
  loading,
  isPinned = false,
}) => {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [, setBlockingContact] = useState(contact?.active);
  const [showNotesForm, setShowNotesForm] = useState(false);
  const { get } = useCompanySettings();
  const [hideNum, setHideNum] = useState(false);
  const { user } = useContext(AuthContext);
  const [copiedInfoId, setCopiedInfoId] = useState(null);
  const [expandedInfoId, setExpandedInfoId] = useState(null);

  // Estados para carteira
  const [walletMenuAnchor, setWalletMenuAnchor] = useState(null);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [responsibleUser, setResponsibleUser] = useState(null);

  const styleProps = { hasResponsibleUser: !!responsibleUser };
  const classes = useStyles(styleProps);
  const theme = useTheme();

  useEffect(() => {
    async function fetchData() {
      const lgpdHideNumber = await get({
        column: "lgpdHideNumber",
      });

      if (lgpdHideNumber === "enabled") setHideNum(true);
    }
    fetchData();
  }, [get]);

  // Buscar usuário responsável atual e lista de usuários
  useEffect(() => {
    const fetchWalletData = async () => {
      if (!contact?.id) return;

      try {
        // Buscar contato atualizado com wallets
        const { data: contactData } = await api.get(`/contacts/${contact.id}`);
        
        // Se tiver wallets, buscar o primeiro usuário
        if (contactData?.wallets && contactData.wallets.length > 0) {
          const walletId = contactData.wallets[0].id;
          
          // Buscar lista de usuários
          setLoadingUsers(true);
          const { data: usersData } = await api.get('/users', {
            params: { forCarteira: true }
          });
          
          const userList = usersData.users || [];
          setUsers(userList);
          
          // Encontrar o usuário responsável
          const user = userList.find(u => u.id === walletId);
          setResponsibleUser(user || null);
      } else {
          setResponsibleUser(null);
          // Buscar lista de usuários mesmo sem wallet
          setLoadingUsers(true);
          const { data: usersData } = await api.get('/users', {
            params: { forCarteira: true }
          });
          setUsers(usersData.users || []);
        }
      } catch (err) {
        toastError(err);
      } finally {
        setLoadingUsers(false);
      }
    };

    if (open && contact?.id) {
      fetchWalletData();
    }
  }, [open, contact?.id]);

  const handleWalletMenuOpen = (event) => {
    setWalletMenuAnchor(event.currentTarget);
  };

  const handleWalletMenuClose = () => {
    setWalletMenuAnchor(null);
  };

  const handleSelectUser = async (selectedUser) => {
    try {
      await api.put(`/contact-wallet/${contact.id}`, {
        wallets: selectedUser ? [selectedUser.id] : []
      });

      setResponsibleUser(selectedUser);
      toast.success(
        selectedUser
          ? `Carteira atribuída a ${selectedUser.name}`
          : "Carteira removida"
      );
      handleWalletMenuClose();
    } catch (err) {
      toastError(err);
    }
  };

  const handleBlockContact = async (contactId) => {
    try {
      await api.put(`/contacts/block/${contactId}`, { active: false });
      toast.success("Contato bloqueado");
    } catch (err) {
      toastError(err);
    }

    setBlockingContact(true);
  };

  const handleUnBlockContact = async (contactId) => {
    try {
      await api.put(`/contacts/block/${contactId}`, { active: true });
      toast.success("Contato desbloqueado");
    } catch (err) {
      toastError(err);
    }
    setBlockingContact(false);
  };

  const handleInfoClick = (infoId) => {
    setExpandedInfoId(expandedInfoId === infoId ? null : infoId);
  };

  const handleCopyInfo = (value, infoId) => {
    navigator.clipboard.writeText(value);
    setCopiedInfoId(infoId);
    setTimeout(() => setCopiedInfoId(null), 2000);
    toast.success("Texto copiado para a área de transferência");
  };

  const getPhoneNumber = () => {
    if (hideNum && user.profile === "user") {
      return (
        formatSerializedId(contact.number).slice(0, -6) +
        "**-**" +
        contact.number.slice(-2)
      );
    }
    return formatSerializedId(contact.number);
  };

  const handleToggleNotesForm = () => {
    setShowNotesForm(!showNotesForm);
  };

  return (
    <>
      <Drawer
        className={clsx(classes.drawer, {
          [classes.drawerFixed]: isPinned,
        })}
        variant={isPinned ? "permanent" : "temporary"}
        anchor="right"
        open={open || isPinned}
        onClose={isPinned ? undefined : handleDrawerClose}
        classes={{
          paper: clsx(classes.drawerPaper, {
            [classes.drawerPaperPinned]: isPinned,
          }),
        }}
        ModalProps={{
          style: { position: "fixed", right: 0, left: "auto" },
        }}
      >
        <div className={classes.drawerContainer}>
          <div className={classes.header}>
            <div className={classes.headerTitle}>
              <Info size={18} />
              <Typography
                variant="subtitle1"
                className={classes.headerTitleText}
              >
                {i18n.t("contactDrawer.header")}
              </Typography>
            </div>
            {!isPinned && (
              <IconButton
                onClick={handleDrawerClose}
                size="small"
                style={{ borderRadius: 8, padding: 6 }}
              >
                <X size={18} />
              </IconButton>
            )}
          </div>

          {loading || !contact ? (
            <ContactDrawerSkeleton />
          ) : (
            <div className={classes.content}>
              {/* Perfil do Contato */}
              <Fade in={true} timeout={500}>
                <Paper className={classes.profileSection} elevation={0}>
                  <div className={classes.profileHeader}>
                    <Tooltip title="Selecionar usuário responsável (carteira)">
                      <IconButton
                        className={classes.chatbotButton}
                        onClick={handleWalletMenuOpen}
                        size="small"
                      >
                        <Wallet size={18} />
                      </IconButton>
                    </Tooltip>
                  </div>

                  <div className={classes.avatarWrapper}>
                    <Badge
                      overlap="circular"
                      anchorOrigin={{
                        vertical: "bottom",
                        horizontal: "right",
                      }}
                      badgeContent={<div className={classes.avatarBadge} />}
                    >
                      {resolveContactAvatar(contact, ticket?.channel, ticket) &&
                      resolveContactAvatar(contact, ticket?.channel, ticket) !== "/nopicture.png" &&
                      resolveContactAvatar(contact, ticket?.channel, ticket) !== "/webchat-avatar.svg" ? (
                        <ModalImageCors
                          imageUrl={resolveContactAvatar(contact, ticket?.channel, ticket)}
                          avatarClassName={classes.profileAvatar}
                        />
                      ) : (
                        <Avatar 
                          className={classes.profileAvatar}
                          src={resolveContactAvatar(contact, ticket?.channel, ticket)}
                        >
                          <User size={24} />
                        </Avatar>
                      )}
                    </Badge>
                  </div>

                  <div className={classes.profileInfo}>
                    <Typography variant="h6" className={classes.contactName}>
                      {contact.name || "Sem nome"}
                    </Typography>

                    <Chip
                      icon={responsibleUser ? <CheckCircle size={18} /> : null}
                      label={
                        responsibleUser
                          ? `Carteira Ativa: ${responsibleUser.name}`
                          : "Carteira Inativa"
                      }
                      color={responsibleUser ? "primary" : "default"}
                      size="small"
                      className={classes.statusChip}
                    />

                    <div className={classes.contactLinks}>
                      <Link
                        href={`tel:${contact.number}`}
                        className={classes.contactLink}
                        underline="none"
                      >
                        <Phone size={18} />
                        <Typography variant="body2">
                          {getPhoneNumber()}
                        </Typography>
                      </Link>

                      {contact.email && (
                        <Link
                          href={`mailto:${contact.email}`}
                          className={classes.contactLink}
                          underline="none"
                        >
                          <Mail size={18} />
                          <Typography variant="body2">
                            {contact.email}
                          </Typography>
                        </Link>
                      )}
                    </div>

                    <Box className={classes.buttonContainer}>
                      <Button
                        variant="contained"
                        color="primary"
                        startIcon={<Edit size={18} />}
                        onClick={() => setModalOpen(true)}
                        className={classes.actionButton}
                        fullWidth
                      >
                        Editar
                      </Button>

                      <Button
                        variant="outlined"
                        color="secondary"
                        startIcon={
                          contact.active ? (
                            <Ban size={18} />
                          ) : (
                            <CheckCircle size={18} />
                          )
                        }
                        onClick={() =>
                          contact.active
                            ? handleBlockContact(contact.id)
                            : handleUnBlockContact(contact.id)
                        }
                        className={classes.actionButton}
                        fullWidth
                      >
                        {!contact.active ? "Desbloquear" : "Bloquear"}
                      </Button>
                    </Box>
                  </div>
                </Paper>
              </Fade>

              {/* Tags */}
              <Fade in={true} timeout={600}>
                <Box className={classes.tagsContainer}>
                  <TagsKanbanContainer
                    ticket={ticket}
                    className={classes.sectionContainer}
                  />
                </Box>
              </Fade>

              {/* Observações */}
              <Fade in={true} timeout={700}>
                <div
                  className={`${classes.sectionContainer} ${classes.notesSection}`}
                >
                  <div className={classes.sectionHeader}>
                    <div className="leftContent">
                      <ClipboardList size={20} style={{ fontSize: "1.3rem" }} />
                      <Typography
                        variant="subtitle1"
                        className={classes.sectionTitle}
                      >
                        {i18n.t("ticketOptionsMenu.appointmentsModal.title")}
                      </Typography>
                    </div>
                    <Tooltip title="Adicionar observação">
                      <IconButton
                        className={classes.addNotesButton}
                        onClick={handleToggleNotesForm}
                        size="small"
                      >
                        <Plus size={18} />
                      </IconButton>
                    </Tooltip>
                  </div>
                  <div className={classes.sectionContent}>
                    <div className={classes.notesContent}>
                      <ContactNotes
                        ticket={ticket}
                        showForm={showNotesForm}
                        setShowForm={setShowNotesForm}
                      />
                    </div>
                  </div>
                </div>
              </Fade>

              {/* Informações Extras */}
              <Fade in={true} timeout={800}>
                <div
                  className={`${classes.sectionContainer} ${classes.extraInfoSection}`}
                >
                  <div className={classes.sectionHeader}>
                    <div className="leftContent">
                      <Info size={20} style={{ fontSize: "1.3rem" }} />
                      <Typography
                        variant="subtitle1"
                        className={classes.sectionTitle}
                      >
                        {i18n.t("contactDrawer.extraInfo")}
                      </Typography>
                    </div>
                  </div>

                  <div className={classes.sectionContent}>
                    <div className={classes.extraInfoContent}>
                      {contact?.extraInfo?.length > 0 ? (
                        contact.extraInfo.map((info, index) => (
                          <Fade
                            in={true}
                            timeout={300 + index * 100}
                            key={info.id}
                          >
                            <div className={classes.extraInfoItem}>
                              <Box
                                onClick={() => handleInfoClick(info.id)}
                                style={{ cursor: "pointer" }}
                              >
                                <Typography
                                  variant="subtitle2"
                                  className={classes.infoTitle}
                                >
                                  {info.name}
                                </Typography>

                                <Box
                                  className={`${classes.infoContent} ${
                                    expandedInfoId !== info.id
                                      ? classes.truncated
                                      : ""
                                  }`}
                                >
                                  <MarkdownWrapper>
                                    {info.value}
                                  </MarkdownWrapper>
                                </Box>

                                {info.value.length > 120 && (
                                  <Button
                                    size="small"
                                    color="primary"
                                    startIcon={
                                      expandedInfoId === info.id ? (
                                        <ChevronUp size={18} />
                                      ) : (
                                        <ChevronDown size={18} />
                                      )
                                    }
                                    style={{
                                      marginTop: 4,
                                      padding: 0,
                                      fontSize: "0.7rem",
                                    }}
                                  >
                                    {expandedInfoId === info.id
                                      ? "Ver menos"
                                      : "Ver mais"}
                                  </Button>
                                )}
                              </Box>

                              <Tooltip
                                title={
                                  copiedInfoId === info.id
                                    ? "Copiado!"
                                    : "Copiar"
                                }
                              >
                                <IconButton
                                  className={classes.copyButton}
                                  size="small"
                                  onClick={() =>
                                    handleCopyInfo(info.value, info.id)
                                  }
                                >
                                  <Copy size={18} />
                                </IconButton>
                              </Tooltip>
                            </div>
                          </Fade>
                        ))
                      ) : (
                        <Typography className={classes.noInfoText}>
                          Nenhuma informação adicional
                        </Typography>
                      )}
                    </div>
                  </div>
                </div>
              </Fade>
            </div>
          )}
        </div>

        {contact && (
          <>
          <ContactModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            contactId={contact.id}
          />
            
            {/* Menu de seleção de carteira */}
            <Menu
              anchorEl={walletMenuAnchor}
              open={Boolean(walletMenuAnchor)}
              onClose={handleWalletMenuClose}
              PaperProps={{
                style: {
                  maxHeight: 300,
                  width: 250,
                },
              }}
            >
              {loadingUsers ? (
                <MenuItem disabled>
                  <CircularProgress size={20} style={{ marginRight: 8 }} />
                  <ListItemText primary="Carregando usuários..." />
                </MenuItem>
              ) : (
                <>
                  <MenuItem onClick={() => handleSelectUser(null)}>
                    <ListItemText 
                      primary="Remover carteira" 
                      secondary="Nenhum usuário responsável"
                    />
                  </MenuItem>
                  {users.length > 0 && (
                    <>
                      {users.map((user) => (
                        <MenuItem
                          key={user.id}
                          onClick={() => handleSelectUser(user)}
                          selected={responsibleUser?.id === user.id}
                        >
                          <ListItemText
                            primary={user.name || `Usuário #${user.id}`}
                            secondary={
                              responsibleUser?.id === user.id
                                ? "Responsável atual"
                                : null
                            }
                          />
                          {responsibleUser?.id === user.id && (
                            <CheckCircle size={18} style={{ marginLeft: 8 }} />
                          )}
                        </MenuItem>
                      ))}
                    </>
                  )}
                  {users.length === 0 && !loadingUsers && (
                    <MenuItem disabled>
                      <ListItemText primary="Nenhum usuário disponível" />
                    </MenuItem>
                  )}
                </>
              )}
            </Menu>
          </>
        )}
      </Drawer>
    </>
  );
};

export default ContactDrawer;
