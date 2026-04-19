import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api.js'

// ── Projects ──────────────────────────────────────────────────────────
export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then(r => r.projects),
    staleTime: 30_000,
  })
}

export function useProject(id) {
  return useQuery({
    queryKey: ['project', id],
    queryFn:  () => api.get(`/projects/${id}`).then(r => r.project),
    enabled:  !!id,
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post('/projects', data).then(r => r.project),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useUpdateProject(id) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.put(`/projects/${id}`, data).then(r => r.project),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      qc.invalidateQueries({ queryKey: ['project', id] })
    },
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => api.delete(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

// ── Images ────────────────────────────────────────────────────────────
export function useImages(projectId, filters = {}) {
  const params = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
  const qStr = params.toString()
  return useQuery({
    queryKey: ['images', projectId, qStr],
    queryFn:  () => api.get(`/projects/${projectId}/images${qStr ? '?' + qStr : ''}`).then(r => r),
    enabled:  !!projectId,
  })
}

export function usePatchImage(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }) => api.patch(`/projects/${projectId}/images/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['images', projectId] }),
  })
}

export function useBulkImages(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.patch(`/projects/${projectId}/images/bulk/update`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['images', projectId] }),
  })
}

export function useDeleteImages(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (imageIds) => api.delete(`/projects/${projectId}/images/bulk/delete`, { imageIds }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['images', projectId] })
      qc.invalidateQueries({ queryKey: ['project', projectId] })
    },
  })
}

// ── Classes ───────────────────────────────────────────────────────────
export function useClasses(projectId) {
  return useQuery({
    queryKey: ['classes', projectId],
    queryFn:  () => api.get(`/projects/${projectId}/classes`).then(r => r.classes),
    enabled:  !!projectId,
  })
}

export function useCreateClass(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/projects/${projectId}/classes`, data).then(r => r.class),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['classes', projectId] }),
  })
}

export function useDeleteClass(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => api.delete(`/projects/${projectId}/classes/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['classes', projectId] }),
  })
}

// ── Annotations ───────────────────────────────────────────────────────
export function useAnnotations(projectId, imageId) {
  return useQuery({
    queryKey: ['annotations', projectId, imageId],
    queryFn:  () => api.get(`/projects/${projectId}/images/${imageId}/annotations`).then(r => r.annotations),
    enabled:  !!projectId && !!imageId,
    staleTime: 0, // always fresh
  })
}

export function useSaveAnnotations(projectId, imageId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (annotations) =>
      api.post(`/projects/${projectId}/images/${imageId}/annotations`, { annotations }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['annotations', projectId, imageId] })
      qc.invalidateQueries({ queryKey: ['images', projectId] })
    },
  })
}

// ── Versions ──────────────────────────────────────────────────────────
export function useVersions(projectId) {
  return useQuery({
    queryKey: ['versions', projectId],
    queryFn:  () => api.get(`/projects/${projectId}/versions`).then(r => r.versions),
    enabled:  !!projectId,
  })
}

export function useCreateVersion(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => api.post(`/projects/${projectId}/versions`, data).then(r => r.version),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['versions', projectId] }),
  })
}

export function useDeleteVersion(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vId) => api.delete(`/projects/${projectId}/versions/${vId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['versions', projectId] }),
  })
}

// ── Training ──────────────────────────────────────────────────────────
export function useTrainingRuns(projectId) {
  return useQuery({
    queryKey: ['runs', projectId],
    queryFn:  () => api.get(`/projects/${projectId}/train`).then(r => r.runs),
    enabled:  !!projectId,
    refetchInterval: (data) => {
      const hasRunning = Array.isArray(data) && data.some(r => r.status === 'running')
      return hasRunning ? 3000 : false
    },
  })
}

export function useStartTraining(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (config) => api.post(`/projects/${projectId}/train`, config).then(r => r.run),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['runs', projectId] }),
  })
}

export function useStopTraining(projectId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (runId) => api.delete(`/projects/${projectId}/train/${runId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['runs', projectId] }),
  })
}

// ── Models / Inference ────────────────────────────────────────────────
export function useModels(projectId) {
  return useQuery({
    queryKey: ['models', projectId],
    queryFn:  () => api.get(`/projects/${projectId}/models`).then(r => r.models),
    enabled:  !!projectId,
  })
}

// ── AI Assist ─────────────────────────────────────────────────────────
export function useSam(projectId) {
  return useMutation({
    mutationFn: (data) => api.post(`/projects/${projectId}/sam`, data).then(r => r.data),
  })
}

// ── System / Health ──────────────────────────────────────────────────
export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn:  () => api.get('/health'),
    refetchInterval: 30_000,
  })
}

export function useWorkspaceStats() {
  return useQuery({
    queryKey: ['workspace-stats'],
    queryFn:  () => api.get('/workspace/stats'),
  })
}

export function useWorkspaceActivity() {
  return useQuery({
    queryKey: ['workspace-activity'],
    queryFn:  () => api.get('/workspace/activity'),
  })
}

export function useGpuInfo() {
  return useQuery({
    queryKey: ['gpu-info'],
    queryFn:  () => api.get('/projects/none/train/gpu/info'), // Using projects/none for global info
    refetchInterval: 60_000,
  })
}
