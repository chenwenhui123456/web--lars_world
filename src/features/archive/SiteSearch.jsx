import { useEffect, useRef, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { screenWorks } from './screenData'
import { concertTours } from './concertData'
import { albums, galleryPath } from './galleryData'
import { releases, musicPath } from '../music/musicData'
import { varietyCatalog } from '../variety/varietyData'
import { readPosts, currentUser, people } from './communityData'
import { readProfile, BookmarkButton } from './LocalProfile'
import './siteSearch.css'
import './visualUpgrade.css'
import timelinePhotos from './concertTimelinePhotos.json'

const cityAliases={'上海':'Shanghai','北京':'Beijing','成都':'Chengdu','重庆':'Chongqing','南京':'Nanjing','广州':'Guangzhou','深圳':'Shenzhen','杭州':'Hangzhou','天津':'Tianjin','武汉':'Wuhan','澳门':'Macao Macau','西安':'Xian','长沙':'Changsha','合肥':'Hefei','郑州':'Zhengzhou','太原':'Taiyuan','哈尔滨':'Harbin','厦门':'Xiamen'}
const base=[
 ...screenWorks.map(w=>({id:w.id,type:'影视',title:w.title,detail:String(w.year??'')+' '+w.type,cover:w.image,path:'/works/screen?work='+w.id})),
 ...releases.flatMap(r=>[{id:r.id,type:'音乐',title:r.title,detail:r.type,cover:r.cover,path:musicPath(r)},...r.tracks.map(t=>({id:t.id,type:'音乐',title:t.title,detail:r.title,cover:r.cover,path:musicPath(r,t)}))]),
 ...varietyCatalog.filter(v=>v.verification==='participation_verified').map(v=>({id:v.id,type:'综艺',title:v.review?.title??v.title,detail:String(v.year??''),path:'/works/variety?work='+v.id})),
 ...concertTours.flatMap(t=>[{id:t.id,type:'演唱会',title:t.title,detail:t.year,path:'/concerts/'+t.id},...t.shows.map(s=>({id:s.id,type:'演唱会',title:t.title+' · '+s.city,cover:timelinePhotos[s.date]?.src??t.image,detail:s.date+' '+s.venue+' '+(cityAliases[s.city]??''),path:s.route+'?stage=entry'}))]),
 ...albums.map(a=>({id:a.id,type:'官方写真',title:a.title,detail:a.date+' · '+a.pages.length+' 张',cover:a.coverThumb,path:galleryPath(a)})),
]
function history(){try{return JSON.parse(localStorage.getItem('lars-search-history')??'[]')}catch{return []}}
export function SiteSearch(){
 const [params,setParams]=useSearchParams(),[recent,setRecent]=useState(history),[message,setMessage]=useState('')
 const [draft,setDraft]=useState(()=>params.get('q')??''),[q,setQ]=useState(()=>params.get('q')??'')
 const composing=useRef(false),type=params.get('type')??''
 useEffect(()=>{const value=params.get('q')??'';setDraft(value);setQ(value)},[params.get('q')])
 const index=useMemo(()=>[...base,...readPosts().map(p=>({id:p.id,type:'粉丝动态',title:p.body||'图片动态',detail:(p.user===currentUser?readProfile().name:people[p.user]?.name)+' · #'+p.topic+(p.demo?' · 演示动态':' · 本地动态'),cover:p.images[0]?.src,path:'/community?post='+p.id}))],[])
 const results=index.filter(i=>(!type||i.type===type)&&(i.title+' '+i.detail).normalize('NFKC').toLocaleLowerCase().includes(q.trim().normalize('NFKC').toLocaleLowerCase()))
 function query(value){setDraft(value);if(!composing.current)setQ(value)}
 function remember(){if(!q.trim())return;if(params.get('q')!==q.trim())setParams({q:q.trim(),...(type?{type}:{})},{replace:true});const next=[q.trim(),...recent.filter(x=>x!==q.trim())].slice(0,8);try{localStorage.setItem('lars-search-history',JSON.stringify(next));setRecent(next)}catch{setMessage('搜索历史无法保存。')}}
 function highlight(text){const value=String(text??''),at=value.toLowerCase().indexOf(q.trim().toLowerCase());return q.trim()&&at>=0?<>{value.slice(0,at)}<mark>{value.slice(at,at+q.trim().length)}</mark>{value.slice(at+q.trim().length)}</>:value}
 return <main className="site-discovery"><header><small>LARS WORLD / 内容发现</small><h1>寻找你的下一份心动</h1><form onSubmit={e=>{e.preventDefault();if(composing.current)return;setParams({q:draft,...(type?{type}:{})},{replace:true});remember()}}><label htmlFor="global-search">全站搜索</label><div><input id="global-search" type="search" autoComplete="off" placeholder="作品、城市、写真或动态关键词" value={draft} onCompositionStart={()=>{composing.current=true}} onCompositionEnd={e=>{composing.current=false;setQ(e.currentTarget.value)}} onChange={e=>query(e.target.value)}/><button>搜索</button>{q&&<button type="button" onClick={()=>{query('');setParams(type?{type}:{},{replace:true})}}>清空</button>}</div></form></header>
 <nav aria-label="搜索分类">{['','音乐','影视','综艺','演唱会','官方写真','粉丝动态'].map(t=><button key={t} aria-pressed={type===t} onClick={()=>setParams({q,type:t},{replace:true})}>{t||'全部'} ({index.filter(i=>(!t||i.type===t)&&(i.title+' '+i.detail).toLowerCase().includes(q.trim().toLowerCase())).length})</button>)}</nav>
 {!q&&<section className="search-history"><h2>最近搜索</h2>{recent.length?recent.map(x=><button key={x} onClick={()=>query(x)}>{x}</button>):<p>试试“上海”或“除了快乐”。也可以输入图集或作品名称。</p>}</section>}
 <p role="status">{q?'搜索结果':'探索档案'} · {results.length} 项</p>{message&&<p role="alert">{message}</p>}
 {!results.length&&<section className="search-empty"><h2>还没有找到这段记忆</h2><p>换一个作品名、城市或更短的关键词。</p></section>}
 <div className="discovery-results">{results.slice(0,120).map(i=><article key={i.type+i.id} data-kind={i.type}>{i.cover&&<img src={i.cover} alt="" loading="lazy"/>}<div><small className="result-type">{i.type}</small><h2><Link onClick={remember} to={i.path}>{highlight(i.title)}</Link></h2><p>{highlight(i.detail)}</p><BookmarkButton path={i.path} title={i.title} category={i.type}/></div></article>)}</div>
 </main>
}
