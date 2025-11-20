package client

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"sync"
	"whatsmeow-service/internal/config"

	"github.com/gorilla/websocket"
	_ "github.com/lib/pq"
	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/store"
	"go.mau.fi/whatsmeow/store/sqlstore"
	"go.mau.fi/whatsmeow/types"
	"go.mau.fi/whatsmeow/types/events"
)

// Client encapsula um cliente WhatsMeow
type Client struct {
	whatsappID int
	client     *whatsmeow.Client
	store      *sqlstore.Container
	db         *sql.DB
	config     *config.Config
	eventChan  chan interface{}
	wsConns    map[*websocket.Conn]bool
	wsConnsMu  sync.RWMutex
}

// NewClient cria um novo cliente WhatsMeow
func NewClient(whatsappID int, cfg *config.Config) (*Client, error) {
	ctx := context.Background()

	// Conectar ao banco de dados diretamente
	db, err := sql.Open("postgres", cfg.DatabaseURL)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	// Testar conexão
	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	// Criar container de store
	// A nova API do WhatsMeow requer context, driver, dsn e logger
	// Vamos usar nil para o logger por enquanto
	storeContainer, err := sqlstore.New(ctx, "postgres", cfg.DatabaseURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create store: %w", err)
	}

	// Obter ou criar device store específico para este whatsappID
	// Usamos uma tabela de mapeamento personalizada para associar whatsappID -> device JID
	
	var deviceStore *store.Device
	var deviceJID string
	
	// Criar tabela de mapeamento se não existir
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS whatsmeow_device_mapping (
			whatsapp_id INTEGER PRIMARY KEY,
			device_jid TEXT NOT NULL,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)
	`)
	if err != nil {
		return nil, fmt.Errorf("failed to create mapping table: %w", err)
	}
	
	// Tentar buscar device JID existente para este whatsappID
	err = db.QueryRow("SELECT device_jid FROM whatsmeow_device_mapping WHERE whatsapp_id = $1", whatsappID).Scan(&deviceJID)
	
	if err == nil && deviceJID != "" {
		// Mapeamento encontrado, tentar buscar o device pelo JID
		fmt.Printf("[WhatsMeow] Mapeamento encontrado para WhatsApp ID %d: %s\n", whatsappID, deviceJID)
		
		devices, err := storeContainer.GetAllDevices(ctx)
		if err != nil {
			return nil, fmt.Errorf("failed to get devices: %w", err)
		}
		
		// Procurar device com este JID específico
		for _, device := range devices {
			if device.ID != nil && device.ID.User == deviceJID {
				deviceStore = device
				fmt.Printf("[WhatsMeow] ✅ Device existente carregado: WhatsApp ID %d -> %s\n", whatsappID, deviceJID)
				break
			}
		}
		
		// Se não encontrou o device (pode ter sido deletado), limpar o mapeamento
		if deviceStore == nil {
			fmt.Printf("[WhatsMeow] ⚠️ Device mapeado não encontrado no store, limpando mapeamento antigo\n")
			_, _ = db.Exec("DELETE FROM whatsmeow_device_mapping WHERE whatsapp_id = $1", whatsappID)
		}
	} else {
		// Sem mapeamento - nova conexão
		fmt.Printf("[WhatsMeow] 🆕 Nenhum mapeamento encontrado para WhatsApp ID %d (nova conexão)\n", whatsappID)
	}
	
	// Se não encontrou device, criar um novo vazio (será populado no pareamento)
	if deviceStore == nil {
		deviceStore = storeContainer.NewDevice()
		fmt.Printf("[WhatsMeow] 📱 Criado NOVO device vazio para WhatsApp ID: %d (precisa escanear QR)\n", whatsappID)
	}

	// Criar cliente WhatsMeow
	client := whatsmeow.NewClient(deviceStore, nil)

	// Criar canal de eventos
	eventChan := make(chan interface{}, 100)

	// Configurar event handler
	client.AddEventHandler(func(evt interface{}) {
		select {
		case eventChan <- evt:
		default:
			// Canal cheio, ignorar evento
		}
	})

	return &Client{
		whatsappID: whatsappID,
		client:     client,
		store:      storeContainer,
		db:         db,
		config:     cfg,
		eventChan:  eventChan,
		wsConns:    make(map[*websocket.Conn]bool),
	}, nil
}

// Connect conecta o cliente ao WhatsApp
func (c *Client) Connect(ctx context.Context) error {
	if c.client == nil {
		return fmt.Errorf("client is nil")
	}

	// Conectar diretamente - o WhatsMeow enviará eventos de QR via event handlers
	err := c.client.Connect()
	if err != nil {
		return fmt.Errorf("failed to connect: %w", err)
	}

	// Iniciar goroutine para processar eventos
	go c.processEvents()

	return nil
}

// processEvents processa eventos do WhatsMeow e envia para WebSockets
func (c *Client) processEvents() {
	fmt.Printf("[WhatsMeow] 🚀 processEvents iniciado para WhatsApp ID %d\n", c.whatsappID)
	for evt := range c.eventChan {
		switch v := evt.(type) {
		case *events.Message:
			fmt.Printf("[WhatsMeow] 📨 Mensagem recebida para WhatsApp ID %d - Chat: %s, From: %t\n", 
				c.whatsappID, v.Info.Chat.String(), v.Info.IsFromMe)
			// Converter mensagem para formato serializável
			messageData := c.convertMessageToJSON(v)
			c.sendEventToWebSockets("message", messageData)
		case *events.Connected:
			fmt.Printf("[WhatsMeow] ✅ Evento Connected recebido para WhatsApp ID %d\n", c.whatsappID)
			// Salvar mapeamento device quando conectar
			c.saveDeviceMapping()
			c.sendEventToWebSockets("connection", map[string]interface{}{
				"connection": "open",
			})
		case *events.Disconnected:
			fmt.Printf("[WhatsMeow] ❌ Evento Disconnected recebido para WhatsApp ID %d\n", c.whatsappID)
			c.sendEventToWebSockets("connection", map[string]interface{}{
				"connection": "close",
			})
		case *events.QR:
			// Enviar os códigos QR diretamente do evento
			if len(v.Codes) > 0 {
				fmt.Printf("[WhatsMeow] 📷 Recebido evento QR com %d códigos para WhatsApp ID %d\n", 
					len(v.Codes), c.whatsappID)
				// Enviar o primeiro código QR
				c.sendEventToWebSockets("qrcode", map[string]interface{}{
					"qr": v.Codes[0],
				})
			}
		case *events.PairSuccess:
			fmt.Printf("[WhatsMeow] 🎉 Pareamento bem-sucedido para WhatsApp ID %d!\n", c.whatsappID)
			// Salvar mapeamento device após pareamento bem-sucedido
			c.saveDeviceMapping()
			c.sendEventToWebSockets("connection", map[string]interface{}{
				"connection": "open",
			})
		default:
			fmt.Printf("[WhatsMeow] ⚠️ Evento desconhecido recebido para WhatsApp ID %d: %T\n", 
				c.whatsappID, evt)
		}
	}
	fmt.Printf("[WhatsMeow] ⚠️ processEvents finalizado para WhatsApp ID %d\n", c.whatsappID)
}

// saveDeviceMapping salva o mapeamento whatsappID -> device JID no banco
func (c *Client) saveDeviceMapping() {
	fmt.Printf("[WhatsMeow] 🔍 saveDeviceMapping chamado para WhatsApp ID %d\n", c.whatsappID)
	
	if c.client == nil {
		fmt.Printf("[WhatsMeow] ❌ Client é nil para WhatsApp ID %d\n", c.whatsappID)
		return
	}
	
	if c.client.Store == nil {
		fmt.Printf("[WhatsMeow] ❌ Store é nil para WhatsApp ID %d\n", c.whatsappID)
		return
	}
	
	if c.client.Store.ID == nil {
		fmt.Printf("[WhatsMeow] ❌ Store.ID é nil para WhatsApp ID %d\n", c.whatsappID)
		return
	}
	
	deviceJID := c.client.Store.ID.User
	fmt.Printf("[WhatsMeow] 📱 Device JID obtido: %s para WhatsApp ID %d\n", deviceJID, c.whatsappID)
	
	if deviceJID == "" {
		fmt.Printf("[WhatsMeow] ❌ Device JID vazio para WhatsApp ID %d\n", c.whatsappID)
		return
	}
	
	// Inserir ou atualizar mapeamento
	_, err := c.db.Exec(`
		INSERT INTO whatsmeow_device_mapping (whatsapp_id, device_jid, updated_at)
		VALUES ($1, $2, CURRENT_TIMESTAMP)
		ON CONFLICT (whatsapp_id) 
		DO UPDATE SET device_jid = EXCLUDED.device_jid, updated_at = CURRENT_TIMESTAMP
	`, c.whatsappID, deviceJID)
	
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao salvar mapeamento para WhatsApp ID %d: %v\n", c.whatsappID, err)
	} else {
		fmt.Printf("[WhatsMeow] ✅ Mapeamento salvo com sucesso: WhatsApp ID %d -> %s\n", c.whatsappID, deviceJID)
	}
}

// convertMessageToJSON converte events.Message para formato JSON adequado
func (c *Client) convertMessageToJSON(msg *events.Message) map[string]interface{} {
	result := map[string]interface{}{
		"key": map[string]interface{}{
			"id":         msg.Info.ID,
			"remoteJid":  msg.Info.Chat.String(),
			"fromMe":     msg.Info.IsFromMe,
			"participant": "",
		},
		"message":          msg.Message,
		"messageTimestamp": msg.Info.Timestamp.Unix(),
		"pushName":         msg.Info.PushName,
	}

	// Adicionar participant se for mensagem de grupo
	if msg.Info.IsGroup && !msg.Info.IsFromMe {
		result["key"].(map[string]interface{})["participant"] = msg.Info.Sender.String()
	}

	return result
}

// sendEventToWebSockets envia evento para todos os WebSockets registrados
func (c *Client) sendEventToWebSockets(eventType string, data interface{}) {
	c.wsConnsMu.RLock()
	defer c.wsConnsMu.RUnlock()

	event := map[string]interface{}{
		"type": eventType,
		"data": data,
	}

	jsonEvent, err := json.Marshal(event)
	if err != nil {
		return
	}

	for conn := range c.wsConns {
		err := conn.WriteMessage(websocket.TextMessage, jsonEvent)
		if err != nil {
			conn.Close()
			c.wsConnsMu.Lock()
			delete(c.wsConns, conn)
			c.wsConnsMu.Unlock()
		}
	}
}

// RegisterWebSocket registra uma conexão WebSocket
func (c *Client) RegisterWebSocket(conn *websocket.Conn) {
	c.wsConnsMu.Lock()
	defer c.wsConnsMu.Unlock()
	c.wsConns[conn] = true
}

// UnregisterWebSocket desregistra uma conexão WebSocket
func (c *Client) UnregisterWebSocket(conn *websocket.Conn) {
	c.wsConnsMu.Lock()
	defer c.wsConnsMu.Unlock()
	delete(c.wsConns, conn)
}

// CloseWebSockets fecha todas as conexões WebSocket
func (c *Client) CloseWebSockets() {
	c.wsConnsMu.Lock()
	defer c.wsConnsMu.Unlock()
	for conn := range c.wsConns {
		conn.Close()
		delete(c.wsConns, conn)
	}
}

// Disconnect desconecta o cliente
func (c *Client) Disconnect() {
	if c.client != nil {
		c.client.Disconnect()
	}
}

// Logout faz logout e remove a sessão
func (c *Client) Logout(ctx context.Context) error {
	// Limpar mapeamento do device ao fazer logout
	_, err := c.db.Exec("DELETE FROM whatsmeow_device_mapping WHERE whatsapp_id = $1", c.whatsappID)
	if err != nil {
		fmt.Printf("[WhatsMeow] Erro ao limpar mapeamento para WhatsApp ID %d: %v\n", c.whatsappID, err)
	} else {
		fmt.Printf("[WhatsMeow] Mapeamento removido para WhatsApp ID %d\n", c.whatsappID)
	}
	
	if c.client != nil {
		return c.client.Logout(ctx)
	}
	return nil
}

// IsConnected verifica se o cliente está conectado
func (c *Client) IsConnected() bool {
	return c.client != nil && c.client.IsConnected()
}

// SendMessage envia uma mensagem
func (c *Client) SendMessage(ctx context.Context, jid types.JID, message *events.Message) (whatsmeow.SendResponse, error) {
	if c.client == nil {
		return whatsmeow.SendResponse{}, fmt.Errorf("client not initialized")
	}

	// A nova API do WhatsMeow espera waE2E.Message, não events.Message
	// Precisamos extrair a mensagem do evento
	if message.Message == nil {
		return whatsmeow.SendResponse{}, fmt.Errorf("message is nil")
	}

	resp, err := c.client.SendMessage(ctx, jid, message.Message)
	if err != nil {
		return whatsmeow.SendResponse{}, fmt.Errorf("failed to send message: %w", err)
	}

	return resp, nil
}

// GetClient retorna o cliente WhatsMeow subjacente
func (c *Client) GetClient() *whatsmeow.Client {
	return c.client
}

// Close fecha o cliente e libera recursos
func (c *Client) Close() error {
	c.CloseWebSockets()
	c.Disconnect()
	if c.db != nil {
		return c.db.Close()
	}
	return nil
}
