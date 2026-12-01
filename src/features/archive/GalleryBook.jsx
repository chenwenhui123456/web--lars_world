import { memo, useState } from 'react'

export const GalleryBook = memo(function GalleryBook({ album, load = true }) {
  const [failed, setFailed] = useState(false)
  return <span className="gallery-book" data-edition={album.status} style={{ '--cover': album.themeColor, '--cover-ink': album.ink ?? '#fff6e7' }} aria-hidden="true">
    <span className="gallery-book-back" />
    <span className="gallery-book-leaves gallery-book-edge" />
    <span className="gallery-book-leaves gallery-book-top" />
    <span className="gallery-book-leaves gallery-book-bottom" />
    <span className="gallery-book-spine">{album.title}</span>
    <span className="gallery-book-cover">
      <span className="gallery-book-title"><strong>{album.title}</strong><small>{album.category}</small></span>
      <span className="gallery-book-photo">
        {load && (failed
          ? <span>封面暂不可用</span>
          : <img src={album.coverThumb ?? album.cover} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} />)}
      </span>
    </span>
  </span>
})

