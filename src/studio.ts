import type { BookEntry } from './types/models'

export const prompts =
  '开年首篇 最喜欢 看最多次 最想安利 最佳剧情 最喜欢的角色 最爱诡计 最意外 最惊人的死法 最喜欢的结局 最爱作者 最被低估 最过誉 最离谱 最讨厌'.split(
    ' ',
  )
export const layouts = ['封面宫格', '长榜单', '喜好表']
export const sizes = [5, 10, 15, 20] as const
export const fonts = {
  黑体: 'Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif',
  宋体: 'SimSun, Songti SC, Noto Serif CJK SC, serif',
  楷体: 'KaiTi, Kaiti SC, STKaiti, cursive',
  仿宋: 'FangSong, STFangsong, SimSun, serif',
}
export const themes = [
  ['春野', '#f6f8ec', '#35765d', '#b7d7b0', '#f8ca70'],
  ['海盐', '#edf7fc', '#3c6e95', '#abd6e9', '#ffc576'],
  ['樱花', '#fff2ef', '#a54d60', '#efb6be', '#ffbd85'],
  ['麦田', '#fffae9', '#905733', '#edcb8f', '#ffac54'],
  ['素白', '#ffffff', '#242424', '#eeeeee', '#cccccc'],
]
export type Book = { title: string; author: string; src: string }
export type Draft = {
  size: (typeof sizes)[number]
  titleFont: keyof typeof fonts
  bodyFont: keyof typeof fonts
  brackets: boolean
  mode: number
  titles: string[]
  labels: string[]
  rank: Book[]
  favorites: Book[]
  theme: number
  bg: string
  contain: boolean
}
export const empty = { title: '', author: '', src: '' }
export const endpoint = import.meta.env.VITE_BOOK_API || '/api/books'
export const coverURL = (key: string) =>
  endpoint + '?cover=' + encodeURIComponent(key)

export function thumbnail(src: string) {
  return src.startsWith(endpoint + '?cover=')
    ? src + '&thumb=1'
    : src.replace(/-L\.jpg$/, '-M.jpg')
}

export async function readCover(src: string, convert = normalize) {
  async function load(url: string, timeout: number) {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) })
    if (!response.ok) throw Error('HTTP ' + response.status)
    return convert(await response.blob())
  }
  try {
    return await load(src, 12000)
  } catch {
    return load(thumbnail(src), 10000)
  }
}

export function fresh(): Draft {
  return {
    size: 10,
    titleFont: '黑体',
    bodyFont: '黑体',
    brackets: false,
    mode: 0,
    titles: ['我的年度书单', '我的年度书单', '推理小说生涯喜好表'],
    labels: prompts,
    rank: Array(Math.max(...sizes)).fill(empty),
    favorites: Array(15).fill(empty),
    theme: 0,
    bg: '',
    contain: false,
  }
}

export function visibleBooks(d: Draft) {
  return d.mode === 2 ? d.favorites : d.rank.slice(0, d.size)
}

export function upgradeDraft(saved: Partial<Draft>): Draft {
  const defaults = fresh()
  return {
    ...defaults,
    ...saved,
    rank: defaults.rank.map((book, i) => saved.rank?.[i] ?? book),
  }
}

function legacy() {
  const d = fresh()
  try {
    const old = JSON.parse(localStorage.getItem('best10_list') || 'null')
    if (old?.books?.length === 10)
      d.rank = old.books.map((b: BookEntry) => ({
        title: b.bookName || b.selectedBook?.title || '',
        author: b.selectedBook?.author?.join(' ') || '',
        src: b.customCover?.startsWith('data:image/') ? b.customCover : '',
      }))
    const config = JSON.parse(
      localStorage.getItem('generator_config') || 'null',
    )
    if (config?.title) d.titles[0] = config.title
  } catch {
    /* Old drafts are optional. */
  }
  return d
}

let db: IDBDatabase
export async function restore(): Promise<Draft> {
  db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('mybest10-studio', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('draft')
    request.onsuccess = () => resolve(request.result)
    request.onerror = reject
  })
  return new Promise((resolve, reject) => {
    const get = db.transaction('draft').objectStore('draft').get(1)
    get.onsuccess = () => resolve(upgradeDraft(get.result || legacy()))
    get.onerror = reject
  })
}
export function save(d: Draft) {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('draft', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = reject
    tx.objectStore('draft').put(d, 1)
  })
}

export async function normalize(file: Blob, background = false) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(
    1,
    (background ? 2400 : 820) / Math.max(bitmap.width, bitmap.height),
  )
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), 'image/jpeg', 0.9),
  )
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export async function download(
  svg: SVGSVGElement,
  title: string,
  format: string,
) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.querySelectorAll('[data-ui]').forEach((el) => el.remove())
  const { width, height } = svg.viewBox.baseVal
  copy.setAttribute('width', String(width * 2))
  copy.setAttribute('height', String(height * 2))
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: 'image/svg+xml',
    }),
  )
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = width * 2
    canvas.height = height * 2
    canvas.getContext('2d')!.drawImage(image, 0, 0)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject()),
        'image/' + format,
        0.95,
      ),
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = (title || 'MyBest10') + '.' + format
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  } finally {
    URL.revokeObjectURL(url)
  }
}
