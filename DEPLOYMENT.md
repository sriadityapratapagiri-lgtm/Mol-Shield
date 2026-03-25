# MolShield AI Agent - Production Deployment Guide

## 🚀 Architecture Overview

Production-ready FastAPI application with:
- **Redis-backed session management** for horizontal scalability
- **Google Generative AI integration** for chat functionality
- **Structured JSON logging** with latency tracking
- **Multi-stage Docker builds** for minimal image size
- **Health checks and observability** for production monitoring

## 📋 Prerequisites

- Docker 24.0+
- Docker Compose 2.20+
- Google Cloud API Key (for GenAI functionality)

## 🔧 Quick Start

### 1. Configure Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit .env and add your Google API key
vim .env
```

**Required:** Set your `GOOGLE_API_KEY` in `.env`

### 2. Build and Deploy

```bash
# Start all services (FastAPI + Redis)
docker-compose up -d

# View logs
docker-compose logs -f api

# Check health
curl http://localhost:8000/health
```

### 3. Access the API

- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health
- **Base URL:** http://localhost:8000

## 🛠️ Development Setup

### Local Development (without Docker)

```bash
cd backend

# Create virtual environment
python3.12 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start Redis locally
docker run -d -p 6379:6379 redis:7.2-alpine

# Configure environment
export GOOGLE_API_KEY="your_key_here"
export REDIS_URL="redis://localhost:6379"

# Run development server
uvicorn main:app --reload --port 8000
```

## 📡 API Endpoints

### Chat Endpoint (New)

**POST** `/api/v1/chat`

Multi-turn conversation with persistent history.

```bash
curl -X POST http://localhost:8000/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "user-123",
    "message": "Explain quantum entanglement in simple terms"
  }'
```

**Response:**
```json
{
  "session_id": "user-123",
  "response": "Quantum entanglement is...",
  "message_count": 2,
  "latency_ms": 1234.56
}
```

### Clear Session

**DELETE** `/api/v1/session/{session_id}`

```bash
curl -X DELETE http://localhost:8000/api/v1/session/user-123
```

### Molecule Evaluation (Existing)

**POST** `/api/v1/evaluate`

```bash
curl -X POST http://localhost:8000/api/v1/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "molecule_name": "Aspirin",
    "smiles": "CC(=O)Oc1ccccc1C(=O)O"
  }'
```

### Health Check

**GET** `/health`

```bash
curl http://localhost:8000/health
```

**Response:**
```json
{
  "status": "healthy",
  "version": "2.0.0",
  "redis_connected": true,
  "active_sessions": 42
}
```

## 🔍 Observability

### Structured Logging

All logs are output in JSON format for easy ingestion by log aggregators:

```json
{
  "timestamp": "2026-03-25T10:30:45.123Z",
  "level": "INFO",
  "logger": "main",
  "message": "Chat request completed successfully",
  "request_id": "abc-123",
  "session_id": "user-123",
  "latency_ms": 1234.56
}
```

### View Logs

```bash
# Follow API logs
docker-compose logs -f api

# Follow Redis logs
docker-compose logs -f redis

# View last 100 lines
docker-compose logs --tail=100 api
```

### Metrics Tracking

Each request includes:
- **Request ID** (`X-Request-ID` header)
- **Latency measurement** (total and LLM-specific)
- **Session context** (session_id in logs)
- **Error tracking** (with exception traces)

## 🐳 Docker Commands

### Build and Start

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# Scale API workers
docker-compose up -d --scale api=4
```

### Stop and Clean

```bash
# Stop services
docker-compose down

# Stop and remove volumes (clears Redis data)
docker-compose down -v

# Remove all images
docker-compose down --rmi all
```

### Logs and Debugging

```bash
# View logs
docker-compose logs -f

# Execute commands in running container
docker-compose exec api python -c "import redis; print('Redis OK')"

# Shell access
docker-compose exec api /bin/sh
```

### Redis CLI Access

```bash
# Connect to Redis CLI
docker-compose exec redis redis-cli

# Check session keys
docker-compose exec redis redis-cli KEYS "session:*"

# Monitor Redis commands in real-time
docker-compose exec redis redis-cli MONITOR
```

## 🔐 Security Best Practices

1. **Never commit `.env` file** - Contains sensitive API keys
2. **Use non-root user in Docker** - Already configured in Dockerfile
3. **Enable Redis authentication** - Add `requirepass` in production
4. **Use HTTPS in production** - Deploy behind nginx or Traefik
5. **Rate limiting** - Implement at reverse proxy level
6. **Secret management** - Use Docker secrets or cloud secret managers

## 📊 Production Deployment

### Environment-Specific Configuration

```bash
# Production
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Staging
docker-compose -f docker-compose.yml -f docker-compose.staging.yml up -d
```

### Horizontal Scaling

```bash
# Scale to 4 API workers
docker-compose up -d --scale api=4

# Ensure Redis handles connections (max_connections=20 per worker)
```

### Health Check Integration

Configure your load balancer to poll:
```
GET /health
```

Healthy response: `200 OK` with `redis_connected: true`

## 🧪 Testing

```bash
# Health check
curl http://localhost:8000/health

# Chat test
curl -X POST http://localhost:8000/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{"session_id": "test-123", "message": "Hello!"}'

# Load test with Apache Bench
ab -n 1000 -c 10 http://localhost:8000/health
```

## 📦 Project Structure

```
molShield-ml/
├── backend/
│   ├── main.py                  # FastAPI application with chat + evaluate endpoints
│   ├── session_manager.py       # Redis session management
│   ├── config.py                # Pydantic settings
│   ├── database.py              # Neo4j integration
│   ├── molshield_engine.py      # Quantum simulation
│   └── requirements.txt         # Python dependencies
├── Dockerfile                   # Multi-stage production Dockerfile
├── docker-compose.yml           # Service orchestration
├── .env.example                 # Environment template
└── .dockerignore                # Docker build optimization
```

## 🐛 Troubleshooting

### Redis Connection Errors

```bash
# Check Redis is running
docker-compose ps redis

# Test Redis connectivity
docker-compose exec redis redis-cli ping
# Expected output: PONG
```

### LLM Timeout Errors

Adjust timeout in `.env`:
```bash
MODEL_TIMEOUT_SECONDS=60
```

### Memory Issues

```bash
# Check container memory usage
docker stats

# Increase Redis memory limit in docker-compose.yml
command: redis-server --maxmemory 512mb
```

## 📈 Monitoring Recommendations

- **Metrics:** Prometheus + Grafana
- **Logging:** ELK Stack or Datadog
- **Tracing:** OpenTelemetry + Jaeger
- **Alerting:** PagerDuty or Opsgenie

## 📝 License

MIT License - See LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

## 📧 Support

For issues and questions, open a GitHub issue or contact the maintainers.

---

**Built with ❤️ using FastAPI, Redis, and Google GenAI**
