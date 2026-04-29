# Vision Forge: Repository Overview & Progress Report

## About
Vision Forge is a high-performance, end-to-end computer vision annotation platform designed for precision labeling and seamless dataset management. This Proof of Concept (PoC) demonstrates a complete workflow from project initialization to YOLOv8-compatible data export, providing a production-grade experience for AI researchers and developers.

## Tech Stack
- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Lucide React.
- **Backend**: Node.js, Express, Multer (file handling), Archiver (dataset packaging).
- **Core Engine**: Custom HTML5 Canvas-based Annotation Studio.
- **Infrastructure**: Docker, Docker Compose (multi-stage builds).
- **Storage**: Local Filesystem (simulating cloud-scale blob storage).

## Directory Structure
```text
/home/punith/antigravity/anotation-tool/
├── apps/
│   ├── web/            # Next.js Frontend (Landing, Dashboard, Studio)
│   └── server/         # Node.js API (Project, Image, Class & Export APIs)
├── doc/                # Architectural Documentation (PRD, Todo, Workspace)
├── docker-compose.yml  # Full-stack orchestration
└── update.md           # This progress report
```

## Core Modules & Progress
| Module | Responsibility | Status |
|--------|----------------|--------|
| **Landing & Brand** | Public-facing site showcasing features and architecture. | ✅ Complete |
| **Workspace Dashboard**| Project statistics, quick actions, and health metrics. | ✅ Complete |
| **Dataset Manager** | Drag-and-drop image uploads, grid view, and deletion. | ✅ Complete |
| **Class Management** | Ontology control with deterministic color-coding. | ✅ Complete |
| **Annotation Studio** | Precision Bounding Box engine with hotkey support. | ✅ Complete |
| **Export System** | One-click YOLOv8 dataset generation (images/labels/YAML). | ✅ Complete |
| **Command System** | ⌘K Command Palette for rapid app-wide navigation. | ✅ Complete |
| **Persistence (SQL)** | Robust SQLite backend with relational schema & migrations. | ✅ NEW |
| **AI Studio (SAM)** | Magic Wand tool with on-device Segment Anything Model. | ✅ NEW |

## PoC Achievement: "The Complete Lifecycle"
As of today, we have successfully implemented all **13 Phases** of the development roadmap.
...
1. **Creation**: Dynamic project initialization.
2. **Ingestion**: Scalable image upload pipeline.
3. **Definition**: Dynamic class/ontology creation.
4. **Annotation**: High-performance labeling studio with AI-assisted segmentation.
5. **Extraction**: Automated AI-ready export.

## Future Potential & Backend Integrations
Vision Forge is architected for modular expansion:
- **Cloud Transition**: The current FS-based storage is ready to be swapped for **AWS S3** or **Google Cloud Storage**.
- **Database Scale**: Prepared for migration to **PostgreSQL** or **MongoDB** for multi-tenant support.
- **AI-Assisted Labeling**: Integration paths for **Segment Anything Model (SAM)** for auto-masking.
- **Enterprise Security**: Hook points for **OAuth2/RBAC** team-based collaboration.

## Getting Started
```bash
# Start the entire ecosystem via Docker
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001
```
