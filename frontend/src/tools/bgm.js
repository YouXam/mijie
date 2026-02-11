import { ref } from 'vue'

export const bgmEnabled = ref(false)

const audio = typeof window === 'undefined' ? null : new Audio()
if (audio) {
  audio.loop = true
  audio.preload = 'auto'
}

const sourceCache = new Map()
const pendingSource = new Map()
let currentTrackUrl = ''

function getAuthHeaders() {
  const headers = {}
  if (typeof window === 'undefined') return headers
  const token = localStorage.getItem('token')
  if (token) {
    headers.Authorization = 'Bearer ' + token
  }
  return headers
}

async function getTrackSource(trackUrl) {
  if (sourceCache.has(trackUrl)) {
    return sourceCache.get(trackUrl)
  }
  if (pendingSource.has(trackUrl)) {
    return pendingSource.get(trackUrl)
  }
  const task = fetch(trackUrl, {
    method: 'GET',
    headers: getAuthHeaders()
  }).then(async res => {
    if (!res.ok) {
      throw new Error(await res.text())
    }
    const blob = await res.blob()
    const src = URL.createObjectURL(blob)
    sourceCache.set(trackUrl, src)
    return src
  }).finally(() => {
    pendingSource.delete(trackUrl)
  })
  pendingSource.set(trackUrl, task)
  return task
}

function stop(reset = false) {
  if (!audio) return
  audio.pause()
  if (reset) {
    audio.currentTime = 0
  }
}

async function syncPlayback() {
  if (!audio) return
  if (!bgmEnabled.value || !currentTrackUrl.length) {
    stop(true)
    return
  }
  const trackUrl = currentTrackUrl
  try {
    const src = await getTrackSource(trackUrl)
    if (currentTrackUrl !== trackUrl || !bgmEnabled.value) return
    if (audio.src !== src) {
      audio.src = src
    }
    await audio.play()
  } catch (err) {
    if (currentTrackUrl === trackUrl) {
      stop(true)
    }
    const blockedByAutoplay = typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'NotAllowedError'
    if (!blockedByAutoplay) {
      console.error(err)
    }
  }
}

export async function setBgmEnabled(enabled) {
  bgmEnabled.value = !!enabled
  await syncPlayback()
}

export async function toggleBgmEnabled() {
  await setBgmEnabled(!bgmEnabled.value)
}

export async function setBgmTrack(trackUrl) {
  currentTrackUrl = trackUrl || ''
  if (!currentTrackUrl.length) {
    stop(true)
    return
  }
  const currentUrl = currentTrackUrl
  getTrackSource(currentUrl).catch(err => {
    if (currentTrackUrl === currentUrl) {
      console.error(err)
    }
  })
  await syncPlayback()
}

export function clearBgmTrack() {
  currentTrackUrl = ''
  stop(true)
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    stop(false)
    for (const src of sourceCache.values()) {
      URL.revokeObjectURL(src)
    }
  })
}
