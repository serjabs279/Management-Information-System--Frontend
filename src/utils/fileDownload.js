const FILENAME_PATTERN = /filename="?([^";]+)"?/i

export function downloadBlobFile(fileName, blob) {
  if (typeof fileName !== 'string' || fileName === '' || !blob) return
  const downloadUrl = URL.createObjectURL(blob)
  const downloadLink = document.createElement('a')
  downloadLink.href = downloadUrl
  downloadLink.download = fileName
  document.body.appendChild(downloadLink)
  downloadLink.click()
  downloadLink.remove()
  URL.revokeObjectURL(downloadUrl)
}

export function readFileNameFromDisposition(contentDisposition, fallbackName) {
  const match = FILENAME_PATTERN.exec(String(contentDisposition ?? ''))
  const fileName = match?.[1]?.trim()
  return fileName ? fileName : fallbackName
}

export async function readBlobErrorMessage(error, fallbackMessage) {
  const errorData = error?.response?.data
  if (errorData && typeof errorData.text === 'function') {
    try {
      const parsed = JSON.parse(await errorData.text())
      if (typeof parsed?.message === 'string' && parsed.message !== '') return parsed.message
    } catch {
      return fallbackMessage
    }
  }
  if (typeof error?.response?.data?.message === 'string') return error.response.data.message
  return fallbackMessage
}
