export async function copyHtmlToClipboard(html: string): Promise<boolean> {
  try {
    const blob = new Blob([html], { type: 'text/html' })
    const textBlob = new Blob([html], { type: 'text/plain' })
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': blob,
        'text/plain': textBlob,
      }),
    ])
    return true
  } catch {
    // Fallback: copy as plain text
    try {
      await navigator.clipboard.writeText(html)
      return true
    } catch {
      return false
    }
  }
}
