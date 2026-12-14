export function resolveAssetUrl(src: string): string {
  if (!src) return ''
  if (/^(https?:|data:|blob:)/i.test(src)) return src
  if (typeof window !== 'undefined') {
    const clean = src.startsWith('/') ? src : `/${src}`
    return `${window.location.origin}${clean}`
  }
  return src
}

export function printHtmlInHiddenIframe(html: string, documentTitle?: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  // Remove eventual iframe antigo antes de criar um novo
  const existing = document.getElementById('hma-print-iframe')
  if (existing) {
    try {
      existing.remove()
    } catch {
      /* noop */
    }
  }

  const prevTitle = document.title
  if (documentTitle) document.title = documentTitle

  const iframe = document.createElement('iframe')
  iframe.id = 'hma-print-iframe'
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.style.opacity = '0'
  iframe.style.pointerEvents = 'none'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow?.document
  const win = iframe.contentWindow
  if (!doc || !win) {
    iframe.remove()
    if (documentTitle) document.title = prevTitle
    return
  }

  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    if (documentTitle) document.title = prevTitle
    setTimeout(() => {
      try {
        iframe.remove()
      } catch {
        /* noop */
      }
    }, 300)
  }

  doc.open()
  doc.write(html)
  doc.close()

  let printed = false
  const triggerPrint = () => {
    if (printed) return
    printed = true
    try {
      win.addEventListener('afterprint', cleanup, { once: true })
      win.focus()
      win.print()
    } catch {
      cleanup()
    }
    setTimeout(cleanup, 60_000)
  }

  const waitImagesAndPrint = () => {
    const imgs = Array.from(doc.images || [])
    if (imgs.length === 0) {
      setTimeout(triggerPrint, 120)
      return
    }
    let remaining = imgs.length
    const onOneDone = () => {
      remaining -= 1
      if (remaining <= 0) setTimeout(triggerPrint, 120)
    }
    imgs.forEach((img) => {
      if (img.complete) {
        onOneDone()
      } else {
        img.addEventListener('load', onOneDone, { once: true })
        img.addEventListener('error', onOneDone, { once: true })
      }
    })
    setTimeout(triggerPrint, 2500)
  }

  setTimeout(waitImagesAndPrint, 60)
}
