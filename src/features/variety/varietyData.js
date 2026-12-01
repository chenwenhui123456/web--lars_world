import { themeForWork } from './varietyTheme'
import catalog from '../../../assets-reference/variety_catalog.json'
import officialSubset from '../../../assets-reference/official_links_verified_subset.json'
import verifiedPatch from '../../../assets-reference/variety_verified_patch.json'
import consolidated from '../../../assets-reference/LARS_WORLD_综艺一键导入包_资料整合版/variety_catalog_merged.json'

import imageSources from './varietyImageSources.json'

const localPosters = import.meta.glob('../../assets/variety/posters/*.webp', {
  eager: true, query: '?url', import: 'default',
})
const localStills = import.meta.glob('../../assets/variety/stills/*.webp', {
  eager: true, query: '?url', import: 'default',
})
const posterFiles = import.meta.glob(
  '../../../assets-reference/posters/*.{webp,jpg,jpeg,png,avif}',
  { eager: true, query: '?url', import: 'default' },
)
const posterExtensions = ['webp', 'jpg', 'jpeg', 'png', 'avif']

// Only fields supported by the recorded official sources go to the public detail view.
const reviewed = {
  'variety-001': {
    title: '声入人心',
    season: '第一季',
    officialPage: 'https://www.mgtv.com/h/326363.html',
    participationEvidence: 'https://www.mgtv.com/b/326363/4712788.html',
    participationVerified: true,
  },
  'variety-026': {
    title: '南波万的聚会',
    season: '第二季',
    officialPage: 'https://www.mgtv.com/h/593193.html',
    participationEvidence: 'https://w.mgtv.com/b/593193/19895591.html?lang=zh-cn',
    participationVerified: true,
  },
  'variety-036': {
    title: '全员加速中·对战季',
    officialPage: 'https://www.mgtv.com/h/622044.html',
    participationEvidence: 'https://www.mgtv.com/b/622044/20778168.html',
    participationVerified: true,
  },
  'variety-075': {
    title: '全员加速中2025',
    officialPage: 'https://www.mgtv.com/h/755800.html',
    participationEvidence: 'https://www.mgtv.com/h/755800.html',
    participationVerified: true,
  },
  'variety-039': {
    title: '魔方新世界',
    officialPage: 'https://www.mgtv.com/h/648886.html',
    participationEvidence: 'https://www.mgtv.com/b/648886/21014976.html',
    participationVerified: true,
  },
  'variety-074': {
    title: '我们的宿舍',
    officialPage: 'https://www.mgtv.com/h/766901',
    participationEvidence: 'https://www.youtube.com/watch?v=lHd5bHndw8M',
    participationVerified: true,
  },
  'variety-010': {
    officialPage: 'https://www.mgtv.com/h/458567?cpid=&fpa=38729&fpos=13&lastp=ch_-1',
    participationEvidence: 'https://w.mgtv.com/b/458567/17392994.html?lang=zh-tc&lastp=v_progdtl',
  },
  'variety-020': {
    title: '跳进地理书的旅行',
    season: '第一季',
    year: '2023',
    role: '节目嘉宾',
    description: '嘉宾实地走访地理课本中的景观，在旅行中分享与当地有关的知识。',
    officialPage: 'https://www.mgtv.com/h/556098.html',
    participationEvidence: 'https://www.youtube.com/watch?v=1Jj2N_ugmTE',
    participationVerified: true,
    accent: '#bd4b2c',
  },
  'variety-032': {
    title: '跳进地理书的旅行',
    season: '第二季',
    year: '2023–2024',
    role: '节目嘉宾',
    description: '嘉宾结合实地旅行、答题与游学报告，从不同角度认识沿途的地理知识。',
    officialPage: 'https://www.mgtv.com/h/607549.html',
    broadcastEvidence: 'https://www.mgtv.com/b/607549/20459139.html',
    participationEvidence: 'https://w.mgtv.com/b/607549/20541697.html?lang=zh-cn',
    participationVerified: true,
    accent: '#3b4e9f',
  },
  'variety-045': {
    title: '密室大逃脱 大神版',
    season: '第六季',
    participationEvidence: 'https://w.mgtv.com/b/666692/21488585.html?lang=en',
    participationVerified: true,
    officialPage: 'https://www.mgtv.com/h/666692/21600223.html',
  },
  'variety-049': {
    title: '跳进地理书的旅行',
    season: '第三季',
    year: '2024',
    description: '这一季走进川西，嘉宾在旅行中探索当地自然风貌与地理知识。',
    officialPage: 'https://www.mgtv.com/h/675255.html',
    participationEvidence: 'https://www.mgtv.com/b/675255/21528698.html',
    participationVerified: true,
    accent: '#256969',
  },
}

