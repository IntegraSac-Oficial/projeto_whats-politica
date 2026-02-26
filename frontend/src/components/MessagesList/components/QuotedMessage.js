import React, { useEffect, useRef } from "react";
import { makeStyles } from "@material-ui/core";
import clsx from "clsx";
import ModalImageCors from "../../ModalImageCors";
import ModalVideoCors from "../../ModalVideoCors";
import VcardPreview from "./VcardPreview";
import AudioModal from "../../AudioModal";
import FilePreview from "../../FilePreview";
import { downloadResource } from "../../../utils";
import {
  Image as ImageIcon,
  Videocam,
  InsertDriveFile,
  PhotoCamera,
  Mic,
  MusicNote,
} from "@material-ui/icons";

const useStyles = makeStyles((theme) => ({
  quotedContainerLeft: {
    width: "320px",
    marginBottom: "3px",
    marginTop: "8px",
    padding: "6px 8px",
    overflow: "hidden",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(240, 240, 240, 0.8)"
        : "rgba(29, 40, 47, 0.8)",
    borderRadius: "8px",
    display: "flex",
    borderLeft: "6px solid #388aff",
    position: "relative",
    backdropFilter: "blur(6px)",
    WebkitBackdropFilter: "blur(6px)",
    boxShadow:
      theme.mode === "light"
        ? "0 2px 8px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.5)"
        : "0 2px 8px rgba(0, 0, 0, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
    boxSizing: "border-box",
    [theme.breakpoints.down("xs")]: {
      width: "calc(100% - 0px)",
      maxWidth: "calc(100% - 0px)",
    },
  },

  quotedContainerRight: {
    width: "320px",
    marginBottom: "3px",
    marginTop: "8px",
    padding: "6px 8px",
    overflow: "hidden",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(207, 233, 186, 0.8)"
        : "rgba(2, 81, 68, 0.8)",
    borderRadius: "8px",
    display: "flex",
    borderLeft: "6px solid #35cd96",
    position: "relative",
    backdropFilter: "blur(6px)",
    WebkitBackdropFilter: "blur(6px)",
    boxShadow:
      theme.mode === "light"
        ? "0 2px 8px rgba(0, 0, 0, 0.05), inset 0 0 0 1px rgba(255, 255, 255, 0.5)"
        : "0 2px 8px rgba(0, 0, 0, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.05)",
    boxSizing: "border-box",
    [theme.breakpoints.down("xs")]: {
      width: "calc(100% - 0px)",
      maxWidth: "calc(100% - 0px)",
    },
  },

  quotedMsg: {
    width: "100%",
    height: "auto",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    whiteSpace: "pre-wrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    "-webkit-line-clamp": "2",
    "-webkit-box-orient": "vertical",
    fontSize: "0.9rem",
    padding: 0,
    margin: 0,
  },

  withMediaAndText: {
    display: "flex",
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  textColumn: {
    flex: 1,
    paddingRight: "8px",
    overflow: "hidden",
  },

  mediaColumn: {
    width: "60px",
    height: "60px",
    borderRadius: "4px",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.1)",
  },

  onlyMediaContainer: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },

  mediaLabel: {
    display: "flex",
    alignItems: "center",
    fontSize: "0.85rem",
    fontWeight: 500,
    marginBottom: "4px",
    color: theme.mode === "light" ? "#128c7e" : "#70c4bb",
  },

  mediaIcon: {
    fontSize: "18px",
    marginRight: "4px",
    color: theme.mode === "light" ? "#128c7e" : "#70c4bb",
  },

  mediaPreview: {
    width: "100%",
    height: "160px",
    borderRadius: "8px",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor:
      theme.mode === "light" ? "rgba(0, 0, 0, 0.05)" : "rgba(0, 0, 0, 0.2)",
    backdropFilter: "blur(3px)",
    WebkitBackdropFilter: "blur(3px)",
  },

  imageContent: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: "8px",
    display: "block",
    margin: 0,
    padding: 0,
  },

  thumbnailImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },

  textContent: {
    padding: "2px 0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    display: "-webkit-box",
    "-webkit-line-clamp": "3",
    "-webkit-box-orient": "vertical",
  },

  statusBadge: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
    fontSize: "0.75rem",
    fontWeight: 600,
    color: theme.mode === "light" ? "#25D366" : "#25D366",
    marginBottom: "4px",
    padding: "2px 6px",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(37, 211, 102, 0.1)"
        : "rgba(37, 211, 102, 0.15)",
    borderRadius: "4px",
    width: "fit-content",
  },

  statusIcon: {
    fontSize: "14px",
  },
}));

