/*
  Sending files out of the portal. WhatsApp links (wa.me) carry text only, so actual files go through the phone's
  share sheet (Web Share with files), where WhatsApp is one of the targets. Desktop browsers mostly can't share
  files; there the portal sends a link instead.
*/

/** True when this browser can put these files in the share sheet (phones, over HTTPS or localhost). */
export function canShareFiles(files: File[]): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') return false
  try {
    return navigator.canShare({ files })
  } catch {
    return false
  }
}

/** Opens the share sheet with the files. Resolves false when the member closes it without sending. */
export async function shareFiles(files: File[], title: string, text: string): Promise<boolean> {
  try {
    await navigator.share({ files, title, text })
    return true
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return false
    throw err
  }
}

/** A WhatsApp message with the text filled in; the member picks the chat. */
export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

/** Saves a file to the device (a temporary download link). */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.replace(/[^\w.-]+/g, '-')
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
