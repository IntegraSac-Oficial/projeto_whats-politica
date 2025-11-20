package api

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true // Permitir todas as origens (ajustar em produção)
	},
}

type WebSocketEvent struct {
	Type string      `json:"type"`
	Data interface{} `json:"data"`
}

// handleWebSocket gerencia conexões WebSocket para eventos
func (s *Server) handleWebSocket(c *gin.Context) {
	whatsappID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid whatsapp ID"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upgrade connection"})
		return
	}
	defer conn.Close()

	client := s.clientManager.GetClient(whatsappID)
	if client == nil {
		conn.WriteJSON(WebSocketEvent{
			Type: "error",
			Data: map[string]string{"message": "Session not found"},
		})
		return
	}

	// Registrar WebSocket para receber eventos
	client.RegisterWebSocket(conn)
	defer client.UnregisterWebSocket(conn)

	// Manter conexão aberta
	for {
		_, _, err := conn.ReadMessage()
		if err != nil {
			break
		}
	}
}

