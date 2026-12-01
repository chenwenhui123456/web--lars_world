import AuthPage from './AuthPage'
import { session, logout, requireLogin, claimLegacy } from './localAuth'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArchivePage } from './ArchivePage'
import ArchiveDialog from './ArchiveDialog'
import { BookmarkButton, readProfile, saveProfile } from './LocalProfile'
import './spaces.css'
import './communityUpgrade.css'
import './visualUpgrade.css'
import { albums } from './galleryData'
import { releases } from '../music/musicData'
import timelinePhotos from './concertTimelinePhotos.json'
import { Burger } from './Burger'
import { FanJournal } from './FanJournal'
import { addPost, currentUser, people, prepareImage, readPosts, savePosts, topicList, updatePost } from './communityData'

const postedDate = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Shanghai' })

function Avatar({ user }) {
  const person = people[user] ?? people.visitor
  if(user!==currentUser && person.avatar)return <img className="la-avatar" src={person.avatar} alt="用户头像"/>
  if(user===currentUser && readProfile().avatar)return <img className="la-avatar" src={readProfile().avatar} alt="本地头像"/>
  return <span className="la-avatar" style={{ background: person.color }} aria-hidden="true">{person.initials}</span>
}
function BookmarkArtwork({ item }) {
  const url=new URL(item.path,window.location.origin)
  const album=albums.find(a=>a.id===url.searchParams.get('album'))
  const release=releases.find(r=>r.id===url.searchParams.get('release'))
  const post=readPosts().find(p=>p.id===url.searchParams.get('post'))
  const date=decodeURIComponent(url.pathname).match(/20\d{2}-\d{2}-\d{2}/)?.[0]
  const src=album?.coverThumb??release?.cover??post?.images[0]?.src??timelinePhotos[date]?.src
  return src?<img className="bookmark-artwork" src={src} alt="" loading="lazy"/>:<span className="bookmark-artwork bookmark-type">{item.category}</span>
}
const displayName = user => user === currentUser ? readProfile().name : people[user]?.name ?? '本地访客'
const profileLink = id => `/account?user=${id}`

