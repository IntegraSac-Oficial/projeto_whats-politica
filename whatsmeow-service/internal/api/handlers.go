package api

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"reflect"
	"strconv"
	"strings"
	"time"
	"whatsmeow-service/internal/client"

	"github.com/gin-gonic/gin"
	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/proto/waE2E"
	"go.mau.fi/whatsmeow/types"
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

	// Ler body raw para debug (apenas se houver conteúdo)
	if c.Request.ContentLength > 0 {
		bodyBytes, _ := c.GetRawData()
		if len(bodyBytes) > 0 {
			fmt.Printf("[WhatsMeow] Request body recebido (%d bytes): %s\n", len(bodyBytes), string(bodyBytes))
			// Restaurar body para BindJSON
			c.Request.Body = io.NopCloser(bytes.NewReader(bodyBytes))
		}
	}

	var req StartSessionRequest
	if err := c.BindJSON(&req); err != nil {
		fmt.Printf("[WhatsMeow] Erro ao fazer bind JSON: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	
	fmt.Printf("[WhatsMeow] Request parseado - CompanyID: %d\n", req.CompanyID)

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

	// Obter número do telefone do próprio usuário conectado
	// Usa método do Client que tenta Store primeiro, depois banco
	phoneNumber := client.GetPhoneNumber()

	info := map[string]interface{}{
		"whatsappId": whatsappID,
		"connected":  client.IsConnected(),
		"platform":   "whatsmeow",
		"number":     phoneNumber,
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

	// Processar quoted message se presente
	var contextInfo *waE2E.ContextInfo
	if req.Options != nil {
		if quotedData, ok := req.Options["quoted"].(map[string]interface{}); ok {
			fmt.Printf("[WhatsMeow] 📎 Processando mensagem citada (quoted) para WhatsApp ID %d\n", whatsappID)
			
			// Extrair informações da mensagem citada
			var quotedKey map[string]interface{}
			var quotedMessage map[string]interface{}
			
			if keyData, ok := quotedData["key"].(map[string]interface{}); ok {
				quotedKey = keyData
			}
			if msgData, ok := quotedData["message"].(map[string]interface{}); ok {
				quotedMessage = msgData
			}
			
			// Extrair stanzaId (ID da mensagem citada)
			var stanzaId string
			if quotedKey != nil {
				if id, ok := quotedKey["id"].(string); ok {
					stanzaId = id
					fmt.Printf("[WhatsMeow] 📎 StanzaId da mensagem citada: %s\n", stanzaId)
				}
			}
			
			// Construir ContextInfo
			if stanzaId != "" && quotedMessage != nil {
				contextInfo = &waE2E.ContextInfo{
					StanzaID: &stanzaId,
				}
				
				// Converter quotedMessage para waE2E.Message
				// Serializar e deserializar para garantir formato correto
				quotedMsgBytes, err := json.Marshal(quotedMessage)
				if err == nil {
					var quotedWaMsg waE2E.Message
					if err := json.Unmarshal(quotedMsgBytes, &quotedWaMsg); err == nil {
						contextInfo.QuotedMessage = &quotedWaMsg
						fmt.Printf("[WhatsMeow] ✅ ContextInfo construído com sucesso para mensagem citada\n")
					} else {
						fmt.Printf("[WhatsMeow] ⚠️ Erro ao deserializar quotedMessage: %v\n", err)
					}
				} else {
					fmt.Printf("[WhatsMeow] ⚠️ Erro ao serializar quotedMessage: %v\n", err)
				}
				
				// Adicionar remoteJid e participant se disponíveis
				if quotedKey != nil {
					if remoteJid, ok := quotedKey["remoteJid"].(string); ok {
						quotedJid, err := types.ParseJID(remoteJid)
						if err == nil {
							quotedJidStr := quotedJid.String()
							contextInfo.Participant = &quotedJidStr
						}
					}
					if participant, ok := quotedKey["participant"].(string); ok && participant != "" {
						contextInfo.Participant = &participant
					}
				}
			}
		}
	}

	if text, ok := req.Message["text"].(string); ok {
		// Criar mensagem de texto usando waE2E.Message
		sentMessage = &waE2E.Message{
			Conversation: &text,
		}
		
		// Adicionar contextInfo se houver mensagem citada
		if contextInfo != nil {
			// Para mensagens de texto, precisamos usar ExtendedTextMessage para incluir contextInfo
			extendedText := &waE2E.ExtendedTextMessage{
				Text:       &text,
				ContextInfo: contextInfo,
			}
			sentMessage = &waE2E.Message{
				ExtendedTextMessage: extendedText,
			}
			fmt.Printf("[WhatsMeow] 📎 Mensagem de texto com quoted usando ExtendedTextMessage\n")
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
			imageMsg := &waE2E.ImageMessage{
				URL:           &uploadResp.URL,
				DirectPath:    &uploadResp.DirectPath,
				MediaKey:      uploadResp.MediaKey,
				Mimetype:      &mimetype,
				FileEncSHA256: uploadResp.FileEncSHA256,
				FileSHA256:    uploadResp.FileSHA256,
				FileLength:    &uploadResp.FileLength,
			}
			if caption != "" {
				imageMsg.Caption = &caption
			}
			// Adicionar contextInfo se houver mensagem citada
			if contextInfo != nil {
				imageMsg.ContextInfo = contextInfo
				fmt.Printf("[WhatsMeow] 📎 Mensagem de imagem com quoted\n")
			}
			waMsg = &waE2E.Message{
				ImageMessage: imageMsg,
			}
		} else if strings.HasPrefix(mimetype, "video/") {
			videoMsg := &waE2E.VideoMessage{
				URL:           &uploadResp.URL,
				DirectPath:    &uploadResp.DirectPath,
				MediaKey:      uploadResp.MediaKey,
				Mimetype:      &mimetype,
				FileEncSHA256: uploadResp.FileEncSHA256,
				FileSHA256:    uploadResp.FileSHA256,
				FileLength:    &uploadResp.FileLength,
			}
			if caption != "" {
				videoMsg.Caption = &caption
			}
			// Adicionar contextInfo se houver mensagem citada
			if contextInfo != nil {
				videoMsg.ContextInfo = contextInfo
				fmt.Printf("[WhatsMeow] 📎 Mensagem de vídeo com quoted\n")
			}
			waMsg = &waE2E.Message{
				VideoMessage: videoMsg,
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
			docMsg := &waE2E.DocumentMessage{
				URL:           &uploadResp.URL,
				DirectPath:    &uploadResp.DirectPath,
				MediaKey:      uploadResp.MediaKey,
				Mimetype:      &mimetype,
				FileEncSHA256: uploadResp.FileEncSHA256,
				FileSHA256:    uploadResp.FileSHA256,
				FileLength:    &uploadResp.FileLength,
			}
			// Filename pode ser adicionado via Title se necessário
			if caption != "" {
				docMsg.Caption = &caption
			}
			// Adicionar contextInfo se houver mensagem citada
			if contextInfo != nil {
				docMsg.ContextInfo = contextInfo
				fmt.Printf("[WhatsMeow] 📎 Mensagem de documento com quoted\n")
			}
			waMsg = &waE2E.Message{
				DocumentMessage: docMsg,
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

// getContactPicture busca a foto de perfil de um contato
func (s *Server) getContactPicture(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	jidStr := c.Query("jid")
	if jidStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID parameter is required"})
		return
	}

	fmt.Printf("[WhatsMeow] Buscando foto de perfil para WhatsApp ID %d, JID: %s\n", whatsappID, jidStr)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Parse JID
	jid, err := types.ParseJID(jidStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID format"})
		return
	}

	// Buscar informações da foto de perfil
	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	isGroup := strings.HasSuffix(jidStr, "@g.us")
	fmt.Printf("[WhatsMeow] 📸 Buscando foto de perfil para JID %s (grupo: %v, whatsappID: %d)\n", jidStr, isGroup, whatsappID)
	
	// Log detalhado da estrutura GetProfilePictureParams usando reflection
	pictureParams := &whatsmeow.GetProfilePictureParams{}
	t := reflect.TypeOf(*pictureParams)
	fmt.Printf("[WhatsMeow] 🔍 Estrutura GetProfilePictureParams tem %d campos:\n", t.NumField())
	for i := 0; i < t.NumField(); i++ {
		field := t.Field(i)
		value := reflect.ValueOf(*pictureParams).Field(i)
		fmt.Printf("[WhatsMeow]   - %s (%s) = %v\n", field.Name, field.Type, value.Interface())
	}
	
	// Tentar configurar parâmetros baseado no tipo (grupo vs usuário)
	// Usar reflection para definir campos se existirem
	paramsValue := reflect.ValueOf(pictureParams).Elem()
	
	// Tentar definir ExistingID se o campo existir
	if existingIDField := paramsValue.FieldByName("ExistingID"); existingIDField.IsValid() && existingIDField.CanSet() {
		existingIDField.SetString("") // String vazia para forçar busca da foto atual
		fmt.Printf("[WhatsMeow] ✅ Campo ExistingID definido como string vazia\n")
	}
	
	// Para grupos, tentar definir IsCommunity se o campo existir
	if isGroup {
		if isCommunityField := paramsValue.FieldByName("IsCommunity"); isCommunityField.IsValid() && isCommunityField.CanSet() {
			// Tentar com false primeiro (grupos normais não são comunidades)
			isCommunityField.SetBool(false)
			fmt.Printf("[WhatsMeow] ✅ Campo IsCommunity definido como false (grupo normal)\n")
		}
	}
	
	// Log dos parâmetros finais antes da chamada
	fmt.Printf("[WhatsMeow] 🔍 Parâmetros finais antes da chamada: %+v\n", pictureParams)
	fmt.Printf("[WhatsMeow] 🔍 JID parseado: %+v (String: %s, Server: %s, User: %s)\n", 
		jid, jid.String(), jid.Server, jid.User)
	
	// Chamar GetProfilePictureInfo
	pictureInfo, err := whatsmeowClient.GetProfilePictureInfo(ctx, jid, pictureParams)
	if err != nil {
		// Log detalhado do erro
		errStr := err.Error()
		errType := reflect.TypeOf(err).String()
		fmt.Printf("[WhatsMeow] ❌ ERRO DETALHADO ao buscar foto de perfil:\n")
		fmt.Printf("[WhatsMeow]   - Tipo do erro: %s\n", errType)
		fmt.Printf("[WhatsMeow]   - Mensagem: %s\n", errStr)
		fmt.Printf("[WhatsMeow]   - JID: %s\n", jidStr)
		fmt.Printf("[WhatsMeow]   - É grupo: %v\n", isGroup)
		
		// Verificar se é erro de autorização (not-authorized)
		isNotAuthorized := strings.Contains(errStr, "not-authorized") || 
		                   strings.Contains(errStr, "401") ||
		                   strings.Contains(errStr, "unauthorized") ||
		                   strings.Contains(errStr, "forbidden") ||
		                   strings.Contains(errStr, "403")
		
		// Para grupos, tentar novamente com IsCommunity: true se o erro for 401
		// (alguns grupos podem ser tratados como comunidades)
		if isNotAuthorized && isGroup {
			fmt.Printf("[WhatsMeow] 🔄 Tentando novamente com IsCommunity: true (grupo pode ser comunidade)\n")
			
			// Tentar com IsCommunity: true
			paramsValue := reflect.ValueOf(pictureParams).Elem()
			if isCommunityField := paramsValue.FieldByName("IsCommunity"); isCommunityField.IsValid() && isCommunityField.CanSet() {
				isCommunityField.SetBool(true)
				fmt.Printf("[WhatsMeow] ✅ Campo IsCommunity alterado para true\n")
				
				// Tentar novamente
				pictureInfo, err = whatsmeowClient.GetProfilePictureInfo(ctx, jid, pictureParams)
				if err == nil {
					fmt.Printf("[WhatsMeow] ✅ Sucesso na segunda tentativa com IsCommunity: true\n")
					// Continuar com o fluxo normal abaixo
				} else {
					fmt.Printf("[WhatsMeow] ❌ Segunda tentativa também falhou: %v\n", err)
					// Continuar com tratamento de erro abaixo
				}
			}
		}
		
		// Se ainda houver erro após tentativas
		if err != nil {
			if isNotAuthorized && isGroup {
				// Para grupos com erro de autorização após tentativas, retornar como se não existisse
				fmt.Printf("[WhatsMeow] ⚠️ Foto de perfil do grupo %s não autorizada após tentativas (pode ser normal ou configuração de privacidade)\n", jidStr)
				c.JSON(http.StatusOK, gin.H{
					"exists": false,
					"url":    "",
					"error":  "not-authorized",
				})
				return
			}
			
			// Para outros erros ou contatos individuais, logar e retornar erro
			if isNotAuthorized {
				fmt.Printf("[WhatsMeow] ⚠️ Erro de autorização ao buscar foto de perfil para JID %s: %v\n", jidStr, err)
			} else {
				fmt.Printf("[WhatsMeow] ❌ Erro ao buscar foto de perfil para JID %s: %v\n", jidStr, err)
			}
			
			c.JSON(http.StatusOK, gin.H{
				"exists": false,
				"url":    "",
				"error":  errStr,
			})
			return
		}
	}

	// ProfilePictureInfo tem URL, não Exists. Se URL estiver vazia, não existe
	exists := pictureInfo != nil && pictureInfo.URL != ""
	
	if !exists {
		fmt.Printf("[WhatsMeow] ⚠️ Foto de perfil não encontrada para JID %s (URL vazia ou pictureInfo nil)\n", jidStr)
		if pictureInfo == nil {
			fmt.Printf("[WhatsMeow] ⚠️ pictureInfo é nil para JID %s\n", jidStr)
		} else {
			fmt.Printf("[WhatsMeow] ⚠️ pictureInfo.URL está vazia para JID %s\n", jidStr)
			fmt.Printf("[WhatsMeow]   - Type: %s\n", pictureInfo.Type)
			fmt.Printf("[WhatsMeow]   - ID: %s\n", pictureInfo.ID)
		}
		c.JSON(http.StatusOK, gin.H{
			"exists": false,
			"url":    "",
		})
		return
	}

	// Log detalhado da URL encontrada (sem expor completamente por segurança)
	urlPreview := pictureInfo.URL
	if len(urlPreview) > 100 {
		urlPreview = urlPreview[:100] + "..."
	}
	fmt.Printf("[WhatsMeow] ✅ Foto de perfil encontrada para JID %s\n", jidStr)
	fmt.Printf("[WhatsMeow]   - URL: %s\n", urlPreview)
	fmt.Printf("[WhatsMeow]   - Type: %s\n", pictureInfo.Type)
	fmt.Printf("[WhatsMeow]   - ID: %s\n", pictureInfo.ID)
	fmt.Printf("[WhatsMeow]   - É grupo: %v\n", isGroup)

	// Retornar URL da foto
	// IMPORTANTE: A URL do WhatsApp pode expirar rapidamente, o backend deve fazer download imediatamente
	c.JSON(http.StatusOK, gin.H{
		"exists": true,
		"url":    pictureInfo.URL,
	})
}

// getGroupMetadata busca metadados de um grupo
func (s *Server) getGroupMetadata(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	jidStr := c.Query("jid")
	if jidStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID parameter is required"})
		return
	}

	fmt.Printf("[WhatsMeow] Buscando metadados de grupo para WhatsApp ID %d, JID: %s\n", whatsappID, jidStr)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Parse JID
	jid, err := types.ParseJID(jidStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID format"})
		return
	}

	// Verificar se é um grupo (termina com @g.us)
	if !strings.HasSuffix(jidStr, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	// Buscar metadados do grupo
	// Nota: O WhatsMeow pode ter métodos diferentes para buscar metadados de grupos
	// Vamos tentar usar GetGroupInfo se disponível, caso contrário retornar metadados básicos
	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// Tentar buscar metadados do grupo usando o método do WhatsMeow
	// Se o método não existir, retornar metadados básicos baseados no JID
	var metadata map[string]interface{}
	
	// Verificar se o cliente tem o método GetGroupInfo
	// Como não podemos verificar em tempo de compilação, vamos tentar e tratar o erro
	groupInfo, err := whatsmeowClient.GetGroupInfo(ctx, jid)
	if err != nil {
		fmt.Printf("[WhatsMeow] ⚠️ Método GetGroupInfo não disponível ou erro ao buscar metadados do grupo %s: %v\n", jidStr, err)
		fmt.Printf("[WhatsMeow] Retornando metadados básicos para o grupo %s\n", jidStr)
		
		// Retornar metadados básicos quando não conseguir buscar do WhatsApp
		metadata = map[string]interface{}{
			"id":          jid.String(),
			"subject":     jid.User, // Usar parte do JID como nome temporário
			"size":        0,
			"participants": []map[string]interface{}{},
			"creation":    0,
			"owner":       "",
			"desc":        "",
		}
	} else {
		// Converter para formato compatível com Baileys
		participants := make([]map[string]interface{}, 0)
		if groupInfo.Participants != nil {
			for _, p := range groupInfo.Participants {
				// GroupParticipant tem campo JID (types.JID, não ponteiro)
				participantJID := p.JID.String()
				participant := map[string]interface{}{
					"id": participantJID,
				}
				// Verificar se é admin (WhatsMeow pode ter campos diferentes)
				// Por enquanto, vamos retornar sem admin, pode ser adicionado depois
				participants = append(participants, participant)
			}
		}

		// Usar apenas campos que sabemos que existem no GroupInfo
		// Created, Owner e Description podem não existir na estrutura
		metadata = map[string]interface{}{
			"id":          groupInfo.JID.String(),
			"subject":     groupInfo.Name,
			"size":        len(participants),
			"participants": participants,
			"creation":    0, // Campo pode não existir, usar 0 como padrão
			"owner":       "", // Campo pode não existir, usar string vazia
			"desc":        "", // Campo pode não existir, usar string vazia
		}
	}

	c.JSON(http.StatusOK, metadata)
}

// ========== GROUP MANAGEMENT HANDLERS ==========

type CreateGroupRequest struct {
	Subject      string   `json:"subject" binding:"required"`
	Participants []string `json:"participants" binding:"required"`
	Description  string   `json:"description,omitempty"`
}

// createGroup cria um novo grupo
func (s *Server) createGroup(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	var req CreateGroupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if len(req.Participants) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "At least one participant is required"})
		return
	}

	fmt.Printf("[WhatsMeow] 📱 Criando grupo para WhatsApp ID %d - Nome: %s, Participantes: %d\n", whatsappID, req.Subject, len(req.Participants))

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Converter participantes para types.JID
	participants := make([]types.JID, 0)
	for _, p := range req.Participants {
		jid, err := types.ParseJID(p)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid participant JID: %s - %v", p, err)})
			return
		}
		participants = append(participants, jid)
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// Criar grupo usando CreateGroup com ReqCreateGroup struct
	createReq := whatsmeow.ReqCreateGroup{
		Name:         req.Subject,
		Participants: participants,
	}
	groupInfo, err := whatsmeowClient.CreateGroup(ctx, createReq)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao criar grupo: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to create group: %v", err)})
		return
	}

	// Se houver descrição, atualizar usando SetGroupTopic com todos os parâmetros necessários
	// SetGroupTopic(ctx, jid, topic, extraContext, extraAttrs)
	if req.Description != "" {
		err = whatsmeowClient.SetGroupTopic(ctx, groupInfo.JID, req.Description, "", "")
		if err != nil {
			// Log mas não falhar, grupo já foi criado
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao definir descrição do grupo: %v\n", err)
		}
	}

	// Converter para formato compatível com Baileys
	participantsList := make([]map[string]interface{}, 0)
	if groupInfo.Participants != nil {
		for _, p := range groupInfo.Participants {
			participant := map[string]interface{}{
				"id": p.JID.String(),
			}
			// Verificar se é admin (se disponível na estrutura)
			if p.IsAdmin || p.IsSuperAdmin {
				if p.IsSuperAdmin {
					participant["admin"] = "superadmin"
				} else {
					participant["admin"] = "admin"
				}
			}
			participantsList = append(participantsList, participant)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"id":          groupInfo.JID.String(),
		"subject":     groupInfo.Name,
		"desc":        req.Description,
		"participants": participantsList,
		"creation":    0, // Campo pode não estar disponível
		"owner":       "", // Campo pode não estar disponível
		"size":        len(participantsList),
	})
}

type UpdateGroupParticipantsRequest struct {
	GroupID      string   `json:"groupId" binding:"required"`
	Action       string   `json:"action" binding:"required,oneof=add remove promote demote"`
	Participants []string `json:"participants" binding:"required"`
}

// updateGroupParticipants gerencia participantes do grupo (adicionar, remover, promover, rebaixar)
func (s *Server) updateGroupParticipants(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	var req UpdateGroupParticipantsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if len(req.Participants) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "At least one participant is required"})
		return
	}

	fmt.Printf("[WhatsMeow] 👥 Atualizando participantes do grupo - WhatsApp ID: %d, Grupo: %s, Ação: %s, Participantes: %d\n", 
		whatsappID, req.GroupID, req.Action, len(req.Participants))

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Parse group JID
	groupJID, err := types.ParseJID(req.GroupID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid group JID: %v", err)})
		return
	}

	if !strings.HasSuffix(req.GroupID, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	// Converter participantes para types.JID
	participants := make([]types.JID, 0)
	for _, p := range req.Participants {
		jid, err := types.ParseJID(p)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid participant JID: %s - %v", p, err)})
			return
		}
		participants = append(participants, jid)
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// Mapear action para ParticipantChange
	var action whatsmeow.ParticipantChange
	switch req.Action {
	case "add":
		action = whatsmeow.ParticipantChangeAdd
	case "remove":
		action = whatsmeow.ParticipantChangeRemove
	case "promote":
		action = whatsmeow.ParticipantChangePromote
	case "demote":
		action = whatsmeow.ParticipantChangeDemote
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid action. Must be: add, remove, promote, demote"})
		return
	}

	// Atualizar participantes
	result, err := whatsmeowClient.UpdateGroupParticipants(ctx, groupJID, participants, action)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao atualizar participantes: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to update participants: %v", err)})
		return
	}

	// Converter resultado para formato compatível
	response := map[string]interface{}{
		"groupJID":     groupJID.String(),
		"action":       req.Action,
		"participants": req.Participants,
	}

	if result != nil {
		response["result"] = result
	}

	c.JSON(http.StatusOK, response)
}

