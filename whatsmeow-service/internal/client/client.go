package client

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"sync"
	"time"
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
	whatsappID      int
	client          *whatsmeow.Client
	store           *sqlstore.Container
	db              *sql.DB
	config          *config.Config
	eventChan       chan interface{}
	wsConns         map[*websocket.Conn]bool
	wsConnsMu       sync.RWMutex
	reconnectMu     sync.Mutex
	reconnectActive bool
	stopReconnect   chan bool
	ctx             context.Context
	cancel          context.CancelFunc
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

	// Criar canal de eventos com buffer maior para evitar perda de eventos
	eventChan := make(chan interface{}, 500)

	// Criar context para controle de lifecycle
	ctx, cancel := context.WithCancel(context.Background())

	// Configurar event handler
	client.AddEventHandler(func(evt interface{}) {
		select {
		case eventChan <- evt:
		default:
			// Canal cheio, logar mas não bloquear
			fmt.Printf("[WhatsMeow] ⚠️ Canal de eventos cheio para WhatsApp ID %d, evento descartado\n", whatsappID)
		}
	})

	return &Client{
		whatsappID:      whatsappID,
		client:          client,
		store:           storeContainer,
		db:              db,
		config:          cfg,
		eventChan:       eventChan,
		wsConns:         make(map[*websocket.Conn]bool),
		reconnectActive: false,
		stopReconnect:   make(chan bool, 1),
		ctx:             ctx,
		cancel:          cancel,
	}, nil
}

// Connect conecta o cliente ao WhatsApp
func (c *Client) Connect(ctx context.Context) error {
	if c.client == nil {
		return fmt.Errorf("client is nil")
	}

	// Conectar com timeout
	connectCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()

	// Conectar diretamente - o WhatsMeow enviará eventos de QR via event handlers
	err := c.client.Connect()
	if err != nil {
		return fmt.Errorf("failed to connect: %w", err)
	}

	// Verificar se o contexto foi cancelado
	select {
	case <-connectCtx.Done():
		return fmt.Errorf("connection timeout")
	default:
	}

	// Iniciar goroutine para processar eventos com recuperação de panics
	go c.processEvents()

	return nil
}

// processEvents processa eventos do WhatsMeow e envia para WebSockets
func (c *Client) processEvents() {
	// Recuperar de panics para evitar que a goroutine morra
	defer func() {
		if r := recover(); r != nil {
			fmt.Printf("[WhatsMeow] ❌ PANIC em processEvents para WhatsApp ID %d: %v\n", c.whatsappID, r)
			// Tentar reiniciar processamento após um delay
			time.Sleep(5 * time.Second)
			go c.processEvents()
		}
	}()

	fmt.Printf("[WhatsMeow] 🚀 processEvents iniciado para WhatsApp ID %d\n", c.whatsappID)
	
	for {
		select {
		case <-c.ctx.Done():
			fmt.Printf("[WhatsMeow] ⚠️ processEvents finalizado (context cancelado) para WhatsApp ID %d\n", c.whatsappID)
			return
		case evt, ok := <-c.eventChan:
			if !ok {
				fmt.Printf("[WhatsMeow] ⚠️ Canal de eventos fechado para WhatsApp ID %d\n", c.whatsappID)
				return
			}

			// Processar evento com tratamento de erro
			if err := c.handleEvent(evt); err != nil {
				fmt.Printf("[WhatsMeow] ❌ Erro ao processar evento para WhatsApp ID %d: %v\n", c.whatsappID, err)
			}
		}
	}
}

