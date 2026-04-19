import { Routes, Route, Navigate } from 'react-router-dom'
import AppShell from './components/layout/AppShell.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Annotate from './pages/Annotate.jsx'
import Dataset from './pages/Dataset.jsx'
import Versions from './pages/Versions.jsx'
import Train from './pages/Train.jsx'
import Evaluate from './pages/Evaluate.jsx'
import ProjectUpload from './pages/Upload.jsx'
import Deploy from './pages/Deploy.jsx'

export default function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Dashboard />} />
        <Route path="/projects/:projectId/upload" element={<ProjectUpload />} />
        <Route path="/projects/:projectId/annotate" element={<Annotate />} />
        <Route path="/projects/:projectId/dataset" element={<Dataset />} />
        <Route path="/projects/:projectId/versions" element={<Versions />} />
        <Route path="/projects/:projectId/train" element={<Train />} />
        <Route path="/projects/:projectId/evaluate" element={<Evaluate />} />
        <Route path="/projects/:projectId/deploy" element={<Deploy />} />
      </Routes>
    </AppShell>
  )
}
