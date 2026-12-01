import { lazy, Suspense } from 'react'
import { useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import FolderIndex from './FolderIndex'

import { categories, works } from './workData'
import './works.css'

const MusicPage = lazy(() => import('../music/MusicPage'))
const VarietyPage = lazy(() => import('../variety/VarietyPage'))

export function WorksPreview() {
  return <section className="home-featured">
    <header className="works-heading"><h2>精选作品</h2><Link to="/works">查看作品档案 ↗</Link></header>
    <ul className="work-list">
      {categories.map(category => works.find(work => work.category === category.id)).map(work =>
        <li key={work.id}><Link to={`/works/${work.category}/${work.id}`}><span aria-hidden="true">{work.mark}</span>{work.title} ↗</Link></li>,
      )}
    </ul>
  </section>
}

export function WorksArchive() {
  const [params] = useSearchParams()
  const oldCategory = categories.find(category => category.id === params.get('category'))
  return oldCategory ? <Navigate replace to={`/works/${oldCategory.id}`} /> : <FolderIndex />
}

export function WorkCategory() {
  const { category } = useParams()
  const selected = categories.find(item => item.id === category)
  if (!selected) return <Navigate replace to="/works" />

  return <main className={`work-category work-category--${category}`}>
    <Link to="/works">← 作品档案</Link>
    <h1>{selected.title}</h1>
    <p>演示档案 · 正式作品资料待收录</p>
    <WorkResults items={works.filter(work => work.category === category)} />
  </main>
}

function WorkResults({ items }) {
  return items.length ? <ul className="work-list">{items.map(work => <li key={work.id}>
    <Link to={`/works/${work.category}/${work.id}`}>
      <span aria-hidden="true">{work.mark}</span>{work.title} ↗
    </Link>
  </li>)}</ul> : <p>没有匹配的作品。</p>
}

export function WorkSearch() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [order, setOrder] = useState('default')
  const results = works.filter(work => (!category || category === work.category)
    && `${work.title} ${work.description}`.includes(query.trim()))
  if (order === 'reverse') results.reverse()

  return <main className="work-category">
    <Link to="/works">← 作品档案</Link>
    <h1>搜索作品</h1>
    <div className="works-filters">
      <label>关键词 <input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>分类 <select value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">全部</option>
        {categories.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      <label>排序 <select value={order} onChange={event => setOrder(event.target.value)}>
        <option value="default">档案顺序</option><option value="reverse">倒序</option>
      </select></label>
    </div>
    <p aria-live="polite">{results.length} 项演示档案</p>
    <WorkResults items={results} />
  </main>
}

export function WorkRoute() {
  const { category } = useParams()
  if (category === 'music') return <Suspense fallback={<main className="work-category">正在准备 CD 展台…</main>}><MusicPage /></Suspense>
  if (category === 'variety') return <Suspense fallback={<main className="work-category">正在准备综艺画廊…</main>}><VarietyPage /></Suspense>
  return categories.some(item => item.id === category) ? <WorkCategory /> : <WorkDetail />
}

export function WorkDetail() {
  const { id, category } = useParams()
  const work = works.find(item => item.id === id || `${item.category}-demo` === id)
  return <main className="route-message">
    <h1>{work?.title ?? '找不到这个作品'}</h1>
    <p>{work?.description ?? '请检查地址，或返回作品档案。'}</p>
    <Link to={work ? `/works/${work.category}` : '/works'}>← 返回作品档案</Link>
  </main>
}


