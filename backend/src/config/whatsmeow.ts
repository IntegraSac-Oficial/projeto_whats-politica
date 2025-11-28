/**
 * Configuração do WhatsMeow Service
 */

// Se rodando localmente (não em container), usar localhost:8081 (porta exposta)
// Se rodando em container, usar o nome do serviço:8080 (porta interna)
const isRunningInContainer = process.env.NODE_ENV === 'production' || process.env.DOCKER_ENV === 'true';
const defaultApiUrl = isRunningInContainer 
  ? "http://whatsmeow-service:8080"
  : "http://localhost:8081";

export const WHATSMEOW_API_URL = process.env.WHATSMEOW_API_URL || defaultApiUrl;
export const WHATSMEOW_WS_URL = process.env.WHATSMEOW_WS_URL || 
  (process.env.WHATSMEOW_API_URL 
    ? process.env.WHATSMEOW_API_URL.replace("http://", "ws://").replace("https://", "wss://")
    : defaultApiUrl.replace("http://", "ws://").replace("https://", "wss://"));
export const WHATSMEOW_API_KEY = process.env.WHATSMEOW_API_KEY || "whatsmeow-secret-key-123";

