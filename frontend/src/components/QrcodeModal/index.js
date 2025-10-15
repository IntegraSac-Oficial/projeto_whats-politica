import React, { useEffect, useState, useContext } from "react";
import QRCode from "qrcode.react";
import toastError from "../../errors/toastError";
import { makeStyles } from "@material-ui/core/styles";
import {
  Dialog,
  DialogContent,
  Typography,
  IconButton,
  CircularProgress,
} from "@material-ui/core";
import { X, Smartphone, Settings, Monitor, QrCode } from "lucide-react";
import api from "../../services/api";

import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  paper: {
    borderRadius: "16px",
    maxWidth: "800px",
    width: "90%",
    margin: "16px",
    overflow: "hidden",
    backgroundColor: theme.palette.background.paper,
    boxShadow:
      theme.palette.mode === "dark" ? theme.shadow?.dark : theme.shadow?.light,
  },
  header: {
    padding: "20px 24px 0 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  closeButton: {
    color: theme.palette.text.secondary,
    padding: "4px",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },
  content: {
    padding: "0 24px 24px 24px",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "32px",
    alignItems: "start",
    [theme.breakpoints.down("md")]: {
      gridTemplateColumns: "1fr",
      gap: "24px",
    },
  },
  leftSection: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    paddingTop: "60px",
    [theme.breakpoints.down("md")]: {
      order: 2,
      paddingTop: "0px",
    },
  },
  rightSection: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    [theme.breakpoints.down("md")]: {
      order: 1,
    },
  },
  title: {
    fontSize: "24px",
    fontWeight: 400,
    color: theme.palette.text.primary,
    lineHeight: 1.3,
  },
  stepsList: {
    listStyle: "none",
    padding: 0,
    margin: 0,
  },
  stepItem: {
    display: "flex",
    alignItems: "center",
    marginBottom: "12px",
    "&:last-child": {
      marginBottom: 0,
    },
  },
  stepNumber: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    backgroundColor: theme.palette.mode === "light" ? "#E3F2FD" : "#1A237E",
    color: theme.palette.mode === "light" ? "#1976D2" : "#90CAF9",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    fontWeight: 600,
    marginRight: "12px",
    flexShrink: 0,
  },
  stepText: {
    fontSize: "14px",
    lineHeight: 1.4,
    color: theme.palette.text.primary,
    flex: 1,
    display: "flex",
    alignItems: "center",
  },
  stepIcon: {
    width: "16px",
    height: "16px",
    marginRight: "8px",
    color: theme.palette.primary.main,
    flexShrink: 0,
  },
  qrContainer: {
    padding: "16px",
    backgroundColor: "#FFFFFF",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.08)",
    border: `1px solid ${
      theme.palette.mode === "light" ? "#E0E0E0" : "#333333"
    }`,
    marginBottom: "12px",
  },
  loadingContainer: {
    width: "240px",
    height: "240px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: "12px",
    boxShadow: "0 2px 12px rgba(0, 0, 0, 0.08)",
    border: `1px solid ${
      theme.palette.mode === "light" ? "#E0E0E0" : "#333333"
    }`,
    marginBottom: "12px",
  },
  loadingText: {
    marginTop: "16px",
    color: theme.palette.text.secondary,
    fontSize: "13px",
  },
  qrFooterText: {
    fontSize: "13px",
    color: theme.palette.text.secondary,
    textAlign: "center",
    maxWidth: "240px",
    lineHeight: 1.3,
  },
  qrWrapper: {
    position: "relative",
    display: "inline-block",
  },
  faviconBox: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "44px",
    height: "44px",
    backgroundColor: "#FFFFFF",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.15)",
    border: "2px solid #FFFFFF",
    zIndex: 10,
  },
  faviconImage: {
    width: "32px",
    height: "32px",
    borderRadius: "4px",
    objectFit: "contain",
  },
}));

const QrcodeModal = ({ open, onClose, whatsAppId }) => {
  const classes = useStyles();
  const [qrCode, setQrCode] = useState("");
  const { user, socket } = useContext(AuthContext);

  useEffect(() => {
    const fetchSession = async () => {
      if (!whatsAppId) return;

      try {
        const { data } = await api.get(`/whatsapp/${whatsAppId}`);
        setQrCode(data.qrcode);
      } catch (err) {
        toastError(err);
      }
    };
    fetchSession();
  }, [whatsAppId]);

  useEffect(() => {
    if (!whatsAppId || !socket || !user?.companyId) return;
    const companyId = user.companyId;

    const onWhatsappData = (data) => {
      if (data.action === "update" && data.session.id === whatsAppId) {
        setQrCode(data.session.qrcode);
      }

      if (data.action === "update" && data.session.qrcode === "") {
        onClose();
      }
    };
    socket.on(`company-${companyId}-whatsappSession`, onWhatsappData);

    return () => {
      socket.off(`company-${companyId}-whatsappSession`, onWhatsappData);
    };
  }, [whatsAppId, onClose, socket, user?.companyId]);

  const steps = [
    {
      number: 1,
      icon: <Smartphone className={classes.stepIcon} />,
      text: `Abra o WhatsApp no seu celular`,
    },
    {
      number: 2,
      icon: <Settings className={classes.stepIcon} />,
      text: `Toque em Mais opções (Android) ou Configurações (iPhone)`,
    },
    {
      number: 3,
      icon: <Monitor className={classes.stepIcon} />,
      text: `Selecione "Dispositivos conectados" e depois "Conectar dispositivo"`,
    },
    {
      number: 4,
      icon: <QrCode className={classes.stepIcon} />,
      text: `Escaneie este QR code para confirmar`,
    },
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        className: classes.paper,
      }}
    >
      <DialogContent style={{ padding: 0 }}>
        <div className={classes.header}>
          <Typography className={classes.title}>Etapas para acessar</Typography>
          <IconButton
            className={classes.closeButton}
            onClick={onClose}
            size="small"
          >
            <X />
          </IconButton>
        </div>

        <div className={classes.content}>
          <div className={classes.leftSection}>
            <ul className={classes.stepsList}>
              {steps.map((step) => (
                <li key={step.number} className={classes.stepItem}>
                  <div className={classes.stepNumber}>{step.number}</div>
                  <div className={classes.stepText}>
                    {step.icon}
                    {step.text}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className={classes.rightSection}>
            {qrCode ? (
              <>
                <div className={classes.qrContainer}>
                  <div className={classes.qrWrapper}>
                    <QRCode
                      value={qrCode}
                      size={240}
                      style={{ display: "block" }}
                    />
                    <div className={classes.faviconBox}>
                      <img
                        src="/android-chrome-192x192.png"
                        alt="Logo"
                        className={classes.faviconImage}
                      />
                    </div>
                  </div>
                </div>
                <Typography className={classes.qrFooterText}>
                  Aponte a câmera do seu celular para esta tela para capturar o
                  código
                </Typography>
              </>
            ) : (
              <div className={classes.loadingContainer}>
                <CircularProgress
                  size={40}
                  thickness={4}
                  style={{ color: "#00a884" }}
                />
                <Typography className={classes.loadingText}>
                  Aguardando QR Code...
                </Typography>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default React.memo(QrcodeModal);
