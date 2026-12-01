import beijing from '../../assets/archive/beijing-open-world.webp'
import summer from '../../assets/archive/summer-secret.webp'
import superVocal from '../../assets/variety/posters/variety-001.webp'
import { beijingSource, macaoSource } from './concertData'

export const milestones = [
  { id: '2018-super-vocal', year: '2018', title: '在《声入人心》登台', text: '作为演唱成员参加湖南卫视的声乐竞演节目。节目官方片段收录了他演唱《送别》的现场。', image: superVocal, source: 'https://www.mgtv.com/b/326363/4712788.html', status: 'verified' },
  { id: '2020-summer', year: '2020', title: '《那年夏天的秘密》播出', text: '在芒果 TV 网络剧《那年夏天的秘密》中出演梅小九，留下青春题材的银幕作品。', image: summer, source: 'https://www.mgtv.com/h/335493.html', route: '/works/screen', status: 'verified' },
  { id: '2024-musical', year: '2024', title: '音乐剧《我要你》', text: '在由同名歌曲改编的点唱机音乐剧中出演路放。北京站于 8 月 30 日在北京展览馆剧场收官。', source: 'https://m.bjnews.com.cn/detail/1725097334168081.html', route: '/works/screen', status: 'credited' },
  { id: '2025-macao', year: '2025', title: '巡演来到澳门', text: '《除了快乐禁止入内》巡演在银河综艺馆举办 2 月 22 日和 23 日两场演出。', source: macaoSource, route: '/concerts/except-happiness', status: 'verified' },
  { id: '2026-open-world', year: '2026', title: 'OPEN WORLD 鸟巢终章', text: '3 月 14 日、15 日，巡演以体育场终章版来到北京国家体育场。配图为用户提供的北京站参考，拍摄日未确认。', image: beijing, source: beijingSource, route: '/concerts/open-world', status: 'verified' },
]
