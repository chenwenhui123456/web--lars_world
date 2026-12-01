// Course demo only. Browser-controlled records are not server authentication.
const usersKey='lars-world:accounts:v1',sessionKey='lars-world:session:v1'
export function accounts(){try{const value=JSON.parse(localStorage.getItem(usersKey)??'[]');if(!Array.isArray(value))throw Error();return value}catch{throw Error('本地账号数据无法读取，请保留数据并检查浏览器存储。')}}
export function session(){try{const id=JSON.parse(localStorage.getItem(sessionKey)??'null');return accounts().find(u=>u.id===id)??null}catch{return null}}
export function authEvent(){window.dispatchEvent(new Event('lars-auth-change'));window.dispatchEvent(new Event('lars-profile-change'))}
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
async function derive(password,salt){const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:120000,hash:'SHA-256'},material,256))}
const loginKey = value => value.trim().normalize('NFKC').toLowerCase()

export async function register({email,name,password,confirm}){
 name=name.trim();email=email.trim().toLowerCase()
 const username=loginKey(name)
 if(!name||name.length>24||username.includes('@'))throw Error('请输入 1–24 个字符的昵称，昵称不能包含 @。')
 if(!/^\S+@\S+\.\S+$/.test(email))throw Error('请填写有效邮箱（仅作本地标识，不发送邮件）。')
 if(password.length<8||password!==confirm)throw Error('密码至少8位，且两次输入必须一致。')
 const list=accounts();if(list.some(u=>u.username===username||u.email===email))throw Error('昵称或邮箱已存在。')
 const salt=hex(crypto.getRandomValues(new Uint8Array(16)))
 const user={id:crypto.randomUUID(),username,email,name,createdAt:new Date().toISOString(),salt,hash:await derive(password,salt),demo:true}
 // Recheck after asynchronous hashing to avoid concurrent duplicate registration.
 const latest=accounts();if(latest.some(u=>u.username===username||u.email===email))throw Error('昵称或邮箱已存在。')
 localStorage.setItem(usersKey,JSON.stringify([...latest,user]));localStorage.setItem(sessionKey,JSON.stringify(user.id));authEvent();return user
}
export async function login(identity,password){const value=identity.trim().toLowerCase();const user=accounts().find(u=>u.username===loginKey(value)||u.email===value);if(!user||await derive(password,user.salt)!==user.hash)throw Error('账号或密码不正确。');localStorage.setItem(sessionKey,JSON.stringify(user.id));authEvent();return user}
export function logout(){localStorage.removeItem(sessionKey);authEvent()}
export function requireLogin(){if(session())return true;window.dispatchEvent(new CustomEvent('lars-login-required',{detail:location.pathname+location.search}));return false}
export function profileKey(){return session()?'lars-world:profile:'+session().id:'lars-world:local-profile:v1'}

export function claimLegacy(){
 const user=session();if(!user)throw Error('请先登录。')
 if(localStorage.getItem('lars-world:legacy-claim:v1'))throw Error('旧访客数据已经认领。')
 const source='lars-world:local-profile:v1',target=profileKey(),postsKey='lars-world:community:v1'
 const raw=localStorage.getItem(source),prior=localStorage.getItem(target),rawPosts=localStorage.getItem(postsKey)
 const old=JSON.parse(raw??'{}'),current=JSON.parse(prior??'{}'),posts=JSON.parse(rawPosts??'[]')
 if(!Array.isArray(posts))throw Error('旧动态格式异常，未迁移。')
 if(!(old.bookmarks?.length||old.journal?.length||posts.some(p=>p.user==='visitor')))throw Error('没有可认领的旧访客收藏、记录或动态。')
 const merge=(a,b,key)=>[...new Map([...(a??[]),...(b??[])].map(x=>[x[key],x])).values()]
 localStorage.setItem('lars-world:legacy-backup:v1',JSON.stringify({profile:raw,posts:rawPosts,target:prior}))
 try{localStorage.setItem(target,JSON.stringify({...current,name:current.name??user.name,bio:current.bio??old.bio,bookmarks:merge(old.bookmarks,current.bookmarks,'path'),journal:merge(old.journal,current.journal,'id')}));localStorage.setItem(postsKey,JSON.stringify(posts.map(p=>({...p,user:p.user==='visitor'?user.id:p.user,comments:(p.comments??[]).map(c=>({...c,user:c.user==='visitor'?user.id:c.user})),likeUsers:(p.likeUsers??(p.liked?['visitor']:[])).map(id=>id==='visitor'?user.id:id)}))));localStorage.setItem('lars-world:legacy-claim:v1',user.id)}catch(e){if(prior===null)localStorage.removeItem(target);else localStorage.setItem(target,prior);if(rawPosts!==null)localStorage.setItem(postsKey,rawPosts);throw e}authEvent()
}