// Componente separado para renderizar thumbnail de status
const StatusThumbnailImage = ({ statusThumbnail, messageId, classes, className }) => {
  const [imageSrc, setImageSrc] = React.useState(null);
  
  useEffect(() => {
    
    // Garantir que o base64 está completo e válido
    let finalThumbnail = statusThumbnail;
    
    // Se não começa com data:, adicionar
    if (!finalThumbnail.startsWith('data:')) {
      finalThumbnail = `data:image/jpeg;base64,${finalThumbnail}`;
    }
    
    // Extrair apenas a parte base64
    let base64Data = finalThumbnail.includes(',') ? finalThumbnail.split(',')[1] : finalThumbnail.replace(/^data:image\/[^;]+;base64,/, '');
    
    // Remover espaços e quebras de linha
    base64Data = base64Data.replace(/\s/g, '');
    
    // Verificar e corrigir padding (base64 deve ter comprimento múltiplo de 4)
    const paddingNeeded = (4 - (base64Data.length % 4)) % 4;
    if (paddingNeeded > 0) {
      base64Data = base64Data + '='.repeat(paddingNeeded);
    }
    
    // Usar data URI diretamente
    const src = `data:image/jpeg;base64,${base64Data}`;
    setImageSrc(src);
  }, [statusThumbnail]);
  
  if (!imageSrc) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Carregando...</div>;
  }
  
  return (
    <img
      key={`status-thumb-${messageId || 'unknown'}`}
      src={imageSrc}
      alt="Status"
      className={className || classes.imageContent}
      style={{ 
        cursor: 'pointer',
        display: 'block',
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        minHeight: '100px',
        backgroundColor: '#f0f0f0',
        position: 'relative',
        zIndex: 1
      }}
      onError={(e) => {
        e.target.style.border = '2px solid red';
        e.target.style.backgroundColor = '#ffcccc';
      }}
      onLoad={(e) => {
        e.target.style.border = 'none';
      }}
    />
  );
};

