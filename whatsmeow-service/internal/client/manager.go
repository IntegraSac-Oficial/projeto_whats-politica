package client

import (
	"sync"
	"whatsmeow-service/internal/config"
)

// Manager gerencia todas as instâncias de clientes WhatsMeow
type Manager struct {
	config  *config.Config
	clients map[int]*Client
	mu      sync.RWMutex
}

// NewManager cria um novo gerenciador de clientes
func NewManager(cfg *config.Config) *Manager {
	return &Manager{
		config:  cfg,
		clients: make(map[int]*Client),
	}
}

// GetClient obtém um cliente existente ou retorna nil
func (m *Manager) GetClient(whatsappID int) *Client {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.clients[whatsappID]
}

// AddClient adiciona um cliente ao gerenciador
func (m *Manager) AddClient(whatsappID int, client *Client) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.clients[whatsappID] = client
}

// RemoveClient remove um cliente do gerenciador
func (m *Manager) RemoveClient(whatsappID int) {
	m.mu.Lock()
	defer m.mu.Unlock()
	if client, exists := m.clients[whatsappID]; exists {
		client.Disconnect()
		delete(m.clients, whatsappID)
	}
}

// GetAllClients retorna todos os clientes (para debug/monitoramento)
func (m *Manager) GetAllClients() map[int]*Client {
	m.mu.RLock()
	defer m.mu.RUnlock()
	
	result := make(map[int]*Client)
	for k, v := range m.clients {
		result[k] = v
	}
	return result
}