const subsetById = {
  'variety-032': '跳进地理书的旅行 第二季',
  'variety-045': '密室大逃脱6 大神版',
  'variety-049': '跳进地理书的旅行 第三季',
}

const patchById = new Map(verifiedPatch.items.map(item => [item.id, item]))
const consolidatedById = new Map(consolidated.items.map(item => [item.id, item]))
const patchPresentation = {
  'variety-010': { title: '密室大逃脱 大神版', season: '第四季', accent: '#746640' },
  'variety-012': { title: '名侦探学院', season: '第六季', accent: '#813d68' },
  'variety-031': { title: '名侦探学院', season: '第七季', accent: '#486398' },
  'variety-018': { title: '密室大逃脱 大神版', season: '第五季', accent: '#704792' },
  'variety-021': { title: '森林进化论', season: '第一季', accent: '#4b724c' },
}

export const varietyCatalog = catalog.items.map(candidate => {
  const patch = patchById.get(candidate.id)
  const incoming = consolidatedById.get(candidate.id)
  const existing = reviewed[candidate.id]
  const participationEvidence = existing?.participationEvidence
    ?? patch?.appearanceEvidenceUrl ?? incoming?.appearanceEvidenceUrl
  const officialPage = existing?.officialPage ?? patch?.officialWatchUrl ?? incoming?.officialWatchUrl
  const confirmed = Boolean(existing?.participationVerified || (participationEvidence && (
    patch?.verification === 'official_appearance_confirmed'
    || incoming?.verification === 'official_appearance_confirmed'
  )))
  const review = confirmed ? {
    title: patch?.title ?? incoming?.title ?? candidate.title,
    year: patch?.year ?? incoming?.year ?? candidate.year,
    ...patchPresentation[candidate.id],
    ...existing,
    officialPage,
    participationEvidence,
    participationVerified: true,
  } : existing
  const importedEvidence = officialSubset.find(item => item.title === subsetById[candidate.id])
  const verification = confirmed ? 'participation_verified'
    : officialPage ? 'official_page_verified' : candidate.verification
  return {
    ...candidate,
    verification,
    review,
    importedEvidence,
    verifiedPatch: patch,
    officialWatchUrl: officialPage ?? candidate.officialWatchUrl,
    appearanceEvidenceUrl: participationEvidence,
    evidenceNote: patch?.evidenceNote ?? incoming?.evidenceNote,
    sourceQuality: confirmed ? 'official_episode' : officialPage ? 'official_page' : incoming?.sourceQuality,
    posterFileName: incoming?.posterFileName,
    posterStatus: localPosters[`../../assets/variety/posters/${candidate.id}.webp`]
      ? 'local_verified' : patch?.posterStatus ?? incoming?.posterStatus,
  }
})

export const posters = varietyCatalog.filter(item => item.verification === 'participation_verified')
  .map(({ id, review }) => {
    const images = imageSources[id]
    const posterSource = images?.poster
    const src = localPosters[`../../assets/variety/posters/${id}.webp`]
      ?? posterExtensions.map(ext => posterFiles[`../../../assets-reference/posters/${id}.${ext}`]).find(Boolean)
    const stills = (images?.stills ?? []).flatMap(still => {
      const src = localStills[`../../assets/variety/stills/${still.file}`]
      return src ? [{ ...still, src }] : []
    })
    return {
      id,
      title: review.title,
      season: review.season,
      year: review.year,
      role: review.role,
      episodes: review.episodes,
      description: review.description,
      officialUrl: review.officialPage,
      accent: review.accent ?? '#3b4e9f',
      src,
      posterSource,
      theme: themeForWork(id),
      stills,
      verification: 'participation_verified',
    }
  })