export function Community() {
  const [params] = useSearchParams()
  const postId = params.get('post')
  const [posts, setPosts] = useState(readPosts)
  const [profile, setProfile] = useState(readProfile)
  useEffect(() => {
    const sync = () => setProfile(readProfile())
    const syncPosts = () => setPosts(readPosts())
    window.addEventListener('lars-profile-change', sync)
    window.addEventListener('storage', syncPosts)
    return () => {
      window.removeEventListener('lars-profile-change', sync)
      window.removeEventListener('storage', syncPosts)
    }
  }, [])
  const [sort, setSort] = useState('latest')
  const [topic, setTopic] = useState('')
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [lightbox, setLightbox] = useState(null)
  const editor = useRef(null)
  function commit(next) {
    if(!requireLogin())return false
    try {
      savePosts(next)
      setPosts(next)
      setError('')
      return true
    } catch {
      setError('当前浏览器无法保存更多内容。请减少图片数量，或检查本地存储设置。')
      return false
    }
  }
  const feed = posts.filter(post => postId ? post.id === postId : !topic || post.topic === topic).sort((a, b) => {
    const recency = Date.parse(b.createdAt) - Date.parse(a.createdAt)
    return sort === 'hot' ? b.likes + b.comments.length - a.likes - a.comments.length || recency : recency
  })
  return <ArchivePage kind="community" label="LARS WORLD" title="粉丝广场">
    <p className="la-intro">和蟹黄堡们聊聊音乐、舞台和喜欢的瞬间。</p>
    {postId && <p><Link to="/community">← 返回全部动态</Link></p>}
    <div className="la-forum">
      <div>
        <Composer inputRef={editor} quote={quote} onCancelQuote={() => setQuote(null)} onSubmit={draft => {
          const ok = commit(addPost(posts, { ...draft, quote: quote?.id }))
          if (ok) { setQuote(null); setTopic(''); setSort('latest') }
          return ok
        }} />
        {error && <p role="alert" className="la-error">{error}</p>}
        <div className="la-filter la-feed-filter" aria-label="动态排序">
          <button className="la-button" aria-pressed={sort === 'latest'} onClick={() => setSort('latest')}>最新</button>
          <button className="la-button" aria-pressed={sort === 'hot'} onClick={() => setSort('hot')}>热门</button>
          {topic && <button className="la-button" onClick={() => setTopic('')}>#{topic} ×</button>}
        </div>
        {feed.length === 0 && <p>{postId ? '这条动态已不可用。' : '这个话题还没有动态。'}</p>}
        {feed.map(post => <FeedPost key={post.id} post={post} quote={posts.find(item => item.id === post.quote)}
          onEdit={body => commit(updatePost(posts,post.id,item=>({...item,body:body.trim().slice(0,800),modifiedAt:new Date().toISOString()})))}
          onDelete={() => { if(commit(posts.filter(item=>item.id!==post.id))) { try {saveProfile({bookmarks:readProfile().bookmarks.filter(b=>b.path!=='/community?post='+post.id)})}catch{setError('动态已删除，收藏索引未能更新。')} } }}
          onTopic={() => setTopic(post.topic)} onImage={index => setLightbox({ images: post.images, index })}
          onLike={() => commit(updatePost(posts, post.id, item => ({ ...item, likeUsers: item.liked ? (item.likeUsers??[]).filter(id=>id!==currentUser) : [...(item.likeUsers??[]),currentUser], liked: !item.liked, likes: item.likes + (item.liked ? -1 : 1) })))}
          onComment={text => commit(updatePost(posts, post.id, item => ({ ...item, comments: [...item.comments, { text, id: crypto.randomUUID(), user: currentUser }] })))}
          onShare={() => { setQuote(post); editor.current.scrollIntoView({ block: 'center' }); editor.current.focus({ preventScroll: true }) }} />)}
      </div>
      <aside className="la-community-aside" data-archive-entry>
        <section className="community-identity">
          <div className="community-mascot"><Burger/></div>
          <div><strong>{session() ? profile.name : '蟹黄堡'}</strong><small>蟹黄堡俱乐部</small></div>
          {session() ? <Link to="/account">我的主页 →</Link> : <Link to="/login?return=/community">登录参与 →</Link>}
          {session() && <p>{posts.filter(post => post.user === currentUser).length} 条动态 · {profile.bookmarks.length} 项收藏</p>}
        </section>
        <h2>话题</h2>
        {[['', '全部动态'], ...topicList.map(item => [item, '#' + item])].map(([value, label]) =>
          <button type="button" className="la-button" aria-pressed={topic === value} key={label} onClick={() => setTopic(value)}>{label}</button>)}
        <p className="community-local">互动保存在当前浏览器。</p>
      </aside>
    </div>
    {lightbox && <ArchiveDialog title="动态图片" onDone={() => setLightbox(null)} className="la-lightbox">
      <img src={lightbox.images[lightbox.index].src} alt={lightbox.images[lightbox.index].alt} />
      {lightbox.images.length > 1 && <div className="la-reader-footer">
        <button className="la-button" disabled={lightbox.index === 0} onClick={() => setLightbox({ ...lightbox, index: lightbox.index - 1 })}>上一张</button>
        <span>{lightbox.index + 1} / {lightbox.images.length}</span>
        <button className="la-button" disabled={lightbox.index + 1 === lightbox.images.length} onClick={() => setLightbox({ ...lightbox, index: lightbox.index + 1 })}>下一张</button>
      </div>}
    </ArchiveDialog>}
  </ArchivePage>
}

function Composer({ inputRef, quote, onCancelQuote, onSubmit }) {
  const [body, setBody] = useState('')
  const [topic, setTopic] = useState(topicList[0])
  const [pictures, setPictures] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  return <form className="la-composer" data-archive-entry onSubmit={event => {
    event.preventDefault()
    if (busy || (!body.trim() && !pictures.length && !quote)) return
    if (onSubmit({ body: body.trim(), topic, images: pictures })) {
      setPictures([]); setBody(''); setMessage('已保存在本机。')
    }
  }}>
    <div className="composer-person"><Avatar user={currentUser}/><span>{readProfile().name}</span></div><label htmlFor="la-post-editor"><strong>{quote ? '转发动态' : '写动态'}</strong></label>
    <textarea id="la-post-editor" ref={inputRef} value={body} maxLength={800} rows={2}
      onChange={event => setBody(event.target.value)} placeholder="说说今天想分享的作品或回忆…" />
    {quote && <div className="la-quote">
      <span>{displayName(quote.user)}：{quote.body || '图片动态'}</span>
      <button type="button" className="la-button" onClick={onCancelQuote}>取消转发</button>
    </div>}
    {pictures.length > 0 && <div className="la-pictures">{pictures.map((image, i) => <button type="button" key={i} aria-label={`移除图片 ${i + 1}`}
      onClick={() => setPictures(items => items.filter((_, index) => index !== i))}><img src={image.src} alt={image.alt} /><span>×</span></button>)}</div>}
    <div className="la-editor-actions">
      <label className="la-upload">添加图片 <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif"
        disabled={busy || pictures.length >= 9} onChange={async event => {
          const files = [...event.target.files].slice(0, 9 - pictures.length)
          event.target.value = ''
          if (!files.length) return
          setBusy(true)
          setMessage('正在准备图片预览…')
          const results = await Promise.allSettled(files.map(prepareImage))
          setPictures(items => [...items, ...results.filter(r => r.status === 'fulfilled').map(r => r.value)].slice(0, 9))
          setBusy(false)
          setMessage(results.some(r => r.status === 'rejected') ? '部分图片无法读取，或超过 12 MB。' : '')
        }} /></label>
      <select aria-label="选择话题" value={topic} onChange={event => setTopic(event.target.value)}>{topicList.map(item => <option key={item}>{item}</option>)}</select>
      <button className="la-button la-publish" type="submit" disabled={busy || (!body.trim() && !pictures.length && !quote)}>发布</button>
    </div>
    {message && <p role="status" className="la-caption">{message}</p>}
  </form>
}

function FeedPost({ post, quote, onTopic, onImage, onLike, onComment, onShare, onEdit, onDelete }) {
  const [fullText,setFullText]=useState(false)
  const [editing,setEditing]=useState(false),[edited,setEdited]=useState(post.body),[deleting,setDeleting]=useState(false)
  const [expanded, setExpanded] = useState(false)
  const [comment, setComment] = useState('')
  return <article className="la-post">
    <header><Avatar user={post.user} /><div>
      <Link to={profileLink(post.user)}><strong>{displayName(post.user)}</strong></Link>
      <div className="la-caption"><time dateTime={post.createdAt}>{postedDate.format(new Date(post.createdAt))}</time>{post.demo ? ' · 演示动态' : ' · 本地动态'}</div>
    </div></header>
    {onTopic && <button className="la-topic" onClick={onTopic}>#{post.topic}</button>}
    {post.body && <p className="la-post-body">{post.body.length>240&&!fullText?post.body.slice(0,240)+'…':post.body}{post.body.length>240&&<button className="la-topic" onClick={()=>setFullText(!fullText)}>{fullText?'收起':'展开全文'}</button>}</p>}
    {quote && <blockquote className="la-quote"><strong>{displayName(quote.user)}</strong>{quote.demo ? ' · 演示动态' : ''}<p>{quote.body || '图片动态'}</p></blockquote>}
    {post.images.length > 0 && <div className="la-pictures" data-count={post.images.length}>{post.images.map((image, index) => onImage
      ? <button type="button" key={index} aria-label={`查看图片 ${index + 1}`} onClick={() => onImage(index)}><img loading="lazy" src={image.src} alt={image.alt} /></button>
      : <img loading="lazy" key={index} src={image.src} alt={image.alt} />)}</div>}
    <div className="la-post-management"><Link to={'/community?post='+post.id}>查看动态</Link> {post.user===currentUser && onEdit && <><button onClick={()=>{setEdited(post.body);setEditing(true)}}>编辑</button><button onClick={()=>setDeleting(true)}>删除</button></>}</div>
    {editing && <form onSubmit={e=>{e.preventDefault();if(onEdit(edited))setEditing(false)}}><textarea aria-label="编辑动态正文" maxLength={800} value={edited} onChange={e=>setEdited(e.target.value)}/><button className="la-button" disabled={!edited.trim()}>保存修改</button><button type="button" className="la-button" onClick={()=>setEditing(false)}>取消</button></form>}
    {deleting && <p>删除这条本地动态？<button className="la-button" onClick={onDelete}>确认删除</button><button className="la-button" onClick={()=>setDeleting(false)}>取消</button></p>}
    {onLike && <div className="la-post-actions">
      <button className="la-button" type="button" aria-pressed={post.liked} onClick={onLike}><span aria-hidden="true">♥</span> {post.liked ? '已赞' : '点赞'}{post.likes ? ' '+post.likes : ''}</button>
      <button className="la-button" type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>评论 {post.comments.length}</button>
      <BookmarkButton path={'/community?post='+post.id} title={post.body.slice(0,40)||'图片动态'} category="粉丝动态"/>
      <button className="la-button" type="button" onClick={onShare}>转发 ↗</button>
    </div>}
    {expanded && <section className="la-comments" aria-label="评论">
      {post.comments.map(item => <p key={item.id}><Link to={profileLink(item.user)}><strong>{displayName(item.user)}</strong></Link> {item.text} <button className="la-button" onClick={()=>setComment('回复 '+displayName(item.user)+'：')}>回复</button></p>)}
      <form onSubmit={event => { event.preventDefault(); if (comment.trim() && onComment(comment.trim())) setComment('') }}>
        <input aria-label="写评论" placeholder="写一条评论…" maxLength={240} value={comment} onChange={event => setComment(event.target.value)} />
        <button className="la-button" disabled={!comment.trim()}>发送</button>
      </form>
    </section>}
  </article>
}

export function Profile() {
  const [params] = useSearchParams()
  const user = Object.hasOwn(people, params.get('user')) ? params.get('user') : currentUser
  if(!session()&&!Object.hasOwn(people,params.get('user')))return <AuthPage/>
  return <ProfileView key={user} user={user} />
}

function ProfileView({ user }) {
  const local = user === currentUser
  const [profile, setProfile] = useState(readProfile)
  useEffect(()=>{const sync=()=>setProfile(readProfile());window.addEventListener('lars-profile-change',sync);return()=>window.removeEventListener('lars-profile-change',sync)},[])
  const [bookmarkType,setBookmarkType]=useState('')
  const [tab, setTab] = useState('posts')
  const [message, setMessage] = useState(null)
  const [posts] = useState(readPosts)
  const own = posts.filter(post => post.user === user)
  const name = local ? profile.name : people[user].name
  const tabs = [['posts', '我的发布'], ['bookmarks', '收藏'], ['activity', '互动记录'], ['journal', '追星时间轴'], ['settings', '设置']]
  const liked = posts.filter(post => post.liked)
  const comments = posts.flatMap(post => post.comments.filter(comment => comment.user === currentUser).map(comment => ({ ...comment, post })))
  return <ArchivePage kind="account" label={local ? '当前浏览器' : '演示个人主页'} title={local ? '我的追星宇宙' : name}>
    <div className="la-profile"><Avatar user={user} /><div><strong className="profile-name">{name}</strong><small>MY LARS WORLD · {local ? '本地档案' : '演示资料'}</small></div><p>{local ? profile.bio : people[user].bio}</p>
      <Link className="la-button" to="/community">返回粉丝广场</Link></div>
    {local && <nav className="la-filter" aria-label="个人中心分类">{tabs.map(([id, label]) =>
      <button type="button" className="la-button" key={id} aria-pressed={tab === id}
        onClick={() => { setTab(id); setMessage(null) }}>{label}</button>)}</nav>}
    {local && <div className="profile-stats"><span>{own.length} 条发布</span><span>{profile.bookmarks.length} 项收藏</span><span>{(profile.journal??[]).length} 场亲历记录</span></div>}
    <section className="la-profile-feed">
      {local && tab==='journal' && <FanJournal/>}
      {tab === 'posts' && <>
        <h2>{local ? '我的发布' : '演示动态'}</h2>
        {own.length ? own.map(post => <FeedPost key={post.id} post={post} quote={posts.find(item => item.id === post.quote)} />) : <p>这里还没有动态。</p>}
      </>}
      {local && tab === 'bookmarks' && <>
        <h2>收藏</h2><div className="la-filter">{['',...new Set(profile.bookmarks.map(b=>b.category))].map(c=><button className="la-button" key={c} aria-pressed={bookmarkType===c} onClick={()=>setBookmarkType(c)}>{c||'全部类型'}</button>)}</div>
        {profile.bookmarks.length ? <ul className="profile-list">{profile.bookmarks.filter(item=>!bookmarkType||item.category===bookmarkType).map(item => <li key={item.path}>
          <BookmarkArtwork item={item}/><Link to={item.path}><small>{item.category}</small><strong>{item.title}</strong></Link>
          <button className="la-button" onClick={() => {
            try {
              setProfile(saveProfile({ bookmarks: readProfile().bookmarks.filter(entry => entry.path !== item.path) }))
              setMessage(null)
            } catch { setMessage({ error: true, text: '存储不可用，请稍后再试。' }) }
          }}>取消收藏</button>
        </li>)}</ul> : <p>暂无收藏。可从演唱会档案或影视详情收藏内容。</p>}
      </>}
      {local && tab === 'activity' && <>
        <h2>互动记录</h2>
        {liked.length || comments.length ? <ul className="profile-list">
          {liked.map(post => <li key={post.id}><strong>点赞 · {post.topic}</strong><p>{post.body || '图片动态'}</p></li>)}
          {comments.map(comment => <li key={comment.id}><strong>评论 · {comment.post.topic}</strong><p>{comment.text}</p></li>)}
        </ul> : <p>你还没有点赞或评论。</p>}
      </>}
      {local && tab === 'settings' && <form className="profile-settings" onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = data.get('name').trim()
        if (!name) { setMessage({ error: true, text: '请输入昵称。' }); return }
        try {
          setProfile(saveProfile({ name, bio: data.get('bio').trim() }))
          setMessage({ text: '资料已保存在此浏览器。' })
        } catch { setMessage({ error: true, text: '存储不可用，请稍后再试。' }) }
      }}>
        <h2>资料设置</h2><p>旧访客数据仍保留，不会自动绑定。仅在确认属于自己后一次性认领。</p><button type="button" className="la-button" onClick={()=>{try{claimLegacy();setMessage({text:'旧数据已认领，原始备份保留。'})}catch(e){setMessage({error:true,text:e.message})}}}>认领旧访客收藏与记录</button><button type="button" className="la-button" onClick={logout}>退出登录</button><label>头像<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const file=e.target.files[0];if(!file)return;try{const image=await prepareImage(file);setProfile(saveProfile({avatar:image.src}));setMessage({text:'头像已保存。'})}catch{setMessage({error:true,text:'头像读取或保存失败，请减少图片大小。'})}}}/></label>
        <label>昵称<input name="name" defaultValue={profile.name} required maxLength={24} /></label>
        <label>简介<textarea name="bio" defaultValue={profile.bio} maxLength={120} rows={3} /></label>
        <button type="submit" className="la-button">保存资料</button>
      </form>}
      {message && <p role={message.error ? 'alert' : 'status'}>{message.text}</p>}
    </section>
  </ArchivePage>
}