type UpdateGroupSubjectRequest struct {
	GroupID string `json:"groupId" binding:"required"`
	Subject string `json:"subject" binding:"required"`
}

// updateGroupSubject atualiza o nome do grupo
func (s *Server) updateGroupSubject(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	var req UpdateGroupSubjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] 📝 Atualizando nome do grupo - WhatsApp ID: %d, Grupo: %s, Novo nome: %s\n", 
		whatsappID, req.GroupID, req.Subject)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	groupJID, err := types.ParseJID(req.GroupID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid group JID: %v", err)})
		return
	}

	if !strings.HasSuffix(req.GroupID, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	err = whatsmeowClient.SetGroupName(ctx, groupJID, req.Subject)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao atualizar nome do grupo: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to update group subject: %v", err)})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"groupId": groupJID.String(),
		"subject": req.Subject,
	})
}

type UpdateGroupDescriptionRequest struct {
	GroupID     string `json:"groupId" binding:"required"`
	Description string `json:"description"`
}

// updateGroupDescription atualiza a descrição do grupo
func (s *Server) updateGroupDescription(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	var req UpdateGroupDescriptionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] 📝 Atualizando descrição do grupo - WhatsApp ID: %d, Grupo: %s\n", 
		whatsappID, req.GroupID)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	groupJID, err := types.ParseJID(req.GroupID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid group JID: %v", err)})
		return
	}

	if !strings.HasSuffix(req.GroupID, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	// LIMITAÇÃO DO WHATSMEOW:
	// O WhatsMeow não possui um método específico para atualizar a DESCRIÇÃO do grupo.
	// O método SetGroupTopic() atualiza apenas o TÓPICO/NOME do grupo, não a descrição.
	// A descrição do grupo no WhatsApp é um campo separado que não é suportado diretamente pela API do WhatsMeow.
	
	fmt.Printf("[WhatsMeow] ⚠️ LIMITAÇÃO: WhatsMeow não suporta atualização de descrição de grupo via API.\n")
	fmt.Printf("[WhatsMeow] SetGroupTopic() atualiza apenas o TÓPICO (nome), não a DESCRIÇÃO.\n")
	fmt.Printf("[WhatsMeow] Grupo: %s, Descrição solicitada: %s\n", req.GroupID, req.Description)
	
	// Retornar erro informando que a funcionalidade não está disponível
	c.JSON(http.StatusNotImplemented, gin.H{
		"success": false,
		"error":   "Group description update is not supported by WhatsMeow",
		"message": "WhatsMeow does not provide an API method to update group descriptions. SetGroupTopic() only updates the group topic/name, not the description.",
		"groupId":  groupJID.String(),
	})
}

