.PHONY: dev build docker docker-gpu install clean

# ─── Development ────────────────────────────────────────────────────────
dev:
	node start.js --dev

# Start only the backend (auto-reload)
server:
	cd server && node --watch index.js

# Start only the Vite frontend
client:
	cd client && npm run dev -- --port 7070

# Start only the Python bridge
python:
	cd python && python3 bridge.py

# ─── Install ─────────────────────────────────────────────────────────────
install:
	cd server && npm install
	cd client && npm install
	cd python && pip install -r requirements.txt

# ─── Build ───────────────────────────────────────────────────────────────
build:
	cd client && npm run build

# ─── Docker ──────────────────────────────────────────────────────────────
docker:
	docker-compose up --build

docker-gpu:
	docker-compose -f docker-compose.yml -f docker-compose.gpu.yml up --build

docker-down:
	docker-compose down

# ─── Cleanup ─────────────────────────────────────────────────────────────
clean:
	rm -rf client/dist server/node_modules client/node_modules data/
