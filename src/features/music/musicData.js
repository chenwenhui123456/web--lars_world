import firstLight from '../../assets/music/first-light.mp3'
import afterRain from '../../assets/music/after-rain.mp3'
import tide from '../../assets/music/tide.mp3'
import exceptHappinessCover from '../../assets/covers/except-happiness.jpg'
import happiness1 from '../../assets/music/except-happiness/01.m4a'
import happiness2 from '../../assets/music/except-happiness/02.m4a'
import happiness3 from '../../assets/music/except-happiness/03.m4a'
import happiness4 from '../../assets/music/except-happiness/04.m4a'
import happiness5 from '../../assets/music/except-happiness/05.m4a'
import happiness6 from '../../assets/music/except-happiness/06.m4a'
import happiness7 from '../../assets/music/except-happiness/07.m4a'
import happiness8 from '../../assets/music/except-happiness/08.m4a'
import happiness9 from '../../assets/music/except-happiness/09.m4a'
import happiness10 from '../../assets/music/except-happiness/10.m4a'
import happinessLyrics1 from '../../assets/lyrics/except-happiness/01.lrc?raw'
import happinessLyrics2 from '../../assets/lyrics/except-happiness/02.lrc?raw'
import happinessLyrics3 from '../../assets/lyrics/except-happiness/03.lrc?raw'
import happinessLyrics4 from '../../assets/lyrics/except-happiness/04.lrc?raw'
import happinessLyrics5 from '../../assets/lyrics/except-happiness/05.lrc?raw'
import happinessLyrics6 from '../../assets/lyrics/except-happiness/06.lrc?raw'
import happinessLyrics7 from '../../assets/lyrics/except-happiness/07.lrc?raw'
import happinessLyrics8 from '../../assets/lyrics/except-happiness/08.lrc?raw'
import happinessLyrics9 from '../../assets/lyrics/except-happiness/09.lrc?raw'
import happinessLyrics10 from '../../assets/lyrics/except-happiness/10.lrc?raw'

import seizeCover from '../../assets/covers/seize-the-day.webp'
import landingCover from '../../assets/covers/landing.webp'
import holdCover from '../../assets/covers/hold-this-moment.webp'
import transparentArtwork from '../../assets/covers/if-i-werent-transparent.webp'

const fullAlbum = {
  id: 'except-happiness',
  title: '除了快乐禁止入内',
  type: '专辑',
  artist: '黄子弘凡',
  releasedOn: '2024-10-22',
  source: 'https://open.spotify.com/album/16B52wjoh7CgF6UGXKgR03',
  cover: exceptHappinessCover,
  tracks: [
    { id: 'except-happiness-01', title: '除了快乐禁止入内', duration: 206.192971, audio: happiness1, lrc: happinessLyrics1, lyricsNeedCalibration: true },
    { id: 'except-happiness-02', title: '要去有你在的地方', duration: 279.150385, audio: happiness2, lrc: happinessLyrics2 },
    { id: 'except-happiness-03', title: '奇观', duration: 218.917710, audio: happiness3, lrc: happinessLyrics3 },
    { id: 'except-happiness-04', title: '红移', duration: 244.250726, audio: happiness4, lrc: happinessLyrics4 },
    { id: 'except-happiness-05', title: '到不了的季节', duration: 291.758844, audio: happiness5, lrc: happinessLyrics5 },
    { id: 'except-happiness-06', title: '与夜为敌', duration: 203.522834, audio: happiness6, lrc: happinessLyrics6 },
    { id: 'except-happiness-07', title: 'Miracle（奇迹）', duration: 192.981179, audio: happiness7, lrc: happinessLyrics7 },
    { id: 'except-happiness-08', title: '好的，没关系，都可以', duration: 262.548299, audio: happiness8, lrc: happinessLyrics8 },
    { id: 'except-happiness-09', title: '平流层', duration: 273.624014, audio: happiness9, lrc: happinessLyrics9 },
    { id: 'except-happiness-10', title: '礼物', duration: 294.243152, audio: happiness10, lrc: happinessLyrics10, lyricsNeedCalibration: true },
  ],
}

