package api

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"
	"whatsmeow-service/internal/client"

	"github.com/gin-gonic/gin"
	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/proto/waE2E"
	"go.mau.fi/whatsmeow/types"
	"go.mau.fi/whatsmeow/types/events"
)

type StartSessionRequest struct {
	CompanyID int `json:"companyId"`
}

type StopSessionRequest struct {
	Logout bool `json:"logout"`
}

type SendMessageRequest struct {
	To      string                 `json:"to"`
	Message map[string]interface{} `json:"message"`
	Options map[string]interface{} `json:"options"`
}

// startSession inicia uma sessão WhatsApp
func (s *Server) startSession(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	// Log para confirmar que está usando WhatsMeow
	fmt.Printf("[WhatsMeow] Iniciando sessão para WhatsApp ID: %d\n", whatsappID)

	var req StartSessionRequest
	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verificar se já existe cliente
	existingClient := s.clientManager.GetClient(whatsappID)
	if existingClient != nil && existingClient.IsConnected() {
		c.JSON(http.StatusOK, gin.H{"status": "connected"})
		return
	}

	// Criar novo cliente
	client, err := client.NewClient(whatsappID, s.config)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Adicionar ao manager
	s.clientManager.AddClient(whatsappID, client)

	// Conectar com timeout (não usar o contexto da requisição para manter a sessão ativa)
	connectCtx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	
	err = client.Connect(connectCtx)
	if err != nil {
		s.clientManager.RemoveClient(whatsappID)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Verificar se precisa de QR Code
	whatsmeowClient := client.GetClient()
	if whatsmeowClient != nil && whatsmeowClient.Store != nil && whatsmeowClient.Store.ID == nil {
		// QR Code será enviado via WebSocket através dos eventos
		c.JSON(http.StatusOK, gin.H{
			"status":  "qrcode",
			"message": "QR code will be sent via WebSocket",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "connected"})
}

// stopSession para uma sessão WhatsApp
func (s *Server) stopSession(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] Parando sessão para WhatsApp ID: %d\n", whatsappID)

	var req StopSessionRequest
	c.BindJSON(&req)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		fmt.Printf("[WhatsMeow] ⚠️ Sessão não encontrada para WhatsApp ID: %d\n", whatsappID)
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	if req.Logout {
		fmt.Printf("[WhatsMeow] 🔓 Fazendo logout para WhatsApp ID: %d\n", whatsappID)
		ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
		defer cancel()
		client.Logout(ctx)
	} else {
		// Se não for logout, apenas disconnect
		fmt.Printf("[WhatsMeow] 📴 Desconectando (sem logout) WhatsApp ID: %d\n", whatsappID)
		client.Disconnect()
	}

	s.clientManager.RemoveClient(whatsappID)
	fmt.Printf("[WhatsMeow] ✅ Sessão parada para WhatsApp ID: %d\n", whatsappID)

	c.JSON(http.StatusOK, gin.H{"status": "stopped"})
}

// getQRCode obtém o QR Code atual
func (s *Server) getQRCode(c *gin.Context) {
	whatsappID, _ := strconv.Atoi(c.Param("id"))
	client := s.clientManager.GetClient(whatsappID)

	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient != nil && whatsmeowClient.Store != nil && whatsmeowClient.Store.ID == nil {
		// QR Code será enviado via WebSocket
		c.JSON(http.StatusOK, gin.H{"qr": ""})
		return
	}

	c.JSON(http.StatusOK, gin.H{"qr": ""})
}

// getStatus obtém o status da conexão
func (s *Server) getStatus(c *gin.Context) {
	whatsappID, _ := strconv.Atoi(c.Param("id"))
	client := s.clientManager.GetClient(whatsappID)

	if client == nil {
		c.JSON(http.StatusOK, gin.H{"status": "DISCONNECTED"})
		return
	}

	if client.IsConnected() {
		c.JSON(http.StatusOK, gin.H{"status": "CONNECTED"})
	} else {
		c.JSON(http.StatusOK, gin.H{"status": "DISCONNECTED"})
	}
}

// getSessionInfo obtém informações da sessão
func (s *Server) getSessionInfo(c *gin.Context) {
	whatsappID, _ := strconv.Atoi(c.Param("id"))
	client := s.clientManager.GetClient(whatsappID)

	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	info := map[string]interface{}{
		"whatsappId": whatsappID,
		"connected":  client.IsConnected(),
		"platform":   "whatsmeow",
	}

	c.JSON(http.StatusOK, info)
}

// pauseSession pausa uma sessão
func (s *Server) pauseSession(c *gin.Context) {
	// TODO: Implementar pausa
	c.JSON(http.StatusNotImplemented, gin.H{"error": "Not implemented yet"})
}

// resumeSession retoma uma sessão pausada
func (s *Server) resumeSession(c *gin.Context) {
	// TODO: Implementar retomada
	c.JSON(http.StatusNotImplemented, gin.H{"error": "Not implemented yet"})
}

// restartSession reinicia uma sessão
func (s *Server) restartSession(c *gin.Context) {
	whatsappID, _ := strconv.Atoi(c.Param("id"))

	// Parar sessão atual
	client := s.clientManager.GetClient(whatsappID)
	if client != nil {
		s.clientManager.RemoveClient(whatsappID)
	}

	// Iniciar nova sessão
	var req StartSessionRequest
	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Reutilizar lógica de startSession
	s.startSession(c)
}

// sendMessage envia uma mensagem
func (s *Server) sendMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	// Log para confirmar que está usando WhatsMeow
	fmt.Printf("[WhatsMeow] Enviando mensagem via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req SendMessageRequest
	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	jid, err := types.ParseJID(req.To)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID"})
		return
	}

	// Construir mensagem baseado no tipo
	// WhatsMeow v0.0.0-20251116104239 - precisamos criar a mensagem corretamente
	// Adicionar timeout para operação de envio
	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()
	
	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}
	
	var resp whatsmeow.SendResponse
	var sentMessage *waE2E.Message // Armazenar mensagem enviada para incluir na resposta

	if text, ok := req.Message["text"].(string); ok {
		// Criar mensagem de texto usando waE2E.Message
		sentMessage = &waE2E.Message{
			Conversation: &text,
		}
		var err error
		resp, err = whatsmeowClient.SendMessage(ctx, jid, sentMessage)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	} else if mediaData, ok := req.Message["media"].(map[string]interface{}); ok {
		// Implementar envio de mídia
		mediaUrl, _ := mediaData["url"].(string)
		mimetype, _ := mediaData["mimetype"].(string)
		caption, _ := mediaData["caption"].(string)

		if mediaUrl == "" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Media URL is required"})
			return
		}

		// Decodificar base64 se for data URL
		var mediaBytes []byte
		if strings.HasPrefix(mediaUrl, "data:") {
			// data:image/png;base64,iVBORw0KGgo...
			parts := strings.Split(mediaUrl, ",")
			if len(parts) != 2 {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid data URL format"})
				return
			}
			var err error
			mediaBytes, err = base64.StdEncoding.DecodeString(parts[1])
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to decode base64: " + err.Error()})
				return
			}
		} else {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Only data URLs are supported for media"})
			return
		}

		// Fazer upload da mídia
		var uploadResp whatsmeow.UploadResponse
		var mediaType whatsmeow.MediaType

		if strings.HasPrefix(mimetype, "image/") {
			mediaType = whatsmeow.MediaImage
		} else if strings.HasPrefix(mimetype, "video/") {
			mediaType = whatsmeow.MediaVideo
		} else if strings.HasPrefix(mimetype, "audio/") {
			mediaType = whatsmeow.MediaAudio
		} else {
			mediaType = whatsmeow.MediaDocument
		}

		// Upload com timeout
		uploadCtx, uploadCancel := context.WithTimeout(ctx, 120*time.Second)
		defer uploadCancel()
		
		uploadResp, err := whatsmeowClient.Upload(uploadCtx, mediaBytes, mediaType)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload media: " + err.Error()})
			return
		}

		// Criar mensagem com mídia
		var waMsg *waE2E.Message
		if strings.HasPrefix(mimetype, "image/") {
			waMsg = &waE2E.Message{
				ImageMessage: &waE2E.ImageMessage{
					URL:           &uploadResp.URL,
					DirectPath:    &uploadResp.DirectPath,
					MediaKey:      uploadResp.MediaKey,
					Mimetype:      &mimetype,
					FileEncSHA256: uploadResp.FileEncSHA256,
					FileSHA256:    uploadResp.FileSHA256,
					FileLength:    &uploadResp.FileLength,
				},
			}
			if caption != "" {
				waMsg.ImageMessage.Caption = &caption
			}
		} else if strings.HasPrefix(mimetype, "video/") {
			waMsg = &waE2E.Message{
				VideoMessage: &waE2E.VideoMessage{
					URL:           &uploadResp.URL,
					DirectPath:    &uploadResp.DirectPath,
					MediaKey:      uploadResp.MediaKey,
					Mimetype:      &mimetype,
					FileEncSHA256: uploadResp.FileEncSHA256,
					FileSHA256:    uploadResp.FileSHA256,
					FileLength:    &uploadResp.FileLength,
				},
			}
			if caption != "" {
				waMsg.VideoMessage.Caption = &caption
			}
		} else if strings.HasPrefix(mimetype, "audio/") {
			waMsg = &waE2E.Message{
				AudioMessage: &waE2E.AudioMessage{
					URL:           &uploadResp.URL,
					DirectPath:    &uploadResp.DirectPath,
					MediaKey:      uploadResp.MediaKey,
					Mimetype:      &mimetype,
					FileEncSHA256: uploadResp.FileEncSHA256,
					FileSHA256:    uploadResp.FileSHA256,
					FileLength:    &uploadResp.FileLength,
				},
			}
		} else {
			// Documento
			waMsg = &waE2E.Message{
				DocumentMessage: &waE2E.DocumentMessage{
					URL:           &uploadResp.URL,
					DirectPath:    &uploadResp.DirectPath,
					MediaKey:      uploadResp.MediaKey,
					Mimetype:      &mimetype,
					FileEncSHA256: uploadResp.FileEncSHA256,
					FileSHA256:    uploadResp.FileSHA256,
					FileLength:    &uploadResp.FileLength,
				},
			}
			// Filename pode ser adicionado via Title se necessário
			if caption != "" {
				waMsg.DocumentMessage.Caption = &caption
			}
		}

		// Enviar mensagem
		sentMessage = waMsg
		resp, err = whatsmeowClient.SendMessage(ctx, jid, waMsg)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to send message: " + err.Error()})
			return
		}
	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Message must have text or media"})
		return
	}

	// Construir resposta com a estrutura da mensagem enviada
	// Serializar a mensagem enviada para JSON para incluir na resposta
	var messageMap map[string]interface{}
	if sentMessage != nil {
		// Converter waE2E.Message para map usando JSON
		msgBytes, err := json.Marshal(sentMessage)
		if err == nil {
			json.Unmarshal(msgBytes, &messageMap)
		} else {
			// Fallback: construir manualmente
			if sentMessage.Conversation != nil {
				messageMap = map[string]interface{}{
					"conversation": *sentMessage.Conversation,
				}
			} else if sentMessage.ExtendedTextMessage != nil {
				messageMap = map[string]interface{}{
					"extendedTextMessage": map[string]interface{}{
						"text": sentMessage.ExtendedTextMessage.Text,
					},
				}
			} else if sentMessage.ImageMessage != nil {
				messageMap = map[string]interface{}{
					"imageMessage": map[string]interface{}{
						"mimetype": sentMessage.ImageMessage.Mimetype,
						"caption":  sentMessage.ImageMessage.Caption,
					},
				}
			} else if sentMessage.VideoMessage != nil {
				messageMap = map[string]interface{}{
					"videoMessage": map[string]interface{}{
						"mimetype": sentMessage.VideoMessage.Mimetype,
						"caption":  sentMessage.VideoMessage.Caption,
					},
				}
			} else if sentMessage.AudioMessage != nil {
				messageMap = map[string]interface{}{
					"audioMessage": map[string]interface{}{
						"mimetype": sentMessage.AudioMessage.Mimetype,
					},
				}
			} else if sentMessage.DocumentMessage != nil {
				messageMap = map[string]interface{}{
					"documentMessage": map[string]interface{}{
						"mimetype": sentMessage.DocumentMessage.Mimetype,
						"caption":  sentMessage.DocumentMessage.Caption,
					},
				}
			}
		}
	}
	
	// Se ainda não tiver messageMap, construir do request
	if messageMap == nil {
		if text, ok := req.Message["text"].(string); ok {
			messageMap = map[string]interface{}{
				"conversation": text,
			}
		}
	}
	
	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}
	
	if messageMap != nil {
		responseData["message"] = messageMap
	}
	
	c.JSON(http.StatusOK, responseData)
}

