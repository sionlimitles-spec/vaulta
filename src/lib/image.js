const MAX_IMAGE_BYTES = 5_000_000
const PHOTO_SIZE = 320

export function fileToPocketPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      reject(new Error('Gunakan foto berformat JPG, PNG, atau WebP.'))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error('Foto terlalu besar. Maksimal 5 MB.'))
      return
    }

    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      try {
        const side = Math.min(image.naturalWidth, image.naturalHeight)
        const sx = (image.naturalWidth - side) / 2
        const sy = (image.naturalHeight - side) / 2
        const canvas = document.createElement('canvas')
        canvas.width = PHOTO_SIZE
        canvas.height = PHOTO_SIZE
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Kanvas tidak tersedia')
        context.drawImage(image, sx, sy, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE)
        resolve(canvas.toDataURL('image/webp', 0.82))
      } catch {
        reject(new Error('Foto tidak bisa diproses di browser ini.'))
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Berkas foto tidak bisa dibaca.'))
    }
    image.src = url
  })
}