// handleEvent processa um evento individual com tratamento de erro
func (c *Client) handleEvent(evt interface{}) error {
	defer func() {
		if r := recover(); r != nil {
			fmt.Printf("[WhatsMeow] ❌ PANIC ao processar evento para WhatsApp ID %d: %v\n", c.whatsappID, r)
		}
	}()

	switch v := evt.(type) {
	case *events.Message:
		fmt.Printf("[WhatsMeow] 📨 Mensagem recebida para WhatsApp ID %d - Chat: %s, From: %t\n",
			c.whatsappID, v.Info.Chat.String(), v.Info.IsFromMe)
		// Converter mensagem para formato serializável
		messageData := c.convertMessageToJSON(v)
		c.sendEventToWebSockets("message", messageData)

	case *events.Connected:
		fmt.Printf("[WhatsMeow] ✅ Evento Connected recebido para WhatsApp ID %d\n", c.whatsappID)
		// Parar reconexão automática se estiver ativa
		c.stopAutoReconnect()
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
		// Iniciar reconexão automática
		go c.startAutoReconnect()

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
		// Parar reconexão automática
		c.stopAutoReconnect()
		// Salvar mapeamento device após pareamento bem-sucedido
		c.saveDeviceMapping()
		c.sendEventToWebSockets("connection", map[string]interface{}{
			"connection": "open",
		})

	default:
		fmt.Printf("[WhatsMeow] ⚠️ Evento desconhecido recebido para WhatsApp ID %d: %T\n",
			c.whatsappID, evt)
	}

	return nil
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
// Garante que a estrutura seja compatível com Baileys para detecção de tipo
func (c *Client) convertMessageToJSON(msg *events.Message) map[string]interface{} {
	// Converter a mensagem do WhatsMeow para o formato esperado pelo Baileys
	// Serializar e deserializar para garantir formato JSON correto
	var messageMap map[string]interface{}
	
	if msg.Message != nil {
		// Serializar para JSON e depois deserializar para map
		// Isso garante que a estrutura seja compatível com o formato esperado
		msgBytes, err := json.Marshal(msg.Message)
		if err == nil {
			json.Unmarshal(msgBytes, &messageMap)
		} else {
			// Se falhar, criar estrutura vazia
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao serializar mensagem para WhatsApp ID %d: %v\n", c.whatsappID, err)
			messageMap = make(map[string]interface{})
		}
	} else {
		messageMap = make(map[string]interface{})
	}

	result := map[string]interface{}{
		"key": map[string]interface{}{
			"id":         msg.Info.ID,
			"remoteJid":  msg.Info.Chat.String(),
			"fromMe":     msg.Info.IsFromMe,
			"participant": "",
		},
		"message":          messageMap,
		"messageTimestamp": msg.Info.Timestamp.Unix(),
		"pushName":         msg.Info.PushName,
	}

	// Adicionar participant se for mensagem de grupo
	if msg.Info.IsGroup && !msg.Info.IsFromMe {
		result["key"].(map[string]interface{})["participant"] = msg.Info.Sender.String()
	}

	return result
}

// startAutoReconnect inicia reconexão automática com backoff exponencial
func (c *Client) startAutoReconnect() {
	c.reconnectMu.Lock()
	if c.reconnectActive {
		c.reconnectMu.Unlock()
		return // Já está reconectando
	}
	c.reconnectActive = true
	c.reconnectMu.Unlock()

	fmt.Printf("[WhatsMeow] 🔄 Iniciando reconexão automática para WhatsApp ID %d\n", c.whatsappID)

	go func() {
		maxRetries := 10
		baseDelay := 5 * time.Second
		maxDelay := 5 * time.Minute

		for attempt := 0; attempt < maxRetries; attempt++ {
			select {
			case <-c.ctx.Done():
				fmt.Printf("[WhatsMeow] ⚠️ Reconexão cancelada (context) para WhatsApp ID %d\n", c.whatsappID)
				c.reconnectMu.Lock()
				c.reconnectActive = false
				c.reconnectMu.Unlock()
				return
			case <-c.stopReconnect:
				fmt.Printf("[WhatsMeow] ✅ Reconexão interrompida (conectado) para WhatsApp ID %d\n", c.whatsappID)
				c.reconnectMu.Lock()
				c.reconnectActive = false
				c.reconnectMu.Unlock()
				return
			default:
			}

			// Calcular delay com backoff exponencial
			delay := baseDelay
			if attempt > 0 {
				delay = time.Duration(1<<uint(attempt)) * baseDelay
				if delay > maxDelay {
					delay = maxDelay
				}
			}

			if attempt > 0 {
				fmt.Printf("[WhatsMeow] ⏳ Aguardando %v antes de tentar reconectar (tentativa %d/%d) para WhatsApp ID %d\n",
					delay, attempt+1, maxRetries, c.whatsappID)
				time.Sleep(delay)
			}

			// Verificar se já está conectado
			if c.client != nil && c.client.IsConnected() {
				fmt.Printf("[WhatsMeow] ✅ Cliente já conectado para WhatsApp ID %d\n", c.whatsappID)
				c.reconnectMu.Lock()
				c.reconnectActive = false
				c.reconnectMu.Unlock()
				return
			}

			// Tentar reconectar
			fmt.Printf("[WhatsMeow] 🔄 Tentando reconectar (tentativa %d/%d) para WhatsApp ID %d\n",
				attempt+1, maxRetries, c.whatsappID)

			ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
			err := c.client.Connect()
			cancel()

			if err != nil {
				fmt.Printf("[WhatsMeow] ❌ Falha na reconexão (tentativa %d/%d) para WhatsApp ID %d: %v\n",
					attempt+1, maxRetries, c.whatsappID, err)
			} else {
				fmt.Printf("[WhatsMeow] ✅ Reconexão bem-sucedida para WhatsApp ID %d\n", c.whatsappID)
				c.reconnectMu.Lock()
				c.reconnectActive = false
				c.reconnectMu.Unlock()
				return
			}
		}

		fmt.Printf("[WhatsMeow] ❌ Reconexão automática esgotou tentativas para WhatsApp ID %d\n", c.whatsappID)
		c.reconnectMu.Lock()
		c.reconnectActive = false
		c.reconnectMu.Unlock()
	}()
}

// stopAutoReconnect para a reconexão automática
func (c *Client) stopAutoReconnect() {
	c.reconnectMu.Lock()
	defer c.reconnectMu.Unlock()

	if c.reconnectActive {
		select {
		case c.stopReconnect <- true:
		default:
		}
		c.reconnectActive = false
	}
}

// sendEventToWebSockets envia evento para todos os WebSockets registrados
func (c *Client) sendEventToWebSockets(eventType string, data interface{}) {
	event := map[string]interface{}{
		"type": eventType,
		"data": data,
	}

	jsonEvent, err := json.Marshal(event)
	if err != nil {
		fmt.Printf("[WhatsMeow] ❌ Erro ao serializar evento para WhatsApp ID %d: %v\n", c.whatsappID, err)
		return
	}

	// Coletar conexões mortas para remover
	deadConns := make([]*websocket.Conn, 0)

	c.wsConnsMu.RLock()
	conns := make([]*websocket.Conn, 0, len(c.wsConns))
	for conn := range c.wsConns {
		conns = append(conns, conn)
	}
	c.wsConnsMu.RUnlock()

	// Enviar para todas as conexões
	for _, conn := range conns {
		// Configurar timeout para escrita
		conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
		err := conn.WriteMessage(websocket.TextMessage, jsonEvent)
		if err != nil {
			fmt.Printf("[WhatsMeow] ❌ Erro ao enviar para WebSocket (WhatsApp ID %d): %v\n", c.whatsappID, err)
			deadConns = append(deadConns, conn)
		}
	}

	// Remover conexões mortas
	if len(deadConns) > 0 {
		c.wsConnsMu.Lock()
		for _, conn := range deadConns {
			conn.Close()
			delete(c.wsConns, conn)
		}
		c.wsConnsMu.Unlock()
		fmt.Printf("[WhatsMeow] 🧹 Removidas %d conexões WebSocket mortas para WhatsApp ID %d\n",
			len(deadConns), c.whatsappID)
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
	// Parar reconexão automática
	c.stopAutoReconnect()
	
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

// IsConnected verifica se o cliente está conectado e saudável
func (c *Client) IsConnected() bool {
	if c.client == nil {
		return false
	}
	
	// Verificar conexão básica
	if !c.client.IsConnected() {
		return false
	}

	// Verificar se o store está válido
	if c.client.Store == nil || c.client.Store.ID == nil {
		return false
	}

	return true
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
	// Cancelar context para parar goroutines
	c.cancel()
	
	// Parar reconexão automática
	c.stopAutoReconnect()
	
	// Aguardar um pouco para goroutines terminarem
	time.Sleep(1 * time.Second)
	
	// Fechar WebSockets
	c.CloseWebSockets()
	
	// Desconectar cliente
	c.Disconnect()
	
	// Fechar canal de eventos
	close(c.eventChan)
	
	// Fechar banco de dados
	if c.db != nil {
		return c.db.Close()
	}
	
	return nil
}
