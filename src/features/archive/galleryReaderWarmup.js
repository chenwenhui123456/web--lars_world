let readerModule

export function loadGalleryReader() {
  readerModule ??= import('./GalleryReader').catch(error => {
    readerModule = undefined
    throw error
  })
  return readerModule
}

export function warmGalleryReaderWhenIdle(album) {
  const connection = navigator.connection
  if (!album || connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType)) return

  const activity = ['pointerdown', 'keydown', 'wheel']
  let timer
  let idle
  let finished = false

  function cancel() {
    clearTimeout(timer)
    if (idle !== undefined) window.cancelIdleCallback(idle)
    idle = undefined
  }

  function warm() {
    if (document.hidden || finished) return
    finished = true
    stop()
    loadGalleryReader().catch(() => {})

  }

  function schedule() {
    if (finished) return
    cancel()
    if (document.hidden) return
    timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(warm)
      else warm()
    }, 650)
  }

  function stop() {
    cancel()
    for (const event of activity) window.removeEventListener(event, schedule)
    document.removeEventListener('visibilitychange', schedule)
  }

  for (const event of activity) window.addEventListener(event, schedule, { passive: true })
  document.addEventListener('visibilitychange', schedule)
  schedule()
  return stop
}

