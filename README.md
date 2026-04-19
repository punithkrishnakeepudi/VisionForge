# VisionForge 🔭

> **Open-source Roboflow alternative** — Annotate, train, and deploy computer vision models entirely on your machine.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org)
[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://python.org)
[![Full-Stack Wired](https://img.shields.io/badge/Full--Stack-Integrated-success.svg)](#)

VisionForge is a powerful, locally-hosted platform for managed computer vision workflows. From raw data ingestion to edge deployment, VisionForge gives you full control over your data and models.

---

## ✨ Features

- 📁 **Project Management** — Create and manage multiple computer vision projects.
- 🖼 **Dataset Engine** — Drag-and-drop uploads, bulk management, and automatic thumbnail generation.
- ✏️ **Annotation Canvas** — Professional-grade annotation tools (BBox, Polygon shell) with real-time saving (Ctrl+S).
- 🤖 **AI Assist** — (In Progress) MobileSAM and auto-labeling integration.
- 📦 **Dataset Versions** — Clean versioning with Albumentations-powered augmentations and multi-format exports (YOLOv8, COCO, VOC).
- 🚀 **Live Training** — Train YOLOv8/v11 models with real-time mAP/Loss curves via Socket.IO.
- 📊 **Model Evaluation** — Detailed metrics including Confusion Matrices, Radar charts, and Precision-Recall analysis.
- 🌐 **Deploy** — One-click inference endpoint start/stop with auto-generated Python/cURL snippets.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js**: ≥ 18.x
- **Python**: ≥ 3.10 (for training/inference workers)
- **Make**: (Recommended for easy commands)

### Installation

```bash
# Clone the repository
git clone https://github.com/punithkrishnakeepudi/VisionForge.git
cd VisionForge

# Install all dependencies (Backend + Frontend + Python)
make install
```

### Running the App

```bash
# Start the full-stack app in development mode
make dev
```
Open [http://localhost:7074](http://localhost:7074) in your browser.

---

## 🛠 Tech Stack

- **Frontend**: React 18, Vite, TanStack Query, Recharts, TailwindCSS (for layout)
- **Backend Node**: Express.js, Socket.IO, Better-SQLite3
- **ML Backend**: Python 3.10, FastAPI, Ultralytics YOLO, Albumentations
- **Database**: SQLite (WAL Mode for performance)

---

## 📁 Project Structure

```bash
VisionForge/
├── client/        # React frontend
├── server/        # Express API gateway
├── python/        # ML Workers (Training/Inference/Augmentation)
├── data/          # Persistent storage for images & models
├── Makefile       # Shortcut commands
└── start.js       # Unified process manager
```

---

## 🖼 Screenshots

*Coming Soon...*

---

## 🤝 Contributing

Contributions are welcome! Please check the [todo.md](todo.md) for the roadmap.

---

## 📜 License

MIT © [VisionForge Contributors](https://github.com/punithkrishnakeepudi/VisionForge/graphs/contributors)
