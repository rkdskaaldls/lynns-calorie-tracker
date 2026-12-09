import { storage } from './storage'
import type { AppData } from '../types'

const DRIVE_FOLDER = 'LynnsCalorieTracker'
const DRIVE_FILENAME = 'lynn-cal-backup.json'

export function downloadBackup() {
  const blob = new Blob([storage.exportJson()], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `lynn-cal-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export async function restoreFromFile(file: File): Promise<AppData> {
  const text = await file.text()
  return storage.importJson(text)
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (resp: { access_token?: string; error?: string }) => void
          }) => { requestAccessToken: () => void }
        }
      }
    }
  }
}

function loadGis(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve()
      return
    }
    const existing = document.querySelector(
      'script[data-petal-gis]',
    ) as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () =>
        reject(new Error('Failed to load Google script')),
      )
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.dataset.petalGis = '1'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google script'))
    document.head.appendChild(script)
  })
}

async function getAccessToken(clientId: string): Promise<string> {
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Google sign-in failed'))
          return
        }
        resolve(resp.access_token)
      },
    })
    client.requestAccessToken()
  })
}

async function findOrCreateFolder(token: string): Promise<string> {
  const q = encodeURIComponent(
    `name='${DRIVE_FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  )
  const search = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const searchJson = (await search.json()) as {
    files?: { id: string }[]
  }
  if (searchJson.files?.[0]?.id) return searchJson.files[0].id

  const create = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: DRIVE_FOLDER,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  })
  const created = (await create.json()) as { id: string }
  return created.id
}

async function findBackupFile(
  token: string,
  folderId: string,
): Promise<string | null> {
  const q = encodeURIComponent(
    `name='${DRIVE_FILENAME}' and '${folderId}' in parents and trashed=false`,
  )
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const json = (await res.json()) as { files?: { id: string }[] }
  return json.files?.[0]?.id ?? null
}

export async function backupToDrive(clientId: string): Promise<void> {
  if (!clientId.trim()) {
    throw new Error('Add a Google Client ID in Settings first')
  }
  const token = await getAccessToken(clientId)
  const folderId = await findOrCreateFolder(token)
  const existingId = await findBackupFile(token, folderId)
  const metadata = {
    name: DRIVE_FILENAME,
    parents: existingId ? undefined : [folderId],
  }
  const form = new FormData()
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' }),
  )
  form.append(
    'file',
    new Blob([storage.exportJson()], { type: 'application/json' }),
  )

  const url = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart'

  const res = await fetch(url, {
    method: existingId ? 'PATCH' : 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  if (!res.ok) {
    throw new Error(`Drive upload failed (${res.status})`)
  }
}

export async function restoreFromDrive(clientId: string): Promise<AppData> {
  if (!clientId.trim()) {
    throw new Error('Add a Google Client ID in Settings first')
  }
  const token = await getAccessToken(clientId)
  const folderId = await findOrCreateFolder(token)
  const fileId = await findBackupFile(token, folderId)
  if (!fileId) {
    throw new Error('No backup found in Google Drive')
  }
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) throw new Error(`Drive download failed (${res.status})`)
  const text = await res.text()
  return storage.importJson(text)
}
