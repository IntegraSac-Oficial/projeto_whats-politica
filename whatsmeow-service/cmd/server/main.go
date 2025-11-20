package main

import (
	"log"
	"whatsmeow-service/internal/api"
	"whatsmeow-service/internal/config"
)

func main() {
	cfg := config.Load()
	
	if err := cfg.Validate(); err != nil {
		log.Fatalf("Configuration error: %v", err)
	}

	server := api.NewServer(cfg)
	
	log.Printf("Starting WhatsMeow Service on port %d", cfg.Port)
	if err := server.Start(); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

