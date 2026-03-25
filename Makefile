# ============================================================================
# Makefile - Simplified Docker commands for MolShield AI Agent
# ============================================================================

.PHONY: help build up down logs restart clean test health shell redis-cli

# Default target
.DEFAULT_GOAL := help

# ============================================================================
# Help
# ============================================================================
help: ## Show this help message
	@echo "MolShield AI Agent - Docker Management Commands"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

# ============================================================================
# Docker Commands
# ============================================================================
build: ## Build Docker images
	docker-compose build --no-cache

up: ## Start all services
	docker-compose up -d
	@echo ""
	@echo "✓ Services started successfully!"
	@echo "  API:    http://localhost:8000"
	@echo "  Docs:   http://localhost:8000/docs"
	@echo "  Health: http://localhost:8000/health"

down: ## Stop all services
	docker-compose down

logs: ## Follow logs from all services
	docker-compose logs -f

logs-api: ## Follow API logs only
	docker-compose logs -f api

logs-redis: ## Follow Redis logs only
	docker-compose logs -f redis

restart: ## Restart all services
	docker-compose restart

restart-api: ## Restart API service only
	docker-compose restart api

# ============================================================================
# Development
# ============================================================================
dev: ## Start services in foreground with logs
	docker-compose up

rebuild: ## Rebuild and restart services
	docker-compose down
	docker-compose build --no-cache
	docker-compose up -d

scale: ## Scale API to 4 workers
	docker-compose up -d --scale api=4

# ============================================================================
# Cleanup
# ============================================================================
clean: ## Stop services and remove volumes
	docker-compose down -v

clean-all: ## Stop services, remove volumes and images
	docker-compose down -v --rmi all

prune: ## Remove all unused Docker resources
	docker system prune -af --volumes

# ============================================================================
# Testing & Monitoring
# ============================================================================
health: ## Check API health
	@curl -s http://localhost:8000/health | python -m json.tool

test-chat: ## Test chat endpoint
	@curl -s -X POST http://localhost:8000/api/v1/chat \
		-H "Content-Type: application/json" \
		-d '{"session_id": "test-$(shell date +%s)", "message": "Hello! This is a test."}' \
		| python -m json.tool

test-evaluate: ## Test molecule evaluation endpoint
	@curl -s -X POST http://localhost:8000/api/v1/evaluate \
		-H "Content-Type: application/json" \
		-d '{"molecule_name": "Aspirin", "smiles": "CC(=O)Oc1ccccc1C(=O)O"}' \
		| python -m json.tool

# ============================================================================
# Access
# ============================================================================
shell: ## Open shell in API container
	docker-compose exec api /bin/sh

shell-root: ## Open root shell in API container
	docker-compose exec -u root api /bin/sh

redis-cli: ## Connect to Redis CLI
	docker-compose exec redis redis-cli

redis-monitor: ## Monitor Redis commands in real-time
	docker-compose exec redis redis-cli MONITOR

# ============================================================================
# Information
# ============================================================================
status: ## Show service status
	docker-compose ps

stats: ## Show container resource usage
	docker stats --no-stream

sessions: ## List active Redis sessions
	docker-compose exec redis redis-cli KEYS "session:*"

session-count: ## Count active sessions
	@docker-compose exec redis redis-cli KEYS "session:*" | wc -l

# ============================================================================
# Setup
# ============================================================================
setup: ## Initial setup (create .env from example)
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "✓ Created .env file from .env.example"; \
		echo "⚠ Please edit .env and add your GOOGLE_API_KEY"; \
	else \
		echo "✓ .env file already exists"; \
	fi

install-deps: ## Install local development dependencies
	cd backend && pip install -r requirements.txt

# ============================================================================
# Production
# ============================================================================
prod-build: ## Build production image
	docker build -t molshield-api:latest -f Dockerfile .

prod-up: ## Start services in production mode
	docker-compose -f docker-compose.yml up -d

prod-logs: ## View production logs (last 100 lines)
	docker-compose logs --tail=100 api
