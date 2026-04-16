// Central API client — all requests go through /api (proxied by Vite to :7071)

const BASE = '/api'

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) opts.body = JSON.stringify(body)

  const res = await fetch(`${BASE}${path}`, opts)
  const json = await res.json()

  if (!res.ok) {
    const err = new Error(json.error || `HTTP ${res.status}`)
    err.status = res.status
    throw err
  }
  return json
}

const api = {
  get:    (path)         => request('GET',    path),
  post:   (path, body)   => request('POST',   path, body),
  put:    (path, body)   => request('PUT',    path, body),
  patch:  (path, body)   => request('PATCH',  path, body),
  delete: (path, body)   => request('DELETE', path, body),

  // --- Upload (multipart) ---
  upload(projectId, files, split = 'train', onProgress) {
    return new Promise((resolve, reject) => {
      const formData = new FormData()
      formData.append('split', split)
      Array.from(files).forEach(f => formData.append('files', f))

      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${BASE}/projects/${projectId}/images/upload`)

      if (onProgress) {
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) onProgress(Math.round(e.loaded / e.total * 100))
        }
      }

      xhr.onload = () => {
        const json = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300) resolve(json)
        else reject(new Error(json.error || 'Upload failed'))
      }
      xhr.onerror = () => reject(new Error('Network error'))
      xhr.send(formData)
    })
  },
}

export default api