// listGroups lista todos os grupos dos quais o usuário participa
func (s *Server) listGroups(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 📋 Listando grupos para WhatsApp ID: %d\n", whatsappID)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	groups, err := whatsmeowClient.GetJoinedGroups(ctx)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao listar grupos: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to list groups: %v", err)})
		return
	}

	// Converter para formato compatível com Baileys
	groupsList := make([]map[string]interface{}, 0)
	for _, groupInfo := range groups {
		participants := make([]map[string]interface{}, 0)
		if groupInfo.Participants != nil {
			for _, p := range groupInfo.Participants {
				participant := map[string]interface{}{
					"id": p.JID.String(),
				}
				if p.IsAdmin || p.IsSuperAdmin {
					if p.IsSuperAdmin {
						participant["admin"] = "superadmin"
					} else {
						participant["admin"] = "admin"
					}
				}
				participants = append(participants, participant)
			}
		}

		groupsList = append(groupsList, map[string]interface{}{
			"id":          groupInfo.JID.String(),
			"subject":     groupInfo.Name,
			"desc":        "", // Campo pode não estar disponível
			"participants": participants,
			"creation":    0,
			"owner":       "",
			"size":        len(participants),
		})
	}

	c.JSON(http.StatusOK, groupsList)
}

type LeaveGroupRequest struct {
	GroupID string `json:"groupId" binding:"required"`
}