const creditLine = /^(?:词|曲|制作人|编曲|人声录音室|人声录音师|人声配唱|吉他|和声|贝斯|弦乐|鼓手|小号|长号|Tenor Sax|Tin Whistle|Flugel Horn|乐器录音师|打击乐录音室|打击乐录音师|音频编辑|混音|母带|企划|文案|封面设计)\s*[:：]/

export function parseLyrics(lrc) {
  return lrc.split(/\r?\n/).flatMap(line => {
    const markers = [...line.matchAll(/\[(\d+):(\d{2}(?:\.\d+)?)\]/g)]
    const text = line.replace(/\[[^\]]*\]/g, '').trim()
    if (creditLine.test(text) || /^.+\s+-\s+黄子弘凡$/.test(text)) return []
    return text ? markers.map(([, minutes, seconds]) => ({ time: Number(minutes) * 60 + Number(seconds), text })) : []
  }).sort((a, b) => a.time - b.time)
}

const catalog = [
  { id: 'if-i-werent-transparent', title: '如果我不是透明的', releasedOn: '2022-04-21', cover: transparentArtwork, artwork: '发行海报', source: 'https://i.ifeng.com/c/8FOGX6piPle' },
  { id: 'hold-this-moment', title: '晚一点绿灯', releasedOn: '2025-12-19', cover: holdCover, source: 'https://music.apple.com/tw/album/hold-this-moment-ep/1858772621' },
  { id: 'landing', title: '可是我最懂降落', releasedOn: '2024-07-17', cover: landingCover, source: 'https://music.apple.com/tw/album/id1756223618' },
  { id: 'seize-the-day', title: '大世界的奇妙玩家', releasedOn: '2023-11-29', cover: seizeCover, source: 'https://music.apple.com/tw/album/seize-the-day-ep/1717559856' },
]

const [transparent, hold, landing, seize] = catalog.map(release => ({ artist: '黄子弘凡', type: 'EP', tracks: [], ...release }))
export const releases = [transparent, seize, fullAlbum, landing, hold]

export function musicPath(release, track) {
  const params = new URLSearchParams({ release: release.id })
  if (track) params.set('track', track.id)
  return '/works/music?' + params
}

const first = {
  id: 'first-light', title: '第一束光', duration: 24, audio: firstLight,
  lrc: '[00:00.00]窗边落下第一束光\n[00:04.00]把影子折成一只纸船\n[00:08.00]沿着安静的屋檐漂过去\n[00:12.00]昨夜的风还藏在衣袖\n[00:16.00]等晨色把路一寸寸照亮\n[00:20.00]就把今天交给远方',
}
const rain = {
  id: 'after-rain', title: '雨后', duration: 24, audio: afterRain,
  lrc: '[00:00.00]雨停在巷口\n[00:04.00]水洼留住一角天空\n[00:08.00]脚步惊醒了倒影\n[00:12.00]树叶把微光交还街道\n[00:16.00]我从渐亮的路口经过\n[00:20.00]带走一点清凉',
}
const wave = {
  id: 'tide', title: '潮汐', duration: 24, audio: tide,
  lrc: '[00:00.00]潮水翻过白色的岸\n[00:04.00]留下细碎的光\n[00:08.00]海风穿过掌心\n[00:12.00]远船慢慢隐入雾里\n[00:16.00]我沿着浪线往回走\n[00:20.00]把名字留给海',
}

export const demoReleases = [
  { id: 'dawn', title: '晨光', type: '专辑', tracks: [first, rain], color: '#f57548', ink: '#702439' },
  { id: 'orbit', title: '轨道', type: 'EP', tracks: [rain, first], color: '#6554b3', ink: '#ffb8d2' },
  { id: 'tide', title: '潮汐', type: '单曲', tracks: [wave], color: '#208c9c', ink: '#ffe786' },
  { id: 'signal', title: '讯号', type: 'EP', tracks: [first, wave], color: '#f2be3e', ink: '#325089' },
  { id: 'afterglow', title: '余晖', type: '单曲', tracks: [{ ...rain, title: '余晖', lrc: '' }], color: '#df6395', ink: '#402965' },
].map(release => ({ artist: 'LARS WORLD 原创演示', releasedOn: '2026-11-14', cover: null, demo: true, ...release }))