type DownloadMediaRequest struct {
	Message map[string]interface{} `json:"message"`
}

// downloadMedia baixa uma mídia de uma mensagem
func (s *Server) downloadMedia(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] Download de mídia via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req DownloadMediaRequest
	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Extrair a mensagem de mídia correta
	var downloadable whatsmeow.DownloadableMessage
	var mimetype string
	var filename string

	// Tentar diferentes tipos de mídia
	if imageMsg, ok := req.Message["imageMessage"].(map[string]interface{}); ok {
		downloadable = convertToImageMessage(imageMsg)
		mimetype, _ = imageMsg["mimetype"].(string)
		filename = "image"
	} else if videoMsg, ok := req.Message["videoMessage"].(map[string]interface{}); ok {
		downloadable = convertToVideoMessage(videoMsg)
		mimetype, _ = videoMsg["mimetype"].(string)
		filename = "video"
	} else if audioMsg, ok := req.Message["audioMessage"].(map[string]interface{}); ok {
		downloadable = convertToAudioMessage(audioMsg)
		mimetype, _ = audioMsg["mimetype"].(string)
		filename = "audio"
	} else if docMsg, ok := req.Message["documentMessage"].(map[string]interface{}); ok {
		downloadable = convertToDocumentMessage(docMsg)
		mimetype, _ = docMsg["mimetype"].(string)
		if fn, ok := docMsg["fileName"].(string); ok {
			filename = fn
		} else {
			filename = "document"
		}
	} else if stickerMsg, ok := req.Message["stickerMessage"].(map[string]interface{}); ok {
		downloadable = convertToStickerMessage(stickerMsg)
		mimetype, _ = stickerMsg["mimetype"].(string)
		filename = "sticker"
	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No supported media message found"})
		return
	}

	if downloadable == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to parse media message"})
		return
	}

	// Baixar a mídia
	ctx := c.Request.Context()
	mediaBytes, err := whatsmeowClient.Download(ctx, downloadable)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Falha ao baixar mídia (WhatsApp ID %d): %v | payload=%+v\n", whatsappID, err, downloadable)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to download media: " + err.Error()})
		return
	}

	// Retornar em base64
	base64Media := base64.StdEncoding.EncodeToString(mediaBytes)

	c.JSON(http.StatusOK, gin.H{
		"data":     base64Media,
		"mimetype": mimetype,
		"filename": filename,
	})
}