// leaveGroup faz o bot sair de um grupo
func (s *Server) leaveGroup(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	var req LeaveGroupRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] 🚪 Saindo do grupo - WhatsApp ID: %d, Grupo: %s\n", whatsappID, req.GroupID)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	groupJID, err := types.ParseJID(req.GroupID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid group JID: %v", err)})
		return
	}

	if !strings.HasSuffix(req.GroupID, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	err = whatsmeowClient.LeaveGroup(ctx, groupJID)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao sair do grupo: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to leave group: %v", err)})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"groupId": groupJID.String(),
	})
}

// getGroupInviteCode obtém o código de convite do grupo
func (s *Server) getGroupInviteCode(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	jidStr := c.Query("jid")
	if jidStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID parameter is required"})
		return
	}

	fmt.Printf("[WhatsMeow] 🔗 Obtendo código de convite - WhatsApp ID: %d, Grupo: %s\n", whatsappID, jidStr)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	groupJID, err := types.ParseJID(jidStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid group JID: %v", err)})
		return
	}

	if !strings.HasSuffix(jidStr, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// reset=false para obter o código atual
	inviteLink, err := whatsmeowClient.GetGroupInviteLink(ctx, groupJID, false)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao obter código de convite: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to get invite code: %v", err)})
		return
	}

	// Extrair código do link (formato: https://chat.whatsapp.com/CODE)
	code := inviteLink
	if strings.Contains(inviteLink, "chat.whatsapp.com/") {
		parts := strings.Split(inviteLink, "chat.whatsapp.com/")
		if len(parts) > 1 {
			code = parts[1]
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"groupId":   groupJID.String(),
		"inviteCode": code,
		"inviteUrl": inviteLink,
	})
}

