package api

import (
	"log"
	"net/http"
	"strconv"
	"whatsmeow-service/internal/config"
	"whatsmeow-service/internal/client"

	"github.com/gin-gonic/gin"
)

type Server struct {
	config      *config.Config
	router      *gin.Engine
	clientManager *client.Manager
}

func NewServer(cfg *config.Config) *Server {
	gin.SetMode(gin.ReleaseMode)
	if cfg.LogLevel == "debug" {
		gin.SetMode(gin.DebugMode)
	}

	router := gin.Default()
	
	// CORS middleware
	router.Use(corsMiddleware())
	
	// API Key middleware
	router.Use(apiKeyMiddleware(cfg.APIKey))

	clientManager := client.NewManager(cfg)

	server := &Server{
		config:        cfg,
		router:        router,
		clientManager: clientManager,
	}

	server.setupRoutes()

	return server
}

func (s *Server) setupRoutes() {
	api := s.router.Group("/api/v1")
	
	// Health check
	api.GET("/health", s.healthCheck)
	
	// Session routes
	sessions := api.Group("/sessions")
	{
		sessions.POST("/:id/start", s.startSession)
		sessions.POST("/:id/stop", s.stopSession)
		sessions.GET("/:id/qr", s.getQRCode)
		sessions.GET("/:id/status", s.getStatus)
		sessions.GET("/:id/info", s.getSessionInfo)
		sessions.POST("/:id/pause", s.pauseSession)
		sessions.POST("/:id/resume", s.resumeSession)
		sessions.POST("/:id/restart", s.restartSession)
	}
	
	// Message routes
	messages := api.Group("/sessions/:id")
	{
		messages.POST("/send", s.sendMessage)
		messages.POST("/download-media", s.downloadMedia)
		messages.GET("/contact-picture", s.getContactPicture)
		messages.GET("/group-metadata", s.getGroupMetadata)
		messages.POST("/send-reaction", s.sendReaction)
		// New interactive message routes
		messages.POST("/send-poll", s.sendPollMessage)
		messages.POST("/send-buttons", s.sendButtonsMessage)
		messages.POST("/send-list", s.sendListMessage)
		messages.POST("/send-status", s.sendStatusMessage)
		messages.POST("/send-location", s.sendLocationMessage)
		messages.POST("/send-sticker", s.sendStickerMessage)
		messages.POST("/check-number", s.checkNumber)
	}
	
	// Group management routes
	groups := api.Group("/sessions/:id")
	{
		groups.POST("/create-group", s.createGroup)
		groups.POST("/group-participants", s.updateGroupParticipants)
		groups.PUT("/group-subject", s.updateGroupSubject)
		groups.PUT("/group-description", s.updateGroupDescription)
		groups.GET("/list-groups", s.listGroups)
		groups.POST("/leave-group", s.leaveGroup)
		groups.GET("/group-invite-code", s.getGroupInviteCode)
		groups.POST("/group-revoke-invite", s.revokeGroupInvite)
		groups.GET("/group-invite-info", s.getGroupInviteInfo)
	}
	
	// WebSocket route
	api.GET("/sessions/:id/events", s.handleWebSocket)
}

func (s *Server) Start() error {
	addr := ":" + strconv.Itoa(s.config.Port)
	log.Printf("Server listening on %s", addr)
	return http.ListenAndServe(addr, s.router)
}

func corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With, X-API-Key")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
}

func apiKeyMiddleware(apiKey string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Skip auth for health check
		if c.Request.URL.Path == "/api/v1/health" {
			c.Next()
			return
		}

		providedKey := c.GetHeader("X-API-Key")
		if providedKey == "" {
			providedKey = c.Query("api_key")
		}

		if providedKey != apiKey {
			c.JSON(401, gin.H{"error": "Unauthorized"})
			c.Abort()
			return
		}

		c.Next()
	}
}

func (s *Server) healthCheck(c *gin.Context) {
	c.JSON(200, gin.H{
		"status": "ok",
		"service": "whatsmeow-service",
	})
}

