export const paperColor = '#fff6e7'
export const pageAspect = 1.21

export const statusLabels = {
  'studio-photography': '工作室原帖',
  'official-announcement': '官宣',
  'official-photo-shoot': '海报侧拍',
  'credited-official-art': '转载节目官图',
}

export function galleryPages(album, spread) {
  const photos = album.pages.filter((page, index, list) => list.findIndex(item => item.src === page.src) === index)
  const pages = [
    { id: 'cover', src: album.cover, title: album.title, text: album.description, kind: 'cover' },
    { id: 'title', title: album.title, text: album.description, kind: 'title' },
  ]
  // The title occupies the first open spread, so the photo sequence starts on a left page.
  if (spread) pages.push({ id: 'title-verso', title: '留白', kind: 'blank' })
  for (const image of photos) {
    const photo = { ...image, title: image.title ?? image.alt ?? '图集照片' }
    if (spread && photo.width > photo.height) {
      // LeafThrough opens onto [1, 2], [3, 4], and so on.
      if (pages.length % 2 === 0) pages.push({ id: 'flyleaf-' + image.id, title: '留白', kind: 'blank' })
      pages.push({ ...photo, id: image.id + '-left', half: 'left' })
      pages.push({ ...photo, id: image.id + '-right', half: 'right' })
    } else {
      pages.push(photo)
    }
  }
  // Each spread sheet has two sides. End on a real back cover rather than an empty spread.
  if (pages.length % 2 === 0) pages.push({ id: 'blank', title: '留白', kind: 'blank' })
  pages.push({ id: 'back', title: '封底', kind: 'back' })
  return pages
}

function decodePhoto(src, signal) {
  const image = new Image()
  const cancel = () => image.removeAttribute('src')
  signal.addEventListener('abort', cancel, { once: true })
  image.src = src
  return image.decode().then(() => image, () => null)
    .finally(() => signal.removeEventListener('abort', cancel))
}

function paperTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 19
  const ink = canvas.getContext('2d')
  ink.fillStyle = paperColor
  ink.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}

export async function printGalleryPages(pages, album, { from, to, previous, signal }) {
  // StrictMode can cancel before allocating page canvases or starting image requests.
  await Promise.resolve()
  signal.throwIfAborted()
  const photos = new Map()
  const paper = previous?.paper ?? paperTexture()
  const unavailable = new Set()
  const textures = await Promise.all(pages.map(async (page, index) => {
    const existing = previous?.textures[index]
    if (index < from || index > to || page.kind === 'blank') {
      if (existing?.src === paper) return existing
      return { src: paper, alt: page.title, text: page.text ?? '' }
    }
    if (existing && existing.src !== paper) {
      if (previous.unavailable.has(page.id)) unavailable.add(page.id)
      return existing
    }
    if (page.src && !photos.has(page.src)) photos.set(page.src, decodePhoto(page.src, signal))
    const image = await photos.get(page.src)
    signal.throwIfAborted()
    const canvas = document.createElement('canvas')
    const paperWidth = 1440
    const paperHeight = Math.floor(paperWidth * pageAspect)
    const resolution = page.src ? 5 / 6 : 2 / 3
    canvas.width = paperWidth * resolution
    canvas.height = Math.round(paperHeight * resolution)
    const ink = canvas.getContext('2d')
    ink.scale(resolution, resolution)
    const isCover = page.kind === 'cover' || page.kind === 'back'
    ink.fillStyle = isCover ? album.themeColor : paperColor
    ink.fillRect(0, 0, paperWidth, paperHeight + 1)
    if (image) {
      const photoTop = page.kind === 'cover' ? 328 : 30
      const photoHeight = paperHeight - photoTop - 30
      const spreadWidth = page.half ? paperWidth * 2 : paperWidth
      const scale = Math.min((spreadWidth - 60) / image.naturalWidth, photoHeight / image.naturalHeight)
      const width = image.naturalWidth * scale
      const height = image.naturalHeight * scale
      ink.imageSmoothingQuality = 'high'
      // Both halves share one coordinate system with no padding at the binding.
      const offset = page.half === 'right' ? paperWidth : 0
      ink.drawImage(image, (spreadWidth - width) / 2 - offset, photoTop + (photoHeight - height) / 2, width, height)
    }
    if (isCover || page.kind === 'title') {
      const top = page.kind === 'cover' ? 170 : paperHeight * .46
      ink.fillStyle = isCover ? (album.ink ?? paperColor) : '#25201e'
      ink.font = '900 126px "Microsoft YaHei", sans-serif'
      ink.textAlign = 'center'
      ink.fillText(album.title, paperWidth / 2, top, 1250)
      ink.font = '700 45px "Microsoft YaHei", sans-serif'
      ink.fillText(album.category, paperWidth / 2, top + 92, 1250)
      if (page.kind === 'title') {
        ink.fillStyle = album.themeColor
        ink.fillRect(650, top + 145, 140, 11)
        ink.fillStyle = '#554537'
        ink.font = '44px "Microsoft YaHei", sans-serif'
        ink.fillText(album.description, paperWidth / 2, top + 245, 1220)
      }
    }
    if (image) unavailable.delete(page.id)
    else if (page.src) {
      unavailable.add(page.id)
      ink.fillStyle = isCover ? (album.ink ?? paperColor) : '#554537'
      ink.font = '64px "Microsoft YaHei", sans-serif'
      ink.textAlign = 'center'
      ink.fillText('图片暂不可用', paperWidth / 2, 1100, 1200)
    }
    return { src: canvas, alt: unavailable.has(page.id) ? `${page.title}（图片暂不可用）` : page.title, text: page.text ?? '' }
  }))
  return { textures, unavailable, paper }
}