type RevokeGroupInviteRequest struct {
	GroupID string `json:"groupId" binding:"required"`
}

// revokeGroupInvite revoga o código de convite atual e gera um novo
func (s *Server) revokeGroupInvite(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	// Aceitar tanto query param quanto body
	jidStr := c.Query("jid")
	var req RevokeGroupInviteRequest
	if jidStr == "" {
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "JID parameter (query 'jid' or body 'groupId') is required"})
			return
		}
		jidStr = req.GroupID
	}

	fmt.Printf("[WhatsMeow] 🔄 Revogando código de convite - WhatsApp ID: %d, Grupo: %s\n", whatsappID, jidStr)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	groupJID, err := types.ParseJID(jidStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid group JID: %v", err)})
		return
	}

	if !strings.HasSuffix(jidStr, "@g.us") {
		c.JSON(http.StatusBadRequest, gin.H{"error": "JID is not a group"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// reset=true para revogar e gerar novo código
	inviteLink, err := whatsmeowClient.GetGroupInviteLink(ctx, groupJID, true)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao revogar código de convite: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to revoke invite code: %v", err)})
		return
	}

	// Extrair código do link
	code := inviteLink
	if strings.Contains(inviteLink, "chat.whatsapp.com/") {
		parts := strings.Split(inviteLink, "chat.whatsapp.com/")
		if len(parts) > 1 {
			code = parts[1]
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"groupId":      groupJID.String(),
		"newInviteCode": code,
		"newInviteUrl": inviteLink,
	})
}

// getGroupInviteInfo busca informações de um grupo através do código de convite
func (s *Server) getGroupInviteInfo(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	inviteCode := c.Query("code")
	if inviteCode == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Code parameter is required"})
		return
	}

	fmt.Printf("[WhatsMeow] 🔍 Buscando grupo por código de convite - WhatsApp ID: %d, Código: %s\n", whatsappID, inviteCode)

	clientContainer := s.clientManager.GetClient(whatsappID)
	if clientContainer == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := clientContainer.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	groupInfo, err := whatsmeowClient.GetGroupInfoFromLink(ctx, inviteCode)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao buscar grupo por código: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": fmt.Sprintf("Failed to get group info from invite code: %v", err)})
		return
	}

	// Converter para formato compatível com Baileys
	participants := make([]map[string]interface{}, 0)
	if groupInfo.Participants != nil {
		for _, p := range groupInfo.Participants {
			participant := map[string]interface{}{
				"id": p.JID.String(),
			}
			if p.IsAdmin || p.IsSuperAdmin {
				if p.IsSuperAdmin {
					participant["admin"] = "superadmin"
				} else {
					participant["admin"] = "admin"
				}
			}
			participants = append(participants, participant)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"id":          groupInfo.JID.String(),
		"subject":     groupInfo.Name,
		"desc":        "", // Campo pode não estar disponível
		"participants": participants,
		"creation":    0,
		"owner":       "",
		"size":        len(participants),
	})
}

type SendReactionRequest struct {
	MessageKey map[string]interface{} `json:"messageKey"`
	Reaction   string                 `json:"reaction"`
}

// sendReaction envia uma reação a uma mensagem
func (s *Server) sendReaction(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 🔄 Enviando reação via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req SendReactionRequest
	if err := c.BindJSON(&req); err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao fazer bind JSON: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if req.MessageKey == nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "messageKey is required"})
		return
	}

	// Extrair remoteJid, messageId e participant do messageKey
	remoteJidStr, ok := req.MessageKey["remoteJid"].(string)
	if !ok || remoteJidStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or missing remoteJid in messageKey"})
		return
	}

	messageIdStr, ok := req.MessageKey["id"].(string)
	if !ok || messageIdStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid or missing id in messageKey"})
		return
	}

	// Extrair participant (opcional, usado para grupos)
	participantStr, _ := req.MessageKey["participant"].(string)

	// Validar reaction (pode ser emoji ou string vazia para remover)
	reaction := req.Reaction
	if reaction == "" {
		fmt.Printf("[WhatsMeow] 🔄 Removendo reação da mensagem\n")
	} else {
		fmt.Printf("[WhatsMeow] 🔄 Enviando reação: %s\n", reaction)
	}

	// Converter remoteJid string para types.JID
	jid, err := types.ParseJID(remoteJidStr)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao parsear JID: %v\n", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("Invalid remoteJid: %v", err)})
		return
	}

	// Converter messageId string para types.MessageID
	messageID := types.MessageID(messageIdStr)

	// Determinar senderJID corretamente
	// Para grupos: usar participant como sender (remetente da mensagem original)
	// Para chats individuais: usar o próprio jid como sender
	var senderJID types.JID
	if participantStr != "" && participantStr != "null" {
		// É grupo, usar participant como sender
		senderJID, err = types.ParseJID(participantStr)
		if err != nil {
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao parsear participant JID: %v, usando jid como sender\n", err)
			senderJID = jid
		} else {
			fmt.Printf("[WhatsMeow] 📍 Grupo detectado - usando participant como sender: %s\n", senderJID.String())
		}
	} else {
		// Chat individual, usar o próprio jid como sender
		senderJID = jid
		fmt.Printf("[WhatsMeow] 📍 Chat individual - usando jid como sender: %s\n", senderJID.String())
	}

	fmt.Printf("[WhatsMeow] 🔍 Parâmetros da reação:\n")
	fmt.Printf("[WhatsMeow]   - Chat JID: %s\n", jid.String())
	fmt.Printf("[WhatsMeow]   - Sender JID: %s\n", senderJID.String())
	fmt.Printf("[WhatsMeow]   - MessageID: %s\n", messageID)
	fmt.Printf("[WhatsMeow]   - Reaction: %s\n", reaction)
	if participantStr != "" && participantStr != "null" {
		fmt.Printf("[WhatsMeow]   - Participant: %s\n", participantStr)
	}

	// Obter cliente WhatsMeow
	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Criar contexto com timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// Usar BuildReaction para construir a mensagem de reação
	// BuildReaction(chat types.JID, sender types.JID, id types.MessageID, reaction string)
	// chat: JID do chat (grupo ou individual)
	// sender: JID do remetente da mensagem original (participant em grupos, jid em individuais)
	reactionMessage := whatsmeowClient.BuildReaction(jid, senderJID, messageID, reaction)

	// Enviar mensagem de reação
	resp, err := whatsmeowClient.SendMessage(ctx, jid, reactionMessage)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar reação: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Reação enviada com sucesso!\n")
	fmt.Printf("[WhatsMeow]   - ID: %s\n", resp.ID)
	fmt.Printf("[WhatsMeow]   - Timestamp: %v\n", resp.Timestamp)

	// Retornar resposta no mesmo formato que sendMessage para compatibilidade
	// A resposta deve seguir o formato IWhatsAppMessage
	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"reactionMessage": gin.H{
				"text":       reaction,
				"key": gin.H{
					"id":        messageID,
					"remoteJid": jid.String(),
				},
			},
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}

	c.JSON(http.StatusOK, responseData)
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

