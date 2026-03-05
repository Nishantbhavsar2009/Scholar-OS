# Scholar OS — Makefile
# Convenience targets for common development tasks.

.PHONY: dev build setup bridge-run frontend-run clean

# Run both frontend and backend concurrently
dev:
	@echo "Starting Scholar OS..."
	@echo "Run these in separate terminals:"
	@echo "  make bridge-run"
	@echo "  make frontend-run"

# Setup: install all dependencies
setup:
	chmod +x scripts/setup-dev.sh && ./scripts/setup-dev.sh

# Start the frontend dev server
frontend-run:
	cd frontend && npm run dev

# Start the backend bridge
bridge-run:
	cd backend && npm run dev

# Build frontend for production
build:
	cd frontend && npm run build

# Preview production build
preview:
	cd frontend && npm run preview

# Clean build artifacts and caches
clean:
	rm -rf frontend/dist frontend/node_modules/.vite
	rm -rf backend/bridge/scholar_os.sqlite
	rm -rf backend/bridge/logs/*.log

# Test bridge health
health:
	@curl -s http://localhost:3001/health | python3 -m json.tool 2>/dev/null || echo "Bridge not running"
