import { accounts, session, requireLogin } from './localAuth'
import stage from '../../assets/archive/beijing-open-world.webp'
import summer from '../../assets/archive/summer-secret.webp'

const storageKey = 'lars-world:community:v1'
export const topicList = ['现场回忆', '作品交流', '收藏分享', '音乐讨论', '综艺讨论', '日常交流']
export let currentUser = session()?.id ?? 'guest'
export const people = {
  visitor: { name: '本地访客', initials: '我', bio: '这个浏览器中的个人收藏与动态。', color: '#b9366e' },
  archive: { name: '档案编辑部', initials: '档', bio: '用于展示社区信息流的演示账号。', color: '#3852ac' },
  photo: { name: '光影收藏室', initials: '光', bio: '用于展示图片和评论的演示账号。', color: '#87502f' },
}
function refreshPeople(){currentUser=session()?.id??'guest';for(const u of accounts()){let p;try{p=JSON.parse(localStorage.getItem('lars-world:profile:'+u.id))}catch{};people[u.id]={name:p?.name??u.name,initials:(p?.name??u.name).slice(0,1),bio:p?.bio??'本地演示账号',avatar:p?.avatar,color:'#b9366e'}}}
refreshPeople()
window.addEventListener('storage',refreshPeople)
window.addEventListener('lars-auth-change',refreshPeople)
window.addEventListener('lars-profile-change',refreshPeople)
const samples = [
  {
    id: 'example-concert', user: 'archive', body: '现场档案可以按城市和日期翻阅。大家最想补充哪一站的舞台记录？',
    topic: '现场回忆', createdAt: '2026-11-12T11:20:00+08:00', images: [{ src: stage, alt: '用户提供的鸟巢舞台参考，拍摄日未确认' }],
    likes: 0, liked: false, comments: [], demo: true,
  },
  {
    id: 'example-screen', user: 'photo', body: '重看片单里收录了《那年夏天的秘密》。欢迎分享你印象最深的一场戏。',
    topic: '作品交流', createdAt: '2026-11-13T18:00:00+08:00', images: [{ src: summer, alt: '那年夏天的秘密官方海报' }],
    likes: 0, liked: false, comments: [], demo: true,
  },
]

export function readPosts() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(data)) return data.map(post => ({...post, likeUsers:post.likeUsers??(post.liked?['visitor']:[]),liked:(post.likeUsers??(post.liked?['visitor']:[])).includes(currentUser),likes:(post.likeUsers??(post.liked?['visitor']:[])).length}))
  } catch {
    // A blocked or cleared store can still show the demonstration feed.
  }
  return samples
}

export function savePosts(posts) {
  if(!requireLogin())throw Error('请先登录。')
  const prior=readPosts();for(const p of posts){const old=prior.find(x=>x.id===p.id);if(old&&old.user!==currentUser&&(old.body!==p.body||JSON.stringify(old.images)!==JSON.stringify(p.images)))throw Error('只能编辑自己的动态。')}
  for(const p of posts){const old=prior.find(x=>x.id===p.id);if(!old){if(p.user!==currentUser)throw Error('发布者身份不正确。');continue}if(old.user!==p.user)throw Error('不能更改动态作者。');if((old.comments??[]).some(c=>!p.comments.some(n=>n.id===c.id&&n.text===c.text&&n.user===c.user)))throw Error('不能修改其他评论。');if(p.comments.some(c=>!old.comments.some(n=>n.id===c.id)&&c.user!==currentUser))throw Error('评论身份不正确。');const oldOthers=(old.likeUsers??[]).filter(id=>id!==currentUser).sort().join(',');const newOthers=(p.likeUsers??[]).filter(id=>id!==currentUser).sort().join(',');if(oldOthers!==newOthers)throw Error('不能更改其他账号的点赞。')}
  if(prior.some(p=>p.user!==currentUser&&!posts.some(n=>n.id===p.id)))throw Error('只能删除自己的动态。')
  localStorage.setItem(storageKey, JSON.stringify(posts))
}

export function addPost(posts, { body, topic, images, quote }) {
  return [{ id: crypto.randomUUID(), user: currentUser, body, topic, images, quote,
    createdAt: new Date().toISOString(), likeUsers:[], likes: 0, liked: false, comments: [], demo: false }, ...posts]
}

export function updatePost(posts, id, update) {
  return posts.map(post => post.id === id ? update(post) : post)
}

export async function prepareImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('请选择 12 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。')
  }
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 780 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return { src: canvas.toDataURL('image/webp', .72), alt: file.name }
  } finally {
    bitmap.close()
  }
}


for(const [id,name] of [['demo_music','音乐讨论员'],['demo_concert','现场记录员'],['demo_gallery','影像收藏员']])people[id]={name:name+' · 演示账号',initials:name[0],bio:'课程演示资料，不代表真实粉丝。',color:'#3852ac'}
const demoBodies=[['demo_music','音乐讨论','演示讨论：你会按专辑顺序听歌，还是先收藏喜欢的曲目？'],['demo_concert','现场回忆','演示交流：可以从已有场次中手动记录现场回忆。浏览票根不会自动算作到场。'],['demo_gallery','收藏分享','官方写真候选仍待审核，请从光影档案查看来源，不将候选当作已发布作品。'],['demo_music','日常交流','演示讨论：分享今天循环的一首作品。'],['demo_gallery','综艺讨论','演示讨论：欢迎从综艺长廊选择已有节目，留下观看笔记。'],['demo_concert','作品交流','演示提示：可以点击图片查看大图，所有本地演示账号共享公开动态。']]
for(const [i,[user,topic,body]] of demoBodies.entries())samples.push({id:'course-demo-'+i,user,topic,body,createdAt:'2026-11-20T12:00:00+08:00',images:[],likes:0,likeUsers:[],liked:false,comments:[],demo:true})
try{if(!localStorage.getItem('lars-world:community-seed:v2')){const raw=localStorage.getItem(storageKey),old=raw?JSON.parse(raw):[];if(Array.isArray(old)){if(raw&&!localStorage.getItem(storageKey+':before-v2'))localStorage.setItem(storageKey+':before-v2',raw);const ids=new Set(old.map(p=>p.id));localStorage.setItem(storageKey,JSON.stringify([...old,...samples.filter(p=>!ids.has(p.id))]));localStorage.setItem('lars-world:community-seed:v2','done')}}}catch{/* Preserve existing data if storage is blocked or malformed. */}

if(import.meta.hot)import.meta.hot.dispose(()=>{window.removeEventListener('storage',refreshPeople);window.removeEventListener('lars-auth-change',refreshPeople);window.removeEventListener('lars-profile-change',refreshPeople)})