// sendPollMessage envia uma enquete
func (s *Server) sendPollMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 📊 Enviando enquete via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		fmt.Printf("[WhatsMeow] ❌ Cliente não encontrado para WhatsApp ID: %d\n", whatsappID)
		fmt.Printf("[WhatsMeow] 📋 Clientes disponíveis no manager:\n")
		// Tentar listar clientes disponíveis (se possível)
		c.JSON(http.StatusNotFound, gin.H{
			"error": "Session not found",
			"whatsappId": whatsappID,
			"message": "A sessao do WhatsApp nao esta disponivel. Certifique-se de que a sessao foi iniciada e esta conectada.",
		})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Cliente encontrado para WhatsApp ID: %d\n", whatsappID)

	var req struct {
		To   string `json:"to"`
		Poll struct {
			Name           string   `json:"name"`
			Values         []string `json:"values"`
			SelectableCount int    `json:"selectableCount"`
		} `json:"poll"`
	}

	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] 📊 Dados recebidos - To: %s, Poll Name: %s, Options: %d\n", req.To, req.Poll.Name, len(req.Poll.Values))

	jid, err := types.ParseJID(req.To)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao parsear JID '%s': %v\n", req.To, err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID: " + err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] 📊 JID parseado: %s\n", jid.String())

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// Criar mensagem de enquete
	selectableCount := uint32(req.Poll.SelectableCount)
	if selectableCount == 0 {
		selectableCount = 1
	}

	// Converter opções para o formato correto
	options := make([]*waE2E.PollCreationMessage_Option, 0, len(req.Poll.Values))
	for _, value := range req.Poll.Values {
		optionName := value
		options = append(options, &waE2E.PollCreationMessage_Option{
			OptionName: &optionName,
		})
	}

	// WhatsApp exige MessageSecret/MessageContextInfo em mensagens de enquete em versões recentes do protocolo.
	// Sem isso, o envio pode "parecer" sucesso (ACK=2) mas não ser entregue ao destinatário.
	msgSecret := make([]byte, 32)
	if _, err := rand.Read(msgSecret); err != nil {
		fmt.Printf("[WhatsMeow] ⚠️ Falha ao gerar MessageSecret para enquete: %v\n", err)
		msgSecret = nil
	} else {
		fmt.Printf("[WhatsMeow] 🔐 MessageSecret gerado para enquete (len=%d)\n", len(msgSecret))
	}

	pollMsg := &waE2E.Message{
		PollCreationMessage: &waE2E.PollCreationMessage{
			Name:                   &req.Poll.Name,
			SelectableOptionsCount: &selectableCount,
			Options:                options,
		},
	}

	// Tentar anexar message secret em locais suportados pelo protobuf gerado.
	// Alguns builds têm MessageContextInfo em waE2E.Message; outros têm MessageSecret direto no PollCreationMessage.
	// Fazemos ambos quando possível.
	if msgSecret != nil {
		// Option 1: PollCreationMessage.MessageSecret (se existir)
		// (campo pode não existir em todas as versões do protobuf)
		func() {
			defer func() { _ = recover() }()
			// usar reflexão evita falha de build se o campo não existir
			// mas como o struct é gerado, set via reflection com nome exato
			// NOTE: se o campo não existir, panic é recuperado e ignorado
			v := reflect.ValueOf(pollMsg.PollCreationMessage).Elem()
			f := v.FieldByName("MessageSecret")
			if f.IsValid() && f.CanSet() && f.Kind() == reflect.Slice {
				f.SetBytes(msgSecret)
				fmt.Printf("[WhatsMeow] 🔐 MessageSecret aplicado em PollCreationMessage.MessageSecret\n")
			}
		}()

		// Option 2: Message.MessageContextInfo.MessageSecret (se existir)
		func() {
			defer func() { _ = recover() }()
			mv := reflect.ValueOf(pollMsg).Elem()
			mciField := mv.FieldByName("MessageContextInfo")
			if mciField.IsValid() {
				// criar instancia do tipo correto
				mciType := mciField.Type()
				if mciType.Kind() == reflect.Ptr && mciType.Elem().Kind() == reflect.Struct {
					mci := reflect.New(mciType.Elem())
					sec := mci.Elem().FieldByName("MessageSecret")
					if sec.IsValid() && sec.CanSet() && sec.Kind() == reflect.Slice {
						sec.SetBytes(msgSecret)
						mciField.Set(mci)
						fmt.Printf("[WhatsMeow] 🔐 MessageSecret aplicado em MessageContextInfo.MessageSecret\n")
					}
				}
			}
		}()
	}

	fmt.Printf("[WhatsMeow] 📊 Enviando enquete para %s - Nome: %s, Opções: %d, Selectable: %d\n", 
		jid.String(), req.Poll.Name, len(req.Poll.Values), selectableCount)

	resp, err := whatsmeowClient.SendMessage(ctx, jid, pollMsg)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar enquete: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Enquete enviada com sucesso! ID: %s, Timestamp: %d, JID: %s\n", 
		resp.ID, resp.Timestamp.Unix(), jid.String())

	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"pollCreationMessage": gin.H{
				"name": req.Poll.Name,
				"options": req.Poll.Values,
			},
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}

	c.JSON(http.StatusOK, responseData)
}