// Funções auxiliares para converter mapas em mensagens tipadas
func convertToImageMessage(m map[string]interface{}) whatsmeow.DownloadableMessage {
	msg := &waE2E.ImageMessage{}
	if url, ok := getStringField(m, "url", "URL"); ok {
		msg.URL = &url
	}
	if directPath, ok := getStringField(m, "directPath", "DirectPath"); ok {
		msg.DirectPath = &directPath
	}
	if mediaKey := decodeBase64Field(m, "mediaKey", "MediaKey"); len(mediaKey) > 0 {
		msg.MediaKey = mediaKey
	}
	if encSha256 := decodeBase64Field(m, "fileEncSha256", "fileEncSHA256"); len(encSha256) > 0 {
		msg.FileEncSHA256 = encSha256
	}
	if sha256 := decodeBase64Field(m, "fileSha256", "fileSHA256"); len(sha256) > 0 {
		msg.FileSHA256 = sha256
	}
	if length, ok := getUint64Field(m, "fileLength", "FileLength"); ok {
		l := length
		msg.FileLength = &l
	}
	if mimetype, ok := getStringField(m, "mimetype", "mimeType", "Mimetype", "MimeType"); ok {
		msg.Mimetype = &mimetype
	}
	return msg
}

func convertToVideoMessage(m map[string]interface{}) whatsmeow.DownloadableMessage {
	msg := &waE2E.VideoMessage{}
	if url, ok := getStringField(m, "url", "URL"); ok {
		msg.URL = &url
	}
	if directPath, ok := getStringField(m, "directPath", "DirectPath"); ok {
		msg.DirectPath = &directPath
	}
	if mediaKey := decodeBase64Field(m, "mediaKey", "MediaKey"); len(mediaKey) > 0 {
		msg.MediaKey = mediaKey
	}
	if encSha256 := decodeBase64Field(m, "fileEncSha256", "fileEncSHA256"); len(encSha256) > 0 {
		msg.FileEncSHA256 = encSha256
	}
	if sha256 := decodeBase64Field(m, "fileSha256", "fileSHA256"); len(sha256) > 0 {
		msg.FileSHA256 = sha256
	}
	if length, ok := getUint64Field(m, "fileLength", "FileLength"); ok {
		l := length
		msg.FileLength = &l
	}
	if mimetype, ok := getStringField(m, "mimetype", "mimeType", "Mimetype", "MimeType"); ok {
		msg.Mimetype = &mimetype
	}
	return msg
}

