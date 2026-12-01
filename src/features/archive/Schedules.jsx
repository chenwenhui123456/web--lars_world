import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArchivePage } from './ArchivePage'
import { scheduleEvents } from './scheduleData'
import './spaces.css'
import './schedule.css'

const chinaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
})
const categories = ['演唱会', '音乐', '综艺', '其他活动']
const months = [...new Set(scheduleEvents.map(event => event.date.slice(0, 7)))]
const years = [...new Set(months.map(month => month.slice(0, 4)))]

export function Schedules() {
  const today = chinaDate.format(new Date())
  const [year, setYear] = useState('')
  const [month, setMonth] = useState('')
  const [period, setPeriod] = useState('all')
  const [category, setCategory] = useState('')

  const events = scheduleEvents.filter(event =>
    (!category || event.category === category)
    && (!year || event.date.startsWith(year))
    && (!month || event.date.slice(5, 7) === month),
  )
  const ahead = events.filter(event => event.date >= today).reverse()
  const history = events.filter(event => event.date < today)

  return <ArchivePage kind="schedule" label="LARS WORLD" title="公开行程">
    <div className="schedule-filters la-filter" aria-label="行程筛选">
      {[['all', '全部'], ['upcoming', '近期行程'], ['past', '历史行程']].map(([value, label]) =>
        <button key={value} className="la-button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
      <select aria-label="年份" value={year} onChange={event => { setYear(event.target.value); setMonth('') }}>
        <option value="">全部年份</option>{years.map(value => <option key={value} value={value}>{value} 年</option>)}
      </select>
      <select aria-label="月份" value={month} onChange={event => setMonth(event.target.value)}>
        <option value="">全部月份</option>
        {[...new Set(months.filter(value => !year || value.startsWith(year)).map(value => value.slice(5)))].sort()
          .map(value => <option key={value} value={value}>{Number(value)} 月</option>)}
      </select>
      <select aria-label="活动类型" value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">全部类型</option>{categories.map(value => <option key={value}>{value}</option>)}
      </select>
    </div>
    {period !== 'past' && <Agenda title="近期行程" events={ahead} upcoming />}
    {period !== 'upcoming' && <Agenda title="历史行程" events={history} />}
  </ArchivePage>
}

function Agenda({ title, events, upcoming }) {
  return <section className="schedule-agenda">
    <h2>{title} <small>{events.length} 项</small></h2>
    {events.length ? <ol>{events.map(event =>
      <li key={event.id}>
        <time dateTime={event.date}><strong>{event.date.slice(5).replace('-', '.')}</strong><span>{event.date.slice(0, 4)}{event.startTime && ' · ' + event.startTime}</span></time>
        <article>
          <div className="schedule-tags"><span>{event.category}</span><span>{event.status === 'published' ? '已发布' : upcoming || event.status === 'announced' ? '已官宣' : '已归档'}</span></div>
          <h3>{event.title}</h3><p>{event.location}</p>
          <div className="schedule-links">
            <a href={event.sourceUrl} target="_blank" rel="noreferrer">公开来源 ↗</a>
            {event.path && <Link to={event.path}>站内档案 →</Link>}
          </div>
        </article>
      </li>)}</ol> : <p>所选范围暂无已收录的公开活动。</p>}
  </section>
}