// sendButtonsMessage envia uma mensagem com botões interativos
func (s *Server) sendButtonsMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 🔘 Enviando botões interativos via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req struct {
		To      string   `json:"to"`
		Text    string   `json:"text"`
		Footer  string   `json:"footer,omitempty"`
		Buttons []struct {
			ID          string `json:"id"`
			DisplayText string `json:"displayText"`
		} `json:"buttons"`
	}

	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validações
	if len(req.Buttons) < 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Must have at least 1 button"})
		return
	}

	if len(req.Buttons) > 3 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Can have maximum 3 buttons"})
		return
	}

	jid, err := types.ParseJID(req.To)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// Criar mensagem com botões interativos
	// WhatsApp usa ButtonsMessage no protocolo waE2E
	// Nota: Botões podem não funcionar em números pessoais, apenas Business API
	
	bodyText := req.Text
	footerText := req.Footer
	
	fmt.Printf("[WhatsMeow] 🔘 Preparando botões: texto='%s', footer='%s', buttons=%d\n", bodyText, footerText, len(req.Buttons))
	
	// Criar lista de botões - usar a estrutura do protocolo WhatsApp
	buttonsList := make([]*waE2E.ButtonsMessage_Button, 0, len(req.Buttons))
	for i, btn := range req.Buttons {
		btnID := btn.ID
		displayText := btn.DisplayText
		buttonType := waE2E.ButtonsMessage_Button_RESPONSE
		
		fmt.Printf("[WhatsMeow] 🔘 Botão %d: ID='%s', Text='%s'\n", i+1, btnID, displayText)
		
		buttonsList = append(buttonsList, &waE2E.ButtonsMessage_Button{
			ButtonID:   &btnID,
			ButtonText: &waE2E.ButtonsMessage_Button_ButtonText{
				DisplayText: &displayText,
			},
			Type: &buttonType,
		})
	}

	// Criar ButtonsMessage
	buttonsMsg := &waE2E.ButtonsMessage{
		ContentText: &bodyText,
		Buttons:     buttonsList,
	}
	
	if footerText != "" {
		buttonsMsg.FooterText = &footerText
	}

	// Criar mensagem com ButtonsMessage
	msg := &waE2E.Message{
		ButtonsMessage: buttonsMsg,
	}

	fmt.Printf("[WhatsMeow] 🔘 Enviando mensagem com botões para %s\n", jid.String())
	resp, err := whatsmeowClient.SendMessage(ctx, jid, msg)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar botões: %v\n", err)
		fmt.Printf("[WhatsMeow] ⚠️ Tentando fallback: enviar como texto formatado\n")
		
		// Fallback: enviar como mensagem de texto formatado
		// Isso é necessário porque o WhatsApp bloqueou ButtonsMessage para contas não-Business
		textMessage := bodyText + "\n\n"
		for i, btn := range req.Buttons {
			textMessage += fmt.Sprintf("*%d.* %s\n", i+1, btn.DisplayText)
		}
		if footerText != "" {
			textMessage += "\n_" + footerText + "_"
		}
		
		textMsg := &waE2E.Message{
			Conversation: &textMessage,
		}
		
		resp, err = whatsmeowClient.SendMessage(ctx, jid, textMsg)
		if err != nil {
			fmt.Printf("[WhatsMeow] ❌ Erro no fallback de texto: %v\n", err)
			c.JSON(http.StatusInternalServerError, gin.H{
				"error": err.Error(),
				"message": "Erro ao enviar botões. Botões interativos não são suportados pelo WhatsApp para contas não-Business. O fallback de texto também falhou.",
			})
			return
		}
		
		fmt.Printf("[WhatsMeow] ✅ Fallback de texto enviado com sucesso! ID: %s\n", resp.ID)
		
		responseData := gin.H{
			"key": gin.H{
				"id":        resp.ID,
				"remoteJid": jid.String(),
				"fromMe":    true,
			},
			"message": gin.H{
				"conversation": textMessage,
			},
			"messageTimestamp": resp.Timestamp.Unix(),
			"fallback": true,
			"note": "ButtonsMessage não suportado pelo WhatsApp. Enviado como texto formatado.",
		}
		
		c.JSON(http.StatusOK, responseData)
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Botões enviados com sucesso! ID: %s\n", resp.ID)

	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"buttonsMessage": gin.H{
				"contentText": req.Text,
				"footerText":  req.Footer,
				"buttons":     req.Buttons,
			},
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}

	c.JSON(http.StatusOK, responseData)
}

// sendListMessage envia uma mensagem com lista interativa
func (s *Server) sendListMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 📋 Enviando lista interativa via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req struct {
		To        string `json:"to"`
		Text      string `json:"text"`
		Footer    string `json:"footer,omitempty"`
		Title     string `json:"title,omitempty"`
		ButtonText string `json:"buttonText"`
		Sections  []struct {
			Title string `json:"title"`
			Rows  []struct {
				ID          string `json:"id"`
				Title       string `json:"title"`
				Description string `json:"description,omitempty"`
			} `json:"rows"`
		} `json:"sections"`
	}

	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validações
	if len(req.Sections) < 1 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Must have at least 1 section"})
		return
	}

	jid, err := types.ParseJID(req.To)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// O WhatsApp bloqueou ListMessage para contas não-Business
	// Enviamos diretamente como texto formatado
	fmt.Printf("[WhatsMeow] 📋 Enviando lista como texto formatado (ListMessage bloqueado pelo WhatsApp)\n")

	textMessage := req.Text + "\n"
	if req.Title != "" {
		textMessage = "*" + req.Title + "*\n\n" + req.Text + "\n"
	}
	
	itemNum := 1
	for _, section := range req.Sections {
		textMessage += "\n*" + section.Title + "*\n"
		for _, row := range section.Rows {
			textMessage += fmt.Sprintf("  %d. %s", itemNum, row.Title)
			if row.Description != "" {
				textMessage += " - _" + row.Description + "_"
			}
			textMessage += "\n"
			itemNum++
		}
	}

	if req.Footer != "" {
		textMessage += "\n_" + req.Footer + "_"
	}

	textMsg := &waE2E.Message{
		Conversation: &textMessage,
	}

	resp, err := whatsmeowClient.SendMessage(ctx, jid, textMsg)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar lista como texto: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": err.Error(),
			"message": "Erro ao enviar lista como texto formatado.",
		})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Lista enviada como texto! ID: %s\n", resp.ID)

	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"conversation": textMessage,
		},
		"messageTimestamp": resp.Timestamp.Unix(),
		"fallback": true,
		"note": "ListMessage não suportado pelo WhatsApp. Enviado como texto formatado.",
	}

	c.JSON(http.StatusOK, responseData)
}

