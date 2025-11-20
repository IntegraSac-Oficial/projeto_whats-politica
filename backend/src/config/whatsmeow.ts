/**
 * Configuração do WhatsMeow Service
 */

export const WHATSMEOW_API_URL = process.env.WHATSMEOW_API_URL || "http://whatsmeow-service:8080";
export const WHATSMEOW_WS_URL = process.env.WHATSMEOW_WS_URL || 
  (process.env.WHATSMEOW_API_URL 
    ? process.env.WHATSMEOW_API_URL.replace("http://", "ws://").replace("https://", "wss://")
    : "ws://whatsmeow-service:8080");
export const WHATSMEOW_API_KEY = process.env.WHATSMEOW_API_KEY || "whatsmeow-secret-key-123";

