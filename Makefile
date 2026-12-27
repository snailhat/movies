.PHONY: lint lint-backend lint-frontend local dev dev-backend dev-frontend build-frontend deploy deploy-backend

# Backend (FastAPI proxy)
lint-backend:
	cd backend && uv run ruff check

dev-backend:
	cd backend && uv run uvicorn main:app --reload --host 0.0.0.0 --port 8080

deploy-backend:
	cd backend && fly deploy

# Frontend (React + Vite)
lint-frontend:
	cd frontend && bunx biome check

dev-frontend:
	cd frontend && bun run dev

build-frontend:
	cd frontend && bun run build

# Combined
lint: lint-backend lint-frontend

dev:
	@echo "Starting backend on :8080 and frontend on :3000..."
	@cd backend && uv run uvicorn main:app --reload --host 0.0.0.0 --port 8080 & \
	  cd ../frontend && bun run dev

# Legacy Streamlit (still running during migration)
local:
	uv run streamlit run Home.py

deploy:
	fly deploy
