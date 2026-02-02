package client

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
	"sync"
	"time"
	"whatsmeow-service/internal/config"

	"github.com/gorilla/websocket"
	_ "github.com/lib/pq"
	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/proto/waE2E"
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
	lidStore        store.LIDStore // Cache do LIDStore para acesso rápido
	lidCache        map[string]string // Cache próprio de mapeamentos LID → JID
	lidCacheMu      sync.RWMutex      // Mutex para proteger o cache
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

	// Tentar obter o LIDStore do Container usando reflection
	var lidStore store.LIDStore = nil
	lidStore = getLIDStoreFromContainer(storeContainer)
	if lidStore != nil {
		fmt.Printf("[WhatsMeow] ✅ LIDStore obtido via reflection para WhatsApp ID %d\n", whatsappID)
	} else {
		fmt.Printf("[WhatsMeow] ⚠️ LIDStore não acessível via reflection para WhatsApp ID %d, usando cache próprio\n", whatsappID)
	}
	
	// Criar cache próprio de mapeamentos LID
	lidCache := make(map[string]string)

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
		lidStore:        lidStore,
		lidCache:        lidCache,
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
		// Verificar se é uma mensagem de reação ANTES de processar
		isReaction := v.Message != nil && v.Message.ReactionMessage != nil
		if isReaction {
			fmt.Printf("[WhatsMeow] ❤️ REAÇÃO recebida para WhatsApp ID %d - Chat: %s, From: %t\n",
				c.whatsappID, v.Info.Chat.String(), v.Info.IsFromMe)
			if v.Message.ReactionMessage != nil {
				reactionText := ""
				if v.Message.ReactionMessage.Text != nil {
					reactionText = *v.Message.ReactionMessage.Text
				}
				originalMsgId := ""
				if v.Message.ReactionMessage.Key != nil && v.Message.ReactionMessage.Key.ID != nil {
					originalMsgId = *v.Message.ReactionMessage.Key.ID
				}
				fmt.Printf("[WhatsMeow] ❤️ Reação: %s, Mensagem Original ID: %s\n", reactionText, originalMsgId)
			}
		} else {
			fmt.Printf("[WhatsMeow] 📨 Mensagem recebida para WhatsApp ID %d - Chat: %s, From: %t\n",
				c.whatsappID, v.Info.Chat.String(), v.Info.IsFromMe)
		}
		// Converter mensagem para formato serializável
		messageData := c.convertMessageToJSON(v)
		c.sendEventToWebSockets("message", messageData)

	case *events.Connected:
		fmt.Printf("[WhatsMeow] ✅ Evento Connected recebido para WhatsApp ID %d\n", c.whatsappID)
		// Parar reconexão automática se estiver ativa
		c.stopAutoReconnect()
		
		// CORREÇÃO: Aguardar Store.ID ser populado antes de salvar (timing issue fix)
		// Store.ID é populado assincronamente pelo WhatsMeow após Connected
		go c.saveDeviceMappingWithRetry()
		
		// Obter número do telefone do próprio usuário conectado
		var phoneNumber string = ""
		if c.client != nil && c.client.Store != nil && c.client.Store.ID != nil {
			deviceJID := c.client.Store.ID.User
			fmt.Printf("[WhatsMeow] 🔍 Device JID do Store: %s para WhatsApp ID %d\n", deviceJID, c.whatsappID)
			if deviceJID != "" {
				// Extrair número do JID (remover @s.whatsapp.net ou similar)
				// O JID pode ser no formato: "557592314744" ou "557592314744@s.whatsapp.net"
				phoneNumber = strings.Split(deviceJID, "@")[0]
				fmt.Printf("[WhatsMeow] 📱 Número do telefone extraído do Store: %s para WhatsApp ID %d\n", phoneNumber, c.whatsappID)
			} else {
				fmt.Printf("[WhatsMeow] ⚠️ Device JID vazio no Store para WhatsApp ID %d, tentando obter do banco\n", c.whatsappID)
			}
		} else {
			fmt.Printf("[WhatsMeow] ⚠️ Store ou Store.ID é nil para WhatsApp ID %d, tentando obter do banco\n", c.whatsappID)
		}
		
		// Se não conseguiu obter do Store, tentar do banco de dados
		if phoneNumber == "" {
			var deviceJID string
			err := c.db.QueryRow("SELECT device_jid FROM whatsmeow_device_mapping WHERE whatsapp_id = $1", c.whatsappID).Scan(&deviceJID)
			if err == nil && deviceJID != "" {
				phoneNumber = strings.Split(deviceJID, "@")[0]
				fmt.Printf("[WhatsMeow] 📱 Número do telefone obtido do banco: %s para WhatsApp ID %d\n", phoneNumber, c.whatsappID)
			} else {
				fmt.Printf("[WhatsMeow] ⚠️ Não foi possível obter número do banco para WhatsApp ID %d: %v\n", c.whatsappID, err)
			}
		}
		
		c.sendEventToWebSockets("connection", map[string]interface{}{
			"connection": "open",
			"number":     phoneNumber,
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
		
		// CORREÇÃO: Aguardar Store.ID ser populado antes de salvar (timing issue fix)
		// Store.ID é populado assincronamente pelo WhatsMeow após PairSuccess
		go c.saveDeviceMappingWithRetry()
		
		// Obter número do telefone do próprio usuário conectado
		var phoneNumber string = ""
		if c.client != nil && c.client.Store != nil && c.client.Store.ID != nil {
			deviceJID := c.client.Store.ID.User
			fmt.Printf("[WhatsMeow] 🔍 Device JID do Store no PairSuccess: %s para WhatsApp ID %d\n", deviceJID, c.whatsappID)
			if deviceJID != "" {
				// Extrair número do JID (remover @s.whatsapp.net ou similar)
				phoneNumber = strings.Split(deviceJID, "@")[0]
				fmt.Printf("[WhatsMeow] 📱 Número do telefone extraído no PairSuccess: %s para WhatsApp ID %d\n", phoneNumber, c.whatsappID)
			} else {
				fmt.Printf("[WhatsMeow] ⚠️ Device JID vazio no Store no PairSuccess para WhatsApp ID %d, tentando obter do banco\n", c.whatsappID)
			}
		} else {
			fmt.Printf("[WhatsMeow] ⚠️ Store ou Store.ID é nil no PairSuccess para WhatsApp ID %d, tentando obter do banco\n", c.whatsappID)
		}
		
		// Se não conseguiu obter do Store, tentar do banco de dados
		if phoneNumber == "" {
			var deviceJID string
			err := c.db.QueryRow("SELECT device_jid FROM whatsmeow_device_mapping WHERE whatsapp_id = $1", c.whatsappID).Scan(&deviceJID)
			if err == nil && deviceJID != "" {
				phoneNumber = strings.Split(deviceJID, "@")[0]
				fmt.Printf("[WhatsMeow] 📱 Número do telefone obtido do banco no PairSuccess: %s para WhatsApp ID %d\n", phoneNumber, c.whatsappID)
			} else {
				fmt.Printf("[WhatsMeow] ⚠️ Não foi possível obter número do banco no PairSuccess para WhatsApp ID %d: %v\n", c.whatsappID, err)
			}
		}
		
		c.sendEventToWebSockets("connection", map[string]interface{}{
			"connection": "open",
			"number":     phoneNumber,
		})

	case *events.PushName:
		fmt.Printf("[WhatsMeow] 📸 Evento PushName recebido para WhatsApp ID %d - JID: %s, Nome: %s\n",
			c.whatsappID, v.JID.String(), v.Message.PushName)
		
		jidStr := v.JID.String()
		
		// Se o JID for um @lid, tentar resolver e armazenar mapeamento
		if strings.Contains(jidStr, "@lid") {
			lidJID := v.JID
			// Tentar resolver LID → JID usando múltiplas estratégias
			phoneJID, err := c.resolveLIDToJID(lidJID)
			if err == nil && !phoneJID.IsEmpty() {
				// Armazenar mapeamento para uso futuro
				err = c.storeLIDMapping(lidJID, phoneJID)
				if err == nil {
					fmt.Printf("[WhatsMeow] ✅ Mapeamento LID armazenado via PushName para WhatsApp ID %d: %s → %s\n",
						c.whatsappID, lidJID.String(), phoneJID.String())
				} else {
					fmt.Printf("[WhatsMeow] ⚠️ Erro ao armazenar mapeamento LID para WhatsApp ID %d: %v\n",
						c.whatsappID, err)
				}
			} else {
				fmt.Printf("[WhatsMeow] ⚠️ Não foi possível resolver LID via PushName para WhatsApp ID %d: %v\n",
					c.whatsappID, err)
			}
		} else if strings.Contains(jidStr, "@s.whatsapp.net") {
			// Se o PushName vier com JID real (não @lid), pode ser que já tenhamos um mapeamento
			// Verificar se há algum LID no cache que mapeia para este JID
			// Isso pode ajudar a descobrir mapeamentos inversos
			fmt.Printf("[WhatsMeow] ℹ️ PushName com JID real recebido: %s (pode ajudar a descobrir mapeamentos LID)\n", jidStr)
		}
		
		// Enviar evento de atualização de perfil para o backend
		// O PushName indica atualização de nome, mas não necessariamente de foto
		// Vamos enviar o evento e o backend pode buscar a foto se necessário
		setAt := int64(0)
		if v.Message != nil {
			// MessageInfo não tem SetAt, usar timestamp atual ou zero
			setAt = time.Now().Unix()
		}
		c.sendEventToWebSockets("pushname", map[string]interface{}{
			"jid":      v.JID.String(),
			"pushName": v.Message.PushName,
			"setAt":    setAt,
		})
		// Nota: PushName não contém a foto diretamente, mas indica que o perfil foi atualizado
		// O backend deve buscar a foto usando GetProfilePictureInfo se necessário

	case *events.Receipt:
		// Evento Receipt indica confirmação de entrega/leitura de mensagem
		fmt.Printf("[WhatsMeow] ✅ Evento Receipt recebido para WhatsApp ID %d - MessageIDs: %d, Type: %s\n",
			c.whatsappID, len(v.MessageIDs), v.Type)
		
		// Determinar o tipo de confirmação
		// ReceiptType pode ser: "read", "read-self", "delivered", "delivered-self", "server-error", "inactive", "play"
		var ack int
		var receiptType string
		
		switch v.Type {
		case "read", "read-self":
			ack = 4 // Visualizado (dois checks azuis)
			receiptType = "read"
		case "delivered", "delivered-self":
			ack = 3 // Entregue (dois checks cinzas)
			receiptType = "delivered"
		case "server-error":
			ack = 0 // Erro no servidor
			receiptType = "error"
		default:
			ack = 2 // Outros tipos (entregue)
			receiptType = "other"
		}
		
		// Enviar evento de receipt para cada mensagem
		for _, messageID := range v.MessageIDs {
			// Validar se messageID não está vazio antes de processar
			messageIDTrimmed := strings.TrimSpace(messageID)
			if messageIDTrimmed == "" {
				fmt.Printf("[WhatsMeow] ⚠️ Ignorando Receipt com MessageID vazio para WhatsApp ID %d - Type: %s, Chat: %s\n",
					c.whatsappID, v.Type, v.Chat.String())
				continue
			}
			
			// Obter remoteJid do evento (Receipt tem Chat que é um JID, não um ponteiro)
			remoteJid := v.Chat.String()
			
			// Log detalhado para debug
			fmt.Printf("[WhatsMeow] 📬 Enviando evento Receipt para WhatsApp ID %d - MessageID: %s (len=%d, type=%T), Type: %s, ACK: %d, Chat: %s\n",
				c.whatsappID, messageIDTrimmed, len(messageIDTrimmed), messageIDTrimmed, v.Type, ack, remoteJid)
			
			c.sendEventToWebSockets("receipt", map[string]interface{}{
				"messageId":   messageIDTrimmed,
				"remoteJid":   remoteJid,
				"ack":         ack,
				"receiptType": receiptType,
				"timestamp":   v.Timestamp.Unix(),
			})
		}

	case *events.GroupInfo:
		// Evento GroupInfo indica atualização de informações do grupo (incluindo foto)
		fmt.Printf("[WhatsMeow] 👥 Evento GroupInfo recebido para WhatsApp ID %d - Grupo: %s\n",
			c.whatsappID, v.JID.String())
		
		// Verificar se é realmente um grupo
		if !strings.HasSuffix(v.JID.String(), "@g.us") {
			fmt.Printf("[WhatsMeow] ⚠️ GroupInfo recebido para JID que não é grupo: %s\n", v.JID.String())
			return nil
		}
		
		// Buscar informações completas do grupo usando GetGroupInfo
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		
		groupInfo, err := c.client.GetGroupInfo(ctx, v.JID)
		if err != nil {
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao buscar GroupInfo para grupo %s: %v\n", v.JID.String(), err)
			// Mesmo com erro, enviar evento básico com informações disponíveis
			c.sendEventToWebSockets("groups.update", []map[string]interface{}{
				{
					"id":          v.JID.String(),
					"subject":     v.JID.User, // Usar parte do JID como fallback
					"size":        0,
					"participants": []map[string]interface{}{},
					"creation":    0,
					"owner":       "",
					"desc":        "",
				},
			})
			return nil
		}
		
		// Converter participantes para formato esperado pelo backend
		participants := make([]map[string]interface{}, 0)
		if groupInfo.Participants != nil {
			for _, p := range groupInfo.Participants {
				participants = append(participants, map[string]interface{}{
					"id": p.JID.String(),
				})
			}
		}
		
		// Enviar evento groups.update no formato esperado pelo backend (array de GroupMetadata)
		groupMetadata := map[string]interface{}{
			"id":          groupInfo.JID.String(),
			"subject":     groupInfo.Name,
			"size":        len(participants),
			"participants": participants,
			"creation":    0, // Campo pode não existir
			"owner":       "", // Campo pode não existir
			"desc":        "", // Campo pode não existir
		}
		
		fmt.Printf("[WhatsMeow] 📤 Enviando evento groups.update para WhatsApp ID %d - Grupo: %s, Nome: %s, Participantes: %d\n",
			c.whatsappID, groupInfo.JID.String(), groupInfo.Name, len(participants))
		
		c.sendEventToWebSockets("groups.update", []map[string]interface{}{groupMetadata})

	case *events.Picture:
		// Evento Picture indica mudança na foto de perfil (grupo ou contato)
		fmt.Printf("[WhatsMeow] 📸 Evento Picture recebido para WhatsApp ID %d - JID: %s\n",
			c.whatsappID, v.JID.String())
		
		// Foto foi atualizada, enviar evento para o backend buscar nova foto
		fmt.Printf("[WhatsMeow] 🔄 Foto de perfil atualizada para JID %s - disparando evento para backend buscar\n", v.JID.String())
		c.sendEventToWebSockets("picture.updated", map[string]interface{}{
			"jid": v.JID.String(),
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

// saveDeviceMappingWithRetry tenta salvar o mapeamento com retry
// Aguarda o Store.ID ser populado pelo WhatsMeow antes de salvar
// Isso resolve o problema de timing onde Store.ID ainda é nil quando Connected é disparado
func (c *Client) saveDeviceMappingWithRetry() {
	maxRetries := 10
	retryDelay := 500 * time.Millisecond
	
	fmt.Printf("[WhatsMeow] 🔄 Iniciando saveDeviceMappingWithRetry para WhatsApp ID %d\n", c.whatsappID)
	
	for i := 0; i < maxRetries; i++ {
		// Verificar se Store.ID já está disponível
		if c.client != nil && c.client.Store != nil && c.client.Store.ID != nil {
			deviceJID := c.client.Store.ID.User
			if deviceJID != "" {
				fmt.Printf("[WhatsMeow] ✅ Store.ID disponível após %d tentativas (delay total: %v)\n", 
					i+1, time.Duration(i) * retryDelay)
				c.saveDeviceMapping()
				return
			}
		}
		
		if i < maxRetries-1 {
			fmt.Printf("[WhatsMeow] ⏳ Store.ID ainda não disponível, aguardando... (tentativa %d/%d)\n", 
				i+1, maxRetries)
			time.Sleep(retryDelay)
		}
	}
	
	fmt.Printf("[WhatsMeow] ❌ ERRO CRÍTICO: Store.ID não foi populado após %d tentativas (total: %v)\n", 
		maxRetries, time.Duration(maxRetries) * retryDelay)
	fmt.Printf("[WhatsMeow] ⚠️ Mapeamento NÃO foi salvo para WhatsApp ID %d - envio de mensagens FALHARÁ!\n", 
		c.whatsappID)
}

// getLIDStoreFromContainer tenta acessar o LIDStore do Container usando reflection
func getLIDStoreFromContainer(container *sqlstore.Container) store.LIDStore {
	if container == nil {
		return nil
	}
	
	// Tentar acessar o campo LIDStore usando reflection
	val := reflect.ValueOf(container).Elem()
	
	// Possíveis nomes de campo para LIDStore
	possibleFieldNames := []string{"LIDStore", "LIDs", "lidStore", "lids", "LIDMap"}
	
	for _, fieldName := range possibleFieldNames {
		field := val.FieldByName(fieldName)
		if field.IsValid() && !field.IsNil() {
			// Tentar converter para store.LIDStore
			if lidStore, ok := field.Interface().(store.LIDStore); ok {
				fmt.Printf("[WhatsMeow] ✅ LIDStore encontrado via reflection no campo '%s'\n", fieldName)
				return lidStore
			}
		}
	}
	
	// Se não encontrou, tentar métodos
	possibleMethodNames := []string{"GetLIDStore", "LIDStore", "GetLIDs"}
	for _, methodName := range possibleMethodNames {
		method := reflect.ValueOf(container).MethodByName(methodName)
		if method.IsValid() {
			results := method.Call([]reflect.Value{})
			if len(results) > 0 && !results[0].IsNil() {
				if lidStore, ok := results[0].Interface().(store.LIDStore); ok {
					fmt.Printf("[WhatsMeow] ✅ LIDStore encontrado via reflection no método '%s'\n", methodName)
					return lidStore
				}
			}
		}
	}
	
	return nil
}

// queryLIDFromDatabase consulta o banco de dados diretamente para encontrar mapeamento LID
func (c *Client) queryLIDFromDatabase(lidJID types.JID) (types.JID, error) {
	if c.db == nil {
		return types.JID{}, fmt.Errorf("database connection is nil")
	}
	
	// Possíveis nomes de tabela para mapeamentos LID
	possibleTables := []string{
		"lid_mapping",
		"lid_mappings",
		"whatsmeow_lid_mapping",
		"whatsmeow_lid_mappings",
		"lid_pn_mapping",
		"lid_pn_mappings",
	}
	
	lidStr := lidJID.String()
	
	for _, tableName := range possibleTables {
		var phoneJIDStr string
		query := fmt.Sprintf("SELECT pn FROM %s WHERE lid = $1 LIMIT 1", tableName)
		err := c.db.QueryRow(query, lidStr).Scan(&phoneJIDStr)
		if err == nil && phoneJIDStr != "" {
			phoneJID, err := types.ParseJID(phoneJIDStr)
			if err == nil {
				fmt.Printf("[WhatsMeow] ✅ LID encontrado no banco (tabela %s): %s → %s\n", tableName, lidStr, phoneJIDStr)
				return phoneJID, nil
			}
		}
	}
	
	return types.JID{}, fmt.Errorf("LID not found in database")
}

// convertMessageToJSON converte events.Message para formato JSON adequado
// resolveLIDToJID resolve um LID para JID usando múltiplas estratégias
func (c *Client) resolveLIDToJID(lidJID types.JID) (types.JID, error) {
	if c.client == nil {
		return types.JID{}, fmt.Errorf("client is nil")
	}
	
	lidStr := lidJID.String()
	
	// Estratégia 1: Verificar cache próprio primeiro (mais rápido)
	c.lidCacheMu.RLock()
	if phoneJIDStr, found := c.lidCache[lidStr]; found && phoneJIDStr != "" {
		c.lidCacheMu.RUnlock()
		phoneJID, err := types.ParseJID(phoneJIDStr)
		if err == nil {
			fmt.Printf("[WhatsMeow] ✅ LID resolvido do cache próprio: %s → %s\n", lidStr, phoneJIDStr)
			return phoneJID, nil
		}
	} else {
		c.lidCacheMu.RUnlock()
	}
	
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	
	// Estratégia 2: Tentar usar o LIDStore nativo (se disponível)
	if c.lidStore != nil {
		phoneJID, err := c.lidStore.GetPNForLID(ctx, lidJID)
		if err == nil && !phoneJID.IsEmpty() {
			// Armazenar no cache próprio para próximas consultas
			c.lidCacheMu.Lock()
			c.lidCache[lidStr] = phoneJID.String()
			c.lidCacheMu.Unlock()
			fmt.Printf("[WhatsMeow] ✅ LID resolvido via LIDStore nativo: %s → %s\n", lidStr, phoneJID.String())
			return phoneJID, nil
		}
		// Se retornar erro mas não for "not found", logar mas continuar
		if err != nil && !strings.Contains(err.Error(), "not found") && !strings.Contains(err.Error(), "no rows") {
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao consultar LIDStore: %v\n", err)
		}
	}
	
	// Estratégia 3: Consultar banco de dados diretamente
	phoneJID, err := c.queryLIDFromDatabase(lidJID)
	if err == nil && !phoneJID.IsEmpty() {
		// Armazenar no cache próprio para próximas consultas
		c.lidCacheMu.Lock()
		c.lidCache[lidStr] = phoneJID.String()
		c.lidCacheMu.Unlock()
		fmt.Printf("[WhatsMeow] ✅ LID resolvido via consulta ao banco: %s → %s\n", lidStr, phoneJID.String())
		return phoneJID, nil
	}
	
	// Se nenhuma estratégia funcionou, retornar erro
	return types.JID{}, fmt.Errorf("LID not found: %s (tried cache, LIDStore, and database)", lidStr)
}

// storeLIDMapping armazena um mapeamento LID → JID usando múltiplas estratégias
func (c *Client) storeLIDMapping(lidJID, phoneJID types.JID) error {
	if c.store == nil {
		return fmt.Errorf("store container is nil")
	}
	
	lidStr := lidJID.String()
	phoneStr := phoneJID.String()
	
	// Estratégia 1: Armazenar no cache próprio (sempre)
	c.lidCacheMu.Lock()
	c.lidCache[lidStr] = phoneStr
	c.lidCacheMu.Unlock()
	fmt.Printf("[WhatsMeow] ✅ Mapeamento LID armazenado no cache próprio: %s → %s\n", lidStr, phoneStr)
	
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	
	// Estratégia 2: Tentar usar o LIDStore nativo (se disponível)
	if c.lidStore != nil {
		err := c.lidStore.PutLIDMapping(ctx, lidJID, phoneJID)
		if err != nil {
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao armazenar no LIDStore nativo: %v\n", err)
		} else {
			fmt.Printf("[WhatsMeow] ✅ Mapeamento LID armazenado no LIDStore nativo: %s → %s\n", lidStr, phoneStr)
		}
	}
	
	// Estratégia 3: Tentar armazenar no banco de dados diretamente (se a tabela existir)
	// Isso é opcional e pode falhar se a tabela não existir
	if c.db != nil {
		possibleTables := []string{
			"lid_mapping",
			"lid_mappings",
			"whatsmeow_lid_mapping",
			"whatsmeow_lid_mappings",
			"lid_pn_mapping",
			"lid_pn_mappings",
		}
		
		for _, tableName := range possibleTables {
			query := fmt.Sprintf("INSERT INTO %s (lid, pn) VALUES ($1, $2) ON CONFLICT (lid) DO UPDATE SET pn = $2", tableName)
			_, err := c.db.Exec(query, lidStr, phoneStr)
			if err == nil {
				fmt.Printf("[WhatsMeow] ✅ Mapeamento LID armazenado no banco (tabela %s): %s → %s\n", tableName, lidStr, phoneStr)
				break
			}
		}
	}
	
	return nil
}

// Garante que a estrutura seja compatível com Baileys para detecção de tipo
func (c *Client) convertMessageToJSON(msg *events.Message) map[string]interface{} {
	// Converter a mensagem do WhatsMeow para o formato esperado pelo Baileys
	// Serializar e deserializar para garantir formato JSON correto
	var messageMap map[string]interface{}
	
	if msg.Message != nil {
		// Verificar se é uma mensagem de reação
		isReactionMessage := msg.Message.ReactionMessage != nil
		
		// Primeiro, verificar se há contextInfo na mensagem ANTES de serializar
		// Isso garante que não perdemos informações durante a serialização
		hasContextInfo := c.checkForContextInfo(msg.Message)
		
		if hasContextInfo {
			fmt.Printf("[WhatsMeow] 🔍 Mensagem recebida TEM contextInfo (WhatsApp ID %d)\n", c.whatsappID)
		}
		
		if isReactionMessage {
			fmt.Printf("[WhatsMeow] ❤️ Processando mensagem de REAÇÃO (WhatsApp ID %d)\n", c.whatsappID)
		}
		
		// Serializar para JSON e depois deserializar para map
		// Isso garante que a estrutura seja compatível com o formato esperado
		msgBytes, err := json.Marshal(msg.Message)
		if err == nil {
			json.Unmarshal(msgBytes, &messageMap)
			
			// Se for reação, garantir que a estrutura reactionMessage está correta
			if isReactionMessage {
				c.ensureReactionMessageStructure(msg.Message, messageMap)
			}
			
			// Verificar se o contextInfo já está no messageMap após serialização
			if hasContextInfo {
				contextInfoInMap := false
				for key, value := range messageMap {
					if keyMap, ok := value.(map[string]interface{}); ok {
						if _, hasCI := keyMap["contextInfo"]; hasCI {
							contextInfoInMap = true
							fmt.Printf("[WhatsMeow] ✅ ContextInfo já presente no messageMap em %s\n", key)
							break
						}
					}
				}
				if !contextInfoInMap {
					fmt.Printf("[WhatsMeow] ⚠️ ContextInfo não encontrado no messageMap após serialização, extraindo manualmente...\n")
				}
			}
		} else {
			// Se falhar, criar estrutura vazia
			fmt.Printf("[WhatsMeow] ⚠️ Erro ao serializar mensagem para WhatsApp ID %d: %v\n", c.whatsappID, err)
			messageMap = make(map[string]interface{})
		}
		
		// Extrair contextInfo da mensagem e adicionar ao messageMap
		// O contextInfo pode estar em diferentes tipos de mensagem (text, image, video, etc.)
		// Sempre tentar extrair, mesmo que já esteja no map (para garantir formato correto)
		if hasContextInfo {
			c.extractAndAddContextInfo(msg.Message, messageMap)
		}
	} else {
		messageMap = make(map[string]interface{})
	}

	keyMap := map[string]interface{}{
		"id":         msg.Info.ID,
		"remoteJid":  msg.Info.Chat.String(),
		"fromMe":     msg.Info.IsFromMe,
		"participant": "",
	}

	// Tentar extrair senderPn/participantPn para resolução de @lid
	// Usar a solução nativa do WhatsMeow (LIDStore) para resolver LID → JID
	if !msg.Info.IsFromMe {
		senderJID := msg.Info.Sender.String()
		var resolvedJID string
		
		// Se o sender for um @lid, tentar resolver usando LIDStore nativo
		if strings.Contains(senderJID, "@lid") {
			lidJID, err := types.ParseJID(senderJID)
			if err == nil {
				// Tentar resolver LID → JID usando o LIDStore do Container
				phoneJID, err := c.resolveLIDToJID(lidJID)
				if err == nil && !phoneJID.IsEmpty() {
					resolvedJID = phoneJID.String()
					fmt.Printf("[WhatsMeow] ✅ LID resolvido para WhatsApp ID %d: %s → %s\n",
						c.whatsappID, senderJID, resolvedJID)
				} else {
					fmt.Printf("[WhatsMeow] ⚠️ Não foi possível resolver LID %s para WhatsApp ID %d: %v\n",
						senderJID, c.whatsappID, err)
					resolvedJID = senderJID // Manter o @lid se não conseguir resolver
				}
			} else {
				resolvedJID = senderJID // Manter original se não conseguir parsear
			}
		} else if senderJID != "" && strings.Contains(senderJID, "@s.whatsapp.net") {
			// Já é um JID válido (não @lid)
			resolvedJID = senderJID
		} else {
			resolvedJID = senderJID
		}
		
		// Adicionar participant se for mensagem de grupo
		// Se resolvemos o LID, usar o JID resolvido, senão usar o original
		if msg.Info.IsGroup {
			if resolvedJID != "" && !strings.Contains(resolvedJID, "@lid") {
				keyMap["participant"] = resolvedJID
			} else {
				keyMap["participant"] = senderJID
			}
		}
		
		// Adicionar senderPn se tiver um JID válido resolvido
		// Também adicionar sender_pn (com underscore) para compatibilidade
		if resolvedJID != "" && !strings.Contains(resolvedJID, "@lid") && strings.Contains(resolvedJID, "@s.whatsapp.net") {
			keyMap["senderPn"] = resolvedJID
			keyMap["sender_pn"] = resolvedJID // Compatibilidade com backend
			fmt.Printf("[WhatsMeow] ✅ senderPn/sender_pn adicionado ao keyMap: %s (original: %s)\n", resolvedJID, senderJID)
		} else {
			fmt.Printf("[WhatsMeow] ⚠️ senderPn NÃO adicionado - resolvedJID: '%s', contém @lid: %v, contém @s.whatsapp.net: %v\n",
				resolvedJID, strings.Contains(resolvedJID, "@lid"), strings.Contains(resolvedJID, "@s.whatsapp.net"))
		}
		
		// Para grupos, o participant também pode ser usado como participantPn
		// Também adicionar participant_pn (com underscore) para compatibilidade
		if msg.Info.IsGroup && resolvedJID != "" {
			if !strings.Contains(resolvedJID, "@lid") {
				keyMap["participantPn"] = resolvedJID
				keyMap["participant_pn"] = resolvedJID // Compatibilidade com backend
				fmt.Printf("[WhatsMeow] ✅ participantPn/participant_pn adicionado ao keyMap: %s (grupo)\n", resolvedJID)
			} else {
				// Se ainda for @lid, tentar usar o participant original
				keyMap["participantPn"] = senderJID
				keyMap["participant_pn"] = senderJID // Compatibilidade com backend
				fmt.Printf("[WhatsMeow] ⚠️ participantPn adicionado com @lid original: %s (grupo)\n", senderJID)
			}
		}
	} else {
		// Se for mensagem enviada por nós, ainda pode ter participant em grupos
		if msg.Info.IsGroup {
			keyMap["participant"] = msg.Info.Sender.String()
		}
	}

	result := map[string]interface{}{
		"key":              keyMap,
		"message":          messageMap,
		"messageTimestamp": msg.Info.Timestamp.Unix(),
		"pushName":         msg.Info.PushName,
	}

	// Log para debug: verificar se senderPn/participantPn estão no resultado
	if senderPn, ok := keyMap["senderPn"].(string); ok {
		fmt.Printf("[WhatsMeow] 🔍 DEBUG: senderPn no resultado final: %s\n", senderPn)
	}
	if participantPn, ok := keyMap["participantPn"].(string); ok {
		fmt.Printf("[WhatsMeow] 🔍 DEBUG: participantPn no resultado final: %s\n", participantPn)
	}

	return result
}

// ensureReactionMessageStructure garante que a estrutura reactionMessage está no formato correto
func (c *Client) ensureReactionMessageStructure(msg *waE2E.Message, messageMap map[string]interface{}) {
	if msg.ReactionMessage == nil {
		return
	}
	
	fmt.Printf("[WhatsMeow] ❤️ Garantindo estrutura reactionMessage correta\n")
	
	// Construir estrutura reactionMessage no formato esperado pelo backend
	reactionMsg := map[string]interface{}{}
	
	// Adicionar text (emoji da reação)
	if msg.ReactionMessage.Text != nil {
		reactionMsg["text"] = *msg.ReactionMessage.Text
		fmt.Printf("[WhatsMeow] ❤️ Reação text: %s\n", *msg.ReactionMessage.Text)
	} else {
		reactionMsg["text"] = ""
	}
	
	// Adicionar key com id da mensagem original
	keyMap := map[string]interface{}{}
	if msg.ReactionMessage.Key != nil {
		// MessageKey tem campos: ID (*string), RemoteJID (*string), FromMe (*bool), Participant (*string)
		key := msg.ReactionMessage.Key
		
		if key.ID != nil && *key.ID != "" {
			keyMap["id"] = *key.ID
			fmt.Printf("[WhatsMeow] ❤️ Mensagem original ID: %s\n", *key.ID)
		}
		if key.RemoteJID != nil && *key.RemoteJID != "" {
			keyMap["remoteJid"] = *key.RemoteJID
		}
		if key.FromMe != nil {
			keyMap["fromMe"] = *key.FromMe
		}
		if key.Participant != nil && *key.Participant != "" {
			keyMap["participant"] = *key.Participant
		}
	}
	
	if len(keyMap) > 0 {
		reactionMsg["key"] = keyMap
	}
	
	// Adicionar ao messageMap
	messageMap["reactionMessage"] = reactionMsg
	fmt.Printf("[WhatsMeow] ✅ reactionMessage estruturado e adicionado ao messageMap\n")
}

// checkForContextInfo verifica se a mensagem tem contextInfo antes de processar
func (c *Client) checkForContextInfo(msg *waE2E.Message) bool {
	if msg == nil {
		return false
	}
	
	return (msg.ExtendedTextMessage != nil && msg.ExtendedTextMessage.ContextInfo != nil) ||
		(msg.ImageMessage != nil && msg.ImageMessage.ContextInfo != nil) ||
		(msg.VideoMessage != nil && msg.VideoMessage.ContextInfo != nil) ||
		(msg.AudioMessage != nil && msg.AudioMessage.ContextInfo != nil) ||
		(msg.DocumentMessage != nil && msg.DocumentMessage.ContextInfo != nil)
}

// extractAndAddContextInfo extrai contextInfo da mensagem e adiciona ao messageMap
func (c *Client) extractAndAddContextInfo(msg *waE2E.Message, messageMap map[string]interface{}) {
	if msg == nil {
		return
	}
	
	var contextInfo *waE2E.ContextInfo
	var foundIn string
	
	// Verificar em diferentes tipos de mensagem onde contextInfo pode estar
	if msg.ExtendedTextMessage != nil && msg.ExtendedTextMessage.ContextInfo != nil {
		contextInfo = msg.ExtendedTextMessage.ContextInfo
		foundIn = "ExtendedTextMessage"
	} else if msg.ImageMessage != nil && msg.ImageMessage.ContextInfo != nil {
		contextInfo = msg.ImageMessage.ContextInfo
		foundIn = "ImageMessage"
	} else if msg.VideoMessage != nil && msg.VideoMessage.ContextInfo != nil {
		contextInfo = msg.VideoMessage.ContextInfo
		foundIn = "VideoMessage"
	} else if msg.AudioMessage != nil && msg.AudioMessage.ContextInfo != nil {
		contextInfo = msg.AudioMessage.ContextInfo
		foundIn = "AudioMessage"
	} else if msg.DocumentMessage != nil && msg.DocumentMessage.ContextInfo != nil {
		contextInfo = msg.DocumentMessage.ContextInfo
		foundIn = "DocumentMessage"
	} else if msg.Conversation != nil {
		// Para mensagens de texto simples, o contextInfo pode não estar presente
		// Mas vamos verificar se há algum contextInfo no nível da mensagem
		// (geralmente não há para Conversation, mas verificamos por segurança)
	}
	
	if contextInfo != nil {
		fmt.Printf("[WhatsMeow] 📎 ContextInfo encontrado em %s para WhatsApp ID %d\n", foundIn, c.whatsappID)
		// Serializar contextInfo para JSON e adicionar ao messageMap
		contextInfoBytes, err := json.Marshal(contextInfo)
		if err == nil {
			var contextInfoMap map[string]interface{}
			if err := json.Unmarshal(contextInfoBytes, &contextInfoMap); err == nil {
				// Converter StanzaID (maiúsculo) para stanzaId (minúsculo) para compatibilidade com Baileys
				if stanzaID, ok := contextInfoMap["stanzaID"].(string); ok {
					contextInfoMap["stanzaId"] = stanzaID
					delete(contextInfoMap, "stanzaID")
					fmt.Printf("[WhatsMeow] 🔄 Convertido stanzaID -> stanzaId: %s\n", stanzaID)
				}
				// Adicionar contextInfo ao tipo de mensagem apropriado
				// O backend espera contextInfo dentro do tipo de mensagem específico
				if extendedText, ok := messageMap["extendedTextMessage"].(map[string]interface{}); ok {
					extendedText["contextInfo"] = contextInfoMap
					messageMap["extendedTextMessage"] = extendedText
				} else if imageMsg, ok := messageMap["imageMessage"].(map[string]interface{}); ok {
					imageMsg["contextInfo"] = contextInfoMap
					messageMap["imageMessage"] = imageMsg
				} else if videoMsg, ok := messageMap["videoMessage"].(map[string]interface{}); ok {
					videoMsg["contextInfo"] = contextInfoMap
					messageMap["videoMessage"] = videoMsg
				} else if audioMsg, ok := messageMap["audioMessage"].(map[string]interface{}); ok {
					audioMsg["contextInfo"] = contextInfoMap
					messageMap["audioMessage"] = audioMsg
				} else if docMsg, ok := messageMap["documentMessage"].(map[string]interface{}); ok {
					docMsg["contextInfo"] = contextInfoMap
					messageMap["documentMessage"] = docMsg
				} else if conversation, ok := messageMap["conversation"].(string); ok {
					// Para mensagens de texto simples, converter para ExtendedTextMessage com contextInfo
					extendedTextMsg := map[string]interface{}{
						"text":        conversation,
						"contextInfo": contextInfoMap,
					}
					delete(messageMap, "conversation")
					messageMap["extendedTextMessage"] = extendedTextMsg
					fmt.Printf("[WhatsMeow] 📎 Mensagem de texto simples convertida para ExtendedTextMessage com contextInfo\n")
				}
				
				// Log para debug
				if stanzaId := contextInfo.StanzaID; stanzaId != nil {
					fmt.Printf("[WhatsMeow] 📎 ContextInfo extraído e adicionado ao messageMap - StanzaID: %s\n", *stanzaId)
				} else {
					fmt.Printf("[WhatsMeow] ⚠️ ContextInfo encontrado mas StanzaID está vazio\n")
				}
			} else {
				fmt.Printf("[WhatsMeow] ⚠️ Erro ao serializar contextInfo para JSON\n")
			}
		} else {
			// Log quando não encontra contextInfo - pode ser útil para debug
			fmt.Printf("[WhatsMeow] ℹ️ Nenhum contextInfo encontrado na mensagem (WhatsApp ID %d)\n", c.whatsappID)
		}
	}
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

			err := c.client.Connect()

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

// GetPhoneNumber obtém o número do telefone do próprio usuário conectado
// Tenta obter do Store primeiro, depois do banco de dados
func (c *Client) GetPhoneNumber() string {
	// Tentar obter do Store primeiro
	if c.client != nil && c.client.Store != nil && c.client.Store.ID != nil {
		deviceJID := c.client.Store.ID.User
		if deviceJID != "" {
			phoneNumber := strings.Split(deviceJID, "@")[0]
			if phoneNumber != "" {
				return phoneNumber
			}
		}
	}
	
	// Se não conseguiu do Store, tentar do banco de dados
	if c.db != nil {
		var deviceJID string
		err := c.db.QueryRow("SELECT device_jid FROM whatsmeow_device_mapping WHERE whatsapp_id = $1", c.whatsappID).Scan(&deviceJID)
		if err == nil && deviceJID != "" {
			phoneNumber := strings.Split(deviceJID, "@")[0]
			if phoneNumber != "" {
				return phoneNumber
			}
		}
	}
	
	return ""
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