func convertToAudioMessage(m map[string]interface{}) whatsmeow.DownloadableMessage {
	msg := &waE2E.AudioMessage{}
	if url, ok := getStringField(m, "url", "URL"); ok {
		msg.URL = &url
	}
	if directPath, ok := getStringField(m, "directPath", "DirectPath"); ok {
		msg.DirectPath = &directPath
	}
	if mediaKey := decodeBase64Field(m, "mediaKey", "MediaKey"); len(mediaKey) > 0 {
		msg.MediaKey = mediaKey
	}
	if encSha256 := decodeBase64Field(m, "fileEncSha256", "fileEncSHA256"); len(encSha256) > 0 {
		msg.FileEncSHA256 = encSha256
	}
	if sha256 := decodeBase64Field(m, "fileSha256", "fileSHA256"); len(sha256) > 0 {
		msg.FileSHA256 = sha256
	}
	if length, ok := getUint64Field(m, "fileLength", "FileLength"); ok {
		l := length
		msg.FileLength = &l
	}
	if mimetype, ok := getStringField(m, "mimetype", "mimeType", "Mimetype", "MimeType"); ok {
		msg.Mimetype = &mimetype
	}
	return msg
}

func convertToDocumentMessage(m map[string]interface{}) whatsmeow.DownloadableMessage {
	msg := &waE2E.DocumentMessage{}
	if url, ok := getStringField(m, "url", "URL"); ok {
		msg.URL = &url
	}
	if directPath, ok := getStringField(m, "directPath", "DirectPath"); ok {
		msg.DirectPath = &directPath
	}
	if mediaKey := decodeBase64Field(m, "mediaKey", "MediaKey"); len(mediaKey) > 0 {
		msg.MediaKey = mediaKey
	}
	if encSha256 := decodeBase64Field(m, "fileEncSha256", "fileEncSHA256"); len(encSha256) > 0 {
		msg.FileEncSHA256 = encSha256
	}
	if sha256 := decodeBase64Field(m, "fileSha256", "fileSHA256"); len(sha256) > 0 {
		msg.FileSHA256 = sha256
	}
	if length, ok := getUint64Field(m, "fileLength", "FileLength"); ok {
		l := length
		msg.FileLength = &l
	}
	if mimetype, ok := getStringField(m, "mimetype", "mimeType", "Mimetype", "MimeType"); ok {
		msg.Mimetype = &mimetype
	}
	return msg
}

