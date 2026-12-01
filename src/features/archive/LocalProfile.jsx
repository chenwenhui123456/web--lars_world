import { profileKey, requireLogin, session } from './localAuth'
import { useEffect, useState } from 'react'

const key = 'lars-world:local-profile:v1'
const defaults = { name: '本地访客', bio: '这个浏览器中的个人收藏与动态。', bookmarks: [] }

export function readProfile() {
  if(!session())return defaults
  try {
    const data = JSON.parse(localStorage.getItem(profileKey()))
    return {
      ...data,
      name: typeof data?.name === 'string' ? data.name : session()?.name ?? defaults.name,
      bio: typeof data?.bio === 'string' ? data.bio : defaults.bio,
      bookmarks: Array.isArray(data?.bookmarks) ? data.bookmarks.filter(item => item?.path?.startsWith('/') && !item.path.startsWith('//')) : [],
    }
  } catch {
    return defaults
  }
}

export function saveProfile(patch) {
  const next = { ...readProfile(), ...patch }
  if(!requireLogin())throw Error('请先登录。')
  localStorage.setItem(profileKey(), JSON.stringify(next))
  window.dispatchEvent(new Event('lars-profile-change'))
  return next
}

export function BookmarkButton({ path, title, category }) {
  const [saved, setSaved] = useState(() => readProfile().bookmarks.some(item => item.path === path))
  useEffect(() => { const sync=()=>setSaved(readProfile().bookmarks.some(item=>item.path===path));window.addEventListener('lars-profile-change',sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener('lars-profile-change',sync);window.removeEventListener('storage',sync)} },[path])
  const [error, setError] = useState(false)
  return <span className="la-bookmark">
    <button className="la-button" type="button" aria-pressed={saved} onClick={() => {
      if(!requireLogin())return
      const bookmarks = readProfile().bookmarks
      const exists = bookmarks.some(item => item.path === path)
      try {
        saveProfile({ bookmarks: exists ? bookmarks.filter(item => item.path !== path) : [...bookmarks, { path, title, category }] })
        setSaved(!exists)
        setError(false)
      } catch {
        setError(true)
      }
    }}>{saved ? '已收藏' : '收藏'}</button>
    {error && <small role="alert">收藏未能保存在浏览器。</small>}
  </span>
}
