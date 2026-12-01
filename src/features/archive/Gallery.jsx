import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArchivePage } from './ArchivePage'
import ArchiveDialog from './ArchiveDialog'
import GalleryCarousel from './GalleryCarousel'
import GalleryOpeningCover from './GalleryOpeningCover'
import './visualUpgrade.css'
import { albums, galleryPath } from './galleryData'
import { BookmarkButton } from './LocalProfile'
import { loadGalleryReader, warmGalleryReaderWhenIdle } from './galleryReaderWarmup'
import './gallery.css'

const years = [...new Set(albums.flatMap(album => album.year ? [album.year] : []))]

export function Gallery() {
  const [params] = useSearchParams()
  const requested = params.get('album')
  return <GalleryShelf key={requested ?? ''} requested={requested} />
}

function GalleryShelf({ requested }) {
  const openingLayer = useRef(null)
  const [year, setYear] = useState('')
  const [open, setOpen] = useState(null)
  const [staged, setStaged] = useState(false)
  const [landed, setLanded] = useState(false)
  const [prepared, setPrepared] = useState(false)
  const [closing, setClosing] = useState(false)
  const [Reader, setReader] = useState(null)
  const [importError, setImportError] = useState(false)
  const filtered = useMemo(() => year ? albums.filter(album => album.year === year) : albums, [year])
  const opening = Boolean(open) && !closing
  const initialIndex = requested && filtered.some(a=>a.id===requested) ? filtered.findIndex(a=>a.id===requested) : 0
  const idleAlbum = !open && !Reader ? filtered[initialIndex] : undefined
  const revealed = landed && prepared

  useEffect(() => warmGalleryReaderWhenIdle(idleAlbum), [idleAlbum])

  const openAlbum = useCallback((album, trigger, track) => {
    setStaged(false)
    setLanded(false)
    setPrepared(false)
    setClosing(false)
    setImportError(false)
    setOpen({ album, trigger, track, left: track.scrollLeft,
      origin: trigger.querySelector('.gallery-book-cover').getBoundingClientRect(),
      scrollX: window.scrollX, scrollY: window.scrollY })
  }, [])

  useEffect(() => {
    if (!opening || Reader) return
    let active = true
    loadGalleryReader().then(
      module => { if (active) setReader(() => module.default) },
      () => { if (active) setImportError(true) },
    )
    return () => { active = false }
  }, [opening, Reader])

  useEffect(() => {
    if (!requested) return
    const frame=requestAnimationFrame(()=>document.querySelector(`[data-album-id="${CSS.escape(requested)}"]`)?.click())
    return()=>cancelAnimationFrame(frame)
  },[requested])
  function closeAlbum() {
    setOpen(null)
    requestAnimationFrame(() => {
      open.track.scrollTo({ left: open.left, behavior: 'instant' })
      open.trigger.focus({ preventScroll: true })
      window.scrollTo({ left: open.scrollX, top: open.scrollY, behavior: 'instant' })
    })
  }

  return <ArchivePage kind="gallery" label="光影档案 /" title="官方图集">
    <p className="gallery-intro">翻阅黄子弘凡工作室摄影与节目官图。<br />{albums.length} 个系列 · {albums.reduce((count, album) => count + album.pages.length, 0)} 张影像</p>
    <div className="gallery-filters" role="group" aria-label="按年份筛选图集">
      <button type="button" aria-pressed={!year} onClick={() => setYear('')}>全部</button>
      {years.map(value => <button key={value} type="button" aria-pressed={year === value}
        onClick={() => setYear(value)}>{value}</button>)}
    </div>
    <GalleryCarousel key={year} albums={filtered} initialIndex={initialIndex}
      openId={open && !revealed ? open.album.id : undefined} onOpen={openAlbum} />
    {open && <ArchiveDialog title={open.album.title} origin={open.origin} entrance={false}
      onClosing={() => setClosing(true)} onDone={closeAlbum} className="la-reader">
      <div className="la-reader-heading">
        <span>{open.album.category}</span>
        <h2>{open.album.title}</h2><BookmarkButton path={galleryPath(open.album)} title={open.album.title} category="官方写真"/>
      </div>
      <div ref={openingLayer} className="la-reader-body" inert={closing} data-gallery-revealed={revealed ? '' : undefined}
        data-gallery-staged={staged ? '' : undefined} data-gallery-prepared={prepared ? '' : undefined}
        data-gallery-landed={landed ? '' : undefined}>
        {Reader && staged && (!closing || prepared)
          ? <Reader key={open.album.id} album={open.album} closing={closing} revealed={revealed} onPrepared={setPrepared} />
          : <div className="la-reader-placeholder" role="status" data-gallery-failed={importError ? '' : undefined}
            aria-label={importError ? undefined : '正在打开图集'}>
            {importError && '阅读器暂不可用，请关闭后重试。'}
          </div>}
        {!importError && <GalleryOpeningCover album={open.album} origin={open.origin} prepared={prepared} openingLayer={openingLayer}
          onStaged={setStaged} onLanded={setLanded} />}
      </div>
    </ArchiveDialog>}
  </ArchivePage>
}

