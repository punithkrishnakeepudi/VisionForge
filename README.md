# Vision Forge 🛠️

Vision Forge is a high-performance, professional-grade annotation tool designed for computer vision teams. It provides a seamless workflow for managing datasets, annotating images, and orchestrating the data labeling pipeline.

## 🚀 Architecture

The project is structured as a monorepo:
- **`apps/web`**: Next.js 15 frontend with Tailwind CSS and Framer Motion.
- **`apps/server`**: Node.js/Express backend for data management and storage.

## 🛠️ Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

## 📥 Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/punithkrishnakeepudi/VisionForge.git
   cd VisionForge
   ```

2. **Install dependencies**:
   Run this in the root directory to install dependencies for all workspaces:
   ```bash
   npm install
   ```

## 🏃 Running the Application

You can run both the frontend and backend simultaneously from the root directory:

### Option 1: Run All (Recommended)
```bash
npm run dev
```

### Option 2: Run Separately
If you prefer to run them in different terminals:

**Frontend:**
```bash
cd apps/web
npm run dev
```

**Backend:**
```bash
cd apps/server
npm run dev
```

## 📂 Data Storage
By default, Vision Forge stores project data locally in your home directory at `~/.visionforge/`. Ensure the application has read/write permissions for this directory.

## 🛠️ Tech Stack
- **Frontend**: Next.js, React, Tailwind CSS, Framer Motion, Lucide React
- **Backend**: Node.js, Express, Sharp (image processing), Zod (validation)
- **Styling**: Modern, premium UI with a "Stitched" aesthetic.

---
Built with ❤️ by the Vision Forge Team.
