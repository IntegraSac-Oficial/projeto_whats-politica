package config

import (
	"os"
	"strconv"
)

type Config struct {
	DatabaseURL      string
	APIKey           string
	Port             int
	LogLevel         string
	WhatsAppSessionDir string
}

func Load() *Config {
	port, _ := strconv.Atoi(getEnv("PORT", "8080"))
	
	return &Config{
		DatabaseURL:       getEnv("DATABASE_URL", "postgres://onticket:123456@localhost:5432/onticket?sslmode=disable"),
		APIKey:            getEnv("API_KEY", "changeme"),
		Port:              port,
		LogLevel:          getEnv("LOG_LEVEL", "info"),
		WhatsAppSessionDir: getEnv("WHATSAPP_SESSION_DIR", "./sessions"),
	}
}

func (c *Config) Validate() error {
	if c.DatabaseURL == "" {
		return &ConfigError{Field: "DATABASE_URL", Message: "Database URL is required"}
	}
	if c.APIKey == "" || c.APIKey == "changeme" {
		return &ConfigError{Field: "API_KEY", Message: "API Key must be set"}
	}
	return nil
}

func getEnv(key, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}

type ConfigError struct {
	Field   string
	Message string
}

func (e *ConfigError) Error() string {
	return e.Field + ": " + e.Message
}