const QuotedMessage = ({ message }) => {
  const classes = useStyles();

  // Verificar se a mensagem citada é um status
  const isStatusReply =
    message.quotedMsg?.remoteJid === "status@broadcast";
  
  // Verificar se o status tem thumbnail (imagem em base64)
  // Pode estar no mediaUrl ou no dataJson.statusThumbnail
  const isBase64Image = (url) => url && url.startsWith('data:image');
  
  // Tentar extrair thumbnail do dataJson se existir
  const getStatusThumbnail = () => {
    // Primeiro verificar mediaUrl
    if (isBase64Image(message.quotedMsg?.mediaUrl)) {
      return message.quotedMsg.mediaUrl;
    }
    // Se não, tentar extrair do dataJson
    if (message.quotedMsg?.dataJson) {
      try {
        const dataJson = typeof message.quotedMsg.dataJson === 'string' 
          ? JSON.parse(message.quotedMsg.dataJson) 
          : message.quotedMsg.dataJson;
        
        // Log para debug e validação
        if (isStatusReply && dataJson?.statusThumbnail) {
          const thumbnail = dataJson.statusThumbnail;
          const isValidBase64 = thumbnail && thumbnail.length > 100 && thumbnail.startsWith('data:image');
          
          // Verificar se não está truncado (base64 válido geralmente termina com =, == ou caracteres alfanuméricos)
          const lastChars = thumbnail?.substring(thumbnail.length - 10) || '';
          const hasValidEnding = /[A-Za-z0-9+/=]{1,10}$/.test(lastChars);
          
          // Extrair base64 para validação
          const base64Data = thumbnail.includes(',') ? thumbnail.split(',')[1] : thumbnail.replace(/^data:image\/[^;]+;base64,/, '');
          
          // Verificar se o base64 está completo (deve ter comprimento múltiplo de 4 após padding)
          const paddingNeeded = (4 - (base64Data.length % 4)) % 4;
          const expectedLength = base64Data.length + paddingNeeded;
          const isComplete = paddingNeeded === 0 || base64Data.endsWith('='.repeat(paddingNeeded));
          
          if (thumbnail && isValidBase64) {
            // Tentar decodificar para verificar se é válido
            try {
              // Corrigir padding se necessário
              let correctedBase64 = base64Data;
              if (paddingNeeded > 0) {
                correctedBase64 = base64Data + '='.repeat(paddingNeeded);
              }
              
              const decoded = atob(correctedBase64);
              if (decoded.length > 0) {
                // Reconstruir o data URI com o base64 corrigido
                const correctedThumbnail = `data:image/jpeg;base64,${correctedBase64}`;
                return correctedThumbnail;
              }
            } catch (e) {
              // Ignorar erro silenciosamente
            }
          }
        }
        
        // Fallback: tentar usar statusThumbnail diretamente se existir
        if (dataJson?.statusThumbnail && isBase64Image(dataJson.statusThumbnail)) {
          return dataJson.statusThumbnail;
        }
      } catch (e) {
        // Ignorar erro silenciosamente
      }
    }
    return null;
  };
  
  const statusThumbnail = isStatusReply ? getStatusThumbnail() : null;
  const statusHasThumbnail = !!statusThumbnail;

  const getBasename = (url) => {
    if (!url) return "";
    const urlWithoutQuery = url.split("?")[0];
    const segments = urlWithoutQuery.split("/");
    return segments[segments.length - 1];
  };

  const truncateText = (text, maxLength = 100) => {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  const getMediaType = (mediaType) => {
    switch (mediaType) {
      case "image":
        return {
          icon: <ImageIcon className={classes.mediaIcon} />,
          label: "Foto",
        };
      case "video":
        return {
          icon: <Videocam className={classes.mediaIcon} />,
          label: "Vídeo",
        };
      case "document":
      case "application":
        return {
          icon: <InsertDriveFile className={classes.mediaIcon} />,
          label: "Documento",
        };
      default:
        return {
          icon: <InsertDriveFile className={classes.mediaIcon} />,
          label: "Arquivo",
        };
    }
  };

  // Para status com imagem, verificar se tem thumbnail
  const statusMediaType = message.quotedMsg?.mediaType;
  const isImageOrVideo = statusMediaType === "image" || 
                         statusMediaType === "video" || 
                         statusMediaType === "imageMessage" || 
                         statusMediaType === "videoMessage";
  
  // Verificar se é status de áudio
  const isStatusAudio = isStatusReply && statusMediaType === "audio";

  // Status com thumbnail tem tratamento especial
  const hasMediaAndText =
    !statusHasThumbnail && // Status com thumbnail não entra aqui
    !isStatusAudio && // Áudio não entra aqui
    isImageOrVideo &&
    message.quotedMsg.body &&
    message.quotedMsg.body.trim() !== "" &&
    message.quotedMsg.body.trim() !== "Status com foto" &&
    message.quotedMsg.body.trim() !== "Status com vídeo" &&
    !isBase64Image(message.quotedMsg.mediaUrl) &&
    getBasename(message.quotedMsg.mediaUrl).trim() !==
      message.quotedMsg.body.trim();

  const hasOnlyMedia =
    statusHasThumbnail || // Status com thumbnail sempre exibe como "só mídia"
    isStatusAudio || // Status de áudio exibe como "só mídia"
    (isImageOrVideo &&
     (!message.quotedMsg.body ||
      message.quotedMsg.body.trim() === "" ||
      message.quotedMsg.body.trim() === "Status com foto" ||
      message.quotedMsg.body.trim() === "Status com vídeo" ||
      getBasename(message.quotedMsg.mediaUrl || "").trim() ===
        message.quotedMsg.body.trim()));

  return (
    <div
      className={clsx(classes.quotedContainerLeft, {
        [classes.quotedContainerRight]: message.fromMe,
      })}
    >
      {/* Badge indicando que é resposta a status */}
      {isStatusReply && (
        <div className={classes.statusBadge}>
          {isStatusAudio ? (
            <Mic className={classes.statusIcon} />
          ) : (
            <PhotoCamera className={classes.statusIcon} />
          )}
          <span>Resposta ao Status</span>
        </div>
      )}

      {hasMediaAndText && (
        <div className={classes.withMediaAndText}>
          <div className={classes.textColumn}>
            <div className={classes.textContent}>
              {truncateText(message.quotedMsg.body, 150)}
            </div>
          </div>
          <div className={classes.mediaColumn}>
            {/* Status com thumbnail base64 */}
            {statusHasThumbnail ? (
              <StatusThumbnailImage 
                statusThumbnail={statusThumbnail}
                messageId={message.quotedMsg?.id}
                classes={classes}
                className={classes.thumbnailImage}
              />
            ) : (message.quotedMsg.mediaType === "image" || message.quotedMsg.mediaType === "imageMessage") ? (
              <ModalImageCors
                imageUrl={message.quotedMsg.mediaUrl}
                className={classes.thumbnailImage}
              />
            ) : (message.quotedMsg.mediaType === "video" || message.quotedMsg.mediaType === "videoMessage") ? (
              // Status de vídeo com thumbnail JPEG salvo no disco — renderizar como imagem
              isStatusReply && message.quotedMsg.mediaUrl && message.quotedMsg.mediaUrl.match(/\.(jpg|jpeg|png)(\?.*)?$/i) ? (
                <ModalImageCors
                  imageUrl={message.quotedMsg.mediaUrl}
                  className={classes.thumbnailImage}
                />
              ) : (
                <ModalVideoCors
                  videoUrl={message.quotedMsg.mediaUrl}
                  thumbnail={true}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              )
            ) : null}
          </div>
        </div>
      )}

      {/* Caso: Apenas Mídia (estilo WhatsApp com rótulo) */}
      {hasOnlyMedia && (
        <div className={classes.onlyMediaContainer}>
          <div className={classes.mediaLabel}>
            {isStatusReply ? (
              <>
                {isStatusAudio ? (
                  <Mic className={classes.mediaIcon} />
                ) : (
                  <PhotoCamera className={classes.mediaIcon} />
                )}
                {isStatusAudio ? "Status de Áudio" : "Status"}
              </>
            ) : (
              <>
                {getMediaType(message.quotedMsg.mediaType).icon}
                {getMediaType(message.quotedMsg.mediaType).label}
              </>
            )}
          </div>
          {/* Preview de mídia */}
          {isStatusAudio ? (
            // Status de áudio - mostrar ícone grande e duração
            <div className={classes.mediaPreview} style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              flexDirection: 'column',
              gap: '8px',
              backgroundColor: 'rgba(37, 211, 102, 0.15)',
              padding: '16px'
            }}>
              <Mic style={{ fontSize: 48, color: '#25D366' }} />
              <span style={{ fontSize: '0.9rem', color: '#25D366', fontWeight: 500 }}>
                {message.quotedMsg.body || "Áudio"}
              </span>
            </div>
          ) : (
            <div className={classes.mediaPreview}>
              {/* Status com thumbnail base64 - exibir diretamente */}
              {statusHasThumbnail ? (
                <StatusThumbnailImage 
                  statusThumbnail={statusThumbnail}
                  messageId={message.quotedMsg?.id}
                  classes={classes}
                />
              ) : (message.quotedMsg.mediaType === "image" || message.quotedMsg.mediaType === "imageMessage") ? (
                <ModalImageCors
                  imageUrl={message.quotedMsg.mediaUrl}
                  className={classes.imageContent}
                />
              ) : (message.quotedMsg.mediaType === "video" || message.quotedMsg.mediaType === "videoMessage") ? (
                // Status de vídeo com thumbnail JPEG salvo no disco — renderizar como imagem
                isStatusReply && message.quotedMsg.mediaUrl && message.quotedMsg.mediaUrl.match(/\.(jpg|jpeg|png)(\?.*)?$/i) ? (
                  <ModalImageCors
                    imageUrl={message.quotedMsg.mediaUrl}
                    className={classes.imageContent}
                  />
                ) : (
                <ModalVideoCors
                  videoUrl={message.quotedMsg.mediaUrl}
                  thumbnail={true}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
                )
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Caso: Outros tipos de mensagem */}
      {!hasMediaAndText && !hasOnlyMedia && (
        <div className={classes.quotedMsg}>
          {message.quotedMsg.mediaType === "audio" && (
            <div style={{ display: "flex", alignItems: "center" }}>
              <AudioModal
                url={message.quotedMsg.mediaUrl}
                isQuoted={true}
                contact={message.contact}
              />
            </div>
          )}

          {message.quotedMsg.mediaType === "contactMessage" && (
            <VcardPreview
              contact={message.quotedMsg.body}
              numbers={message.quotedMsg.body}
              queueId={message?.ticket?.queueId}
              whatsappId={message?.ticket?.whatsappId}
              channel={message?.ticket?.channel}
              isQuoted={true}
              fromMe={message.quotedMsg.fromMe}
            />
          )}

          {message.quotedMsg.mediaType === "contactsArrayMessage" && (
            <VcardPreview
              contact={message.quotedMsg.body}
              numbers={message.quotedMsg.body}
              queueId={message?.ticket?.queueId}
              whatsappId={message?.ticket?.whatsappId}
              channel={message?.ticket?.channel}
              isQuoted={true}
              isMultiple={true}
              fromMe={message.quotedMsg.fromMe}
            />
          )}

          {message.quotedMsg.mediaUrl &&
            message.quotedMsg.mediaType !== "image" &&
            message.quotedMsg.mediaType !== "video" &&
            message.quotedMsg.mediaType !== "audio" &&
            message.quotedMsg.mediaType !== "locationMessage" &&
            message.quotedMsg.mediaType !== "contactMessage" &&
            message.quotedMsg.mediaType !== "contactsArrayMessage" && (
              <FilePreview
                filename={getBasename(message.quotedMsg.mediaUrl)}
                url={message.quotedMsg.mediaUrl}
                onDownload={() => downloadResource(message.quotedMsg.mediaUrl)}
                isQuoted
                isDeleted={message.quotedMsg.isDeleted}
              />
            )}

          {message.quotedMsg.mediaType !== "audio" &&
            message.quotedMsg.mediaType !== "application" &&
            message.quotedMsg.mediaType !== "contactMessage" &&
            message.quotedMsg.mediaType !== "contactsArrayMessage" &&
            message.quotedMsg.mediaType !== "image" &&
            message.quotedMsg.mediaType !== "video" &&
            !message.quotedMsg.mediaUrl && (
              <div className={classes.textContent}>
                {truncateText(message.quotedMsg.body)}
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default QuotedMessage;