// sendStatusMessage envia uma mensagem de status/story
func (s *Server) sendStatusMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 📸 Enviando status via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req struct {
		Text          string `json:"text,omitempty"`
		Image         struct {
			URL     string `json:"url,omitempty"`
			Caption string `json:"caption,omitempty"`
		} `json:"image,omitempty"`
		TextArgb      int `json:"textArgb,omitempty"`
		BackgroundArgb int `json:"backgroundArgb,omitempty"`
		Font          int `json:"font,omitempty"`
	}

	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// Status é enviado para "status@broadcast"
	statusJID, _ := types.ParseJID("status@broadcast")

	var statusMsg *waE2E.Message

	if req.Image.URL != "" {
		// Status com mídia
		// Fazer download da mídia e upload
		// Por enquanto, retornar erro informando que precisa implementar
		c.JSON(http.StatusNotImplemented, gin.H{"error": "Status with media not yet implemented"})
		return
	} else if req.Text != "" {
		// Status de texto
		statusMsg = &waE2E.Message{
			Conversation: &req.Text,
		}
	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Status must have text or image"})
		return
	}

	resp, err := whatsmeowClient.SendMessage(ctx, statusJID, statusMsg)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar status: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Status enviado com sucesso! ID: %s\n", resp.ID)

	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": statusJID.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"conversation": req.Text,
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}

	c.JSON(http.StatusOK, responseData)
}

// sendLocationMessage envia uma mensagem de localização
func (s *Server) sendLocationMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 📍 Enviando localização via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req struct {
		To        string  `json:"to"`
		Latitude  float64 `json:"latitude"`
		Longitude float64 `json:"longitude"`
		Name      string  `json:"name,omitempty"`
		Address   string  `json:"address,omitempty"`
	}

	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	jid, err := types.ParseJID(req.To)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// Criar mensagem de localização
	locationMsg := &waE2E.LocationMessage{
		DegreesLatitude:  &req.Latitude,
		DegreesLongitude: &req.Longitude,
	}

	if req.Name != "" {
		locationMsg.Name = &req.Name
	}

	if req.Address != "" {
		locationMsg.Address = &req.Address
	}

	msg := &waE2E.Message{
		LocationMessage: locationMsg,
	}

	resp, err := whatsmeowClient.SendMessage(ctx, jid, msg)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar localização: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Localização enviada com sucesso! ID: %s\n", resp.ID)

	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"locationMessage": gin.H{
				"degreesLatitude":  req.Latitude,
				"degreesLongitude": req.Longitude,
				"name":             req.Name,
				"address":          req.Address,
			},
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}

	c.JSON(http.StatusOK, responseData)
}

// sendStickerMessage envia uma mensagem de sticker
func (s *Server) sendStickerMessage(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	fmt.Printf("[WhatsMeow] 🎨 Enviando sticker via WhatsApp ID: %d\n", whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	var req struct {
		To     string `json:"to"`
		URL    string `json:"url,omitempty"`
		Base64 string `json:"base64,omitempty"`
	}

	if err := c.BindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	jid, err := types.ParseJID(req.To)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JID"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	var stickerBytes []byte
	var mimetype string = "image/webp"

	if req.Base64 != "" {
		// Decodificar base64
		parts := strings.Split(req.Base64, ",")
		if len(parts) == 2 {
			stickerBytes, err = base64.StdEncoding.DecodeString(parts[1])
		} else {
			stickerBytes, err = base64.StdEncoding.DecodeString(req.Base64)
		}
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to decode base64: " + err.Error()})
			return
		}
	} else if req.URL != "" {
		// Fazer download da URL
		resp, err := http.Get(req.URL)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to download sticker: " + err.Error()})
			return
		}
		defer resp.Body.Close()
		stickerBytes, err = io.ReadAll(resp.Body)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to read sticker: " + err.Error()})
			return
		}
	} else {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Sticker URL or Base64 is required"})
		return
	}

	// Upload do sticker
	uploadCtx, uploadCancel := context.WithTimeout(ctx, 120*time.Second)
	defer uploadCancel()

	uploadResp, err := whatsmeowClient.Upload(uploadCtx, stickerBytes, whatsmeow.MediaImage)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload sticker: " + err.Error()})
		return
	}

	// Criar mensagem de sticker
	stickerMsg := &waE2E.StickerMessage{
		URL:           &uploadResp.URL,
		DirectPath:    &uploadResp.DirectPath,
		MediaKey:      uploadResp.MediaKey,
		Mimetype:      &mimetype,
		FileEncSHA256: uploadResp.FileEncSHA256,
		FileSHA256:    uploadResp.FileSHA256,
		FileLength:    &uploadResp.FileLength,
	}

	msg := &waE2E.Message{
		StickerMessage: stickerMsg,
	}

	resp, err := whatsmeowClient.SendMessage(ctx, jid, msg)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao enviar sticker: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	fmt.Printf("[WhatsMeow] ✅ Sticker enviado com sucesso! ID: %s\n", resp.ID)

	responseData := gin.H{
		"key": gin.H{
			"id":        resp.ID,
			"remoteJid": jid.String(),
			"fromMe":    true,
		},
		"message": gin.H{
			"stickerMessage": gin.H{
				"mimetype": mimetype,
			},
		},
		"messageTimestamp": resp.Timestamp.Unix(),
	}

	c.JSON(http.StatusOK, responseData)
}

// checkNumber verifica se um número existe no WhatsApp
func (s *Server) checkNumber(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	var req struct {
		Number string `json:"number"`
	}
	
	// Tentar ler do body primeiro (POST)
	if err := c.BindJSON(&req); err != nil {
		// Se falhar, tentar query parameter (GET)
		req.Number = c.Query("number")
	}
	
	if req.Number == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Number parameter is required"})
		return
	}

	fmt.Printf("[WhatsMeow] 🔍 Verificando número %s via WhatsApp ID: %d\n", req.Number, whatsappID)

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Session not found"})
		return
	}

	whatsmeowClient := client.GetClient()
	if whatsmeowClient == nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Client not initialized"})
		return
	}

	// Parse JID - garantir formato correto
	numberStr := req.Number
	if !strings.Contains(numberStr, "@") {
		numberStr = numberStr + "@s.whatsapp.net"
	}
	
	jid, err := types.ParseJID(numberStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid number format"})
		return
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// Usar IsOnWhatsApp para verificar se o número existe
	results, err := whatsmeowClient.IsOnWhatsApp(ctx, []string{jid.String()})
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao verificar número: %v\n", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if len(results) == 0 {
		c.JSON(http.StatusOK, gin.H{
			"exists": false,
			"number": req.Number,
			"jid":    "",
		})
		return
	}

	result := results[0]
	c.JSON(http.StatusOK, gin.H{
		"exists": result.IsIn,
		"number": req.Number,
		"jid":    result.JID.String(),
	})
}