func convertToStickerMessage(m map[string]interface{}) whatsmeow.DownloadableMessage {
	msg := &waE2E.StickerMessage{}
	if url, ok := getStringField(m, "url", "URL"); ok {
		msg.URL = &url
	}
	if directPath, ok := getStringField(m, "directPath", "DirectPath"); ok {
		msg.DirectPath = &directPath
	}
	if mediaKey := decodeBase64Field(m, "mediaKey", "MediaKey"); len(mediaKey) > 0 {
		msg.MediaKey = mediaKey
	}
	if encSha256 := decodeBase64Field(m, "fileEncSha256", "fileEncSHA256"); len(encSha256) > 0 {
		msg.FileEncSHA256 = encSha256
	}
	if sha256 := decodeBase64Field(m, "fileSha256", "fileSHA256"); len(sha256) > 0 {
		msg.FileSHA256 = sha256
	}
	if length, ok := getUint64Field(m, "fileLength", "FileLength"); ok {
		l := length
		msg.FileLength = &l
	}
	if mimetype, ok := getStringField(m, "mimetype", "mimeType", "Mimetype", "MimeType"); ok {
		msg.Mimetype = &mimetype
	}
	return msg
}

func getStringField(m map[string]interface{}, keys ...string) (string, bool) {
	for _, key := range keys {
		if value, ok := m[key]; ok {
			switch v := value.(type) {
			case string:
				return v, true
			case json.Number:
				return v.String(), true
			}
		}
	}
	return "", false
}

func getUint64Field(m map[string]interface{}, keys ...string) (uint64, bool) {
	for _, key := range keys {
		if value, ok := m[key]; ok {
			switch v := value.(type) {
			case float64:
				return uint64(v), true
			case int:
				return uint64(v), true
			case int64:
				return uint64(v), true
			case uint64:
				return v, true
			case json.Number:
				if i, err := v.Int64(); err == nil {
					return uint64(i), true
				}
			case string:
				if parsed, err := strconv.ParseUint(v, 10, 64); err == nil {
					return parsed, true
				}
			}
		}
	}
	return 0, false
}

func decodeBase64Field(m map[string]interface{}, keys ...string) []byte {
	for _, key := range keys {
		if value, ok := m[key]; ok {
			if str, ok := value.(string); ok && str != "" {
				if decoded, err := base64.StdEncoding.DecodeString(str); err == nil {
					return decoded
				}
			}
		}
	}
	return nil
}
