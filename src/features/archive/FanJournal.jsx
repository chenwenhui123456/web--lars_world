import { useState } from 'react'
import { Link } from 'react-router-dom'
import { concertTours } from './concertData'
import { readProfile, saveProfile } from './LocalProfile'
import { prepareImage } from './communityData'

const shows=concertTours.flatMap(t=>t.shows.map(s=>({...s,tour:t.title})))
export function FanJournal(){
 const [entries,setEntries]=useState(()=>readProfile().journal??[]),[draft,setDraft]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 function persist(next){try{saveProfile({journal:next});setEntries(next);setError('');return true}catch{setError('保存失败：本地空间可能不足，请减少图片。');return false}}
 return <section className="fan-journal"><header><h2>我的现场时间轴</h2><p>亲自记录每一次到场。浏览和检票不会自动计为参加。</p><button className="la-button" onClick={()=>setDraft({id:crypto.randomUUID(),showId:shows[0]?.id,text:'',public:false,images:[]})}>记录一场演唱会</button></header>
 {error&&<p role="alert">{error}</p>}
 {draft&&<form className="journal-editor" onSubmit={e=>{e.preventDefault();if(persist([draft,...entries.filter(x=>x.id!==draft.id)]))setDraft(null)}}>
 <label>真实场次<select value={draft.showId} onChange={e=>setDraft({...draft,showId:e.target.value})}>{shows.map(s=><option key={s.id} value={s.id}>{s.date} · {s.city} · {s.venue}</option>)}</select></label>
 <label>现场感想<textarea required maxLength={1600} value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})}/></label>
 <label>个人照片<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{const f=e.target.files[0];if(!f)return;setBusy(true);try{const image=await prepareImage(f);setDraft(d=>({...d,images:[image]}))}catch{setError('图片读取失败，请选择12 MB以内图片。')}finally{setBusy(false)}}}/></label>
 {draft.images?.map((im,i)=><img key={i} src={im.src} alt={im.alt}/>)}
 <label><input type="checkbox" checked={draft.public} onChange={e=>setDraft({...draft,public:e.target.checked})}/>标记为公开（仍仅保存在本机，不上传）</label><button disabled={busy} className="la-button">保存记录</button><button type="button" className="la-button" onClick={()=>setDraft(null)}>取消</button></form>}
 {!entries.length&&!draft&&<p className="journal-empty">还没有亲历记录。把第一场现场的照片与心情留在这里。</p>}
 {[...entries].sort((a,b)=>(shows.find(s=>s.id===b.showId)?.date??'').localeCompare(shows.find(s=>s.id===a.showId)?.date??'')).map(entry=>{const show=shows.find(s=>s.id===entry.showId);return <article className="journal-entry" key={entry.id}><div className="journal-ticket-heading"><small>我的现场纪念 · 手动记录</small><time>{show?.date}</time><b>{show?.city}</b></div><h3>{show?.city} · {show?.tour}</h3><small>{show?.venue} · {entry.public?'公开标记 · 本机保存':'私密记录'}</small><p>{entry.text}</p>{entry.images?.map((im,i)=><img key={i} src={im.src} alt={im.alt}/>)}<div><Link to={show?.route??'/concerts'}>查看场次</Link><button className="la-button" onClick={()=>setDraft({...entry})}>编辑记录</button><button className="la-button" onClick={()=>persist(entries.filter(x=>x.id!==entry.id))}>删除记录</button></div></article>})}
 </section>
}
