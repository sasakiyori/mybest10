import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Download,
  Grid3X3,
  ImagePlus,
  LayoutGrid,
  ListOrdered,
  Palette,
  Trash2,
  Upload,
  ArrowLeftRight,
  HardDrive,
  MousePointer2,
} from 'lucide-react'
import { Poster } from './Poster'
import { BookSearch } from './Search'
import {
  download,
  empty,
  fonts,
  fresh,
  layouts,
  normalize,
  readCover,
  restore,
  save,
  sizes,
  themes,
  visibleBooks,
  type Book,
  type Draft,
} from './studio'
import './App.css'

const initial = restore()
const icons = [LayoutGrid, ListOrdered, Grid3X3]
function UploadButton({
  background = false,
  upload,
}: {
  background?: boolean
  upload: (f: File) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        hidden
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) upload(f)
          e.target.value = ''
        }}
      />
      <button className="outline" onClick={() => ref.current?.click()}>
        {background ? <ImagePlus size={16} /> : <Upload size={16} />}
        {background ? '更换底图' : '上传封面'}
      </button>
    </>
  )
}

export default function App() {
  const [draft, setDraft] = useState<Draft>()
  const [status, setStatus] = useState('正在读取')
  const [active, setActive] = useState(0)
  const [swap, setSwap] = useState(false)
  const [format, setFormat] = useState('png')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const svg = useRef<SVGSVGElement>(null)
  const editor = useRef<HTMLElement>(null)
  useEffect(() => {
    initial.then((value) => {
      setDraft(value)
      setStatus('本机草稿')
    }).catch(() => {
      setDraft(fresh())
      setStatus('未保存')
    })
  }, [])
  useEffect(() => {
    if (!draft || status !== '保存中…') return
    let live = true
    const persist = () =>
      save(draft)
        .then(() => {
          if (live) setStatus('已保存到本机')
        })
        .catch(() => {
          if (live) setStatus('未保存')
        })
    const timer = setTimeout(persist, 450)
    const flush = () => {
      clearTimeout(timer)
      void persist()
    }
    window.addEventListener('pagehide', flush)
    return () => {
      live = false
      clearTimeout(timer)
      window.removeEventListener('pagehide', flush)
    }
  }, [draft, status])
  if (!draft) return <main>正在打开书单…</main>
  const d = draft
  const table = d.mode === 2
  const key = table ? 'favorites' : 'rank'
  const books = visibleBooks(d),
    book = books[active]
  const title = d.titles[d.mode]
  const count = books.filter((b) => b.src || (!table && b.title)).length
  function update(patch: Partial<Draft>) {
    setDraft((prev) => ({ ...prev!, ...patch }))
    setStatus('保存中…')
  }
  function edit(patch: Partial<Book>) {
    update({
      [key]: d[key].map((b, i) => (i === active ? { ...b, ...patch } : b)),
    })
  }
  function select(i: number) {
    if (busy) return
    if (swap) {
      const next = d[key].slice()
      next[active] = books[i]
      next[i] = book
      update({ [key]: next })
      setSwap(false)
    }
    setActive(i)
    setError('')
    if (window.innerWidth < 800)
      editor.current?.scrollIntoView({ block: 'center' })
  }
  async function processImage(source: File | Book, background = false) {
    setSwap(false)
    setBusy('正在处理图片…')
    setError('')
    try {
      const src =
        source instanceof File
          ? await normalize(source, background)
          : await readCover(source.src)
      if (background) update({ bg: src })
      else {
        edit(
          source instanceof File
            ? { src }
            : { title: source.title, author: source.author, src },
        )
        const next = books.findIndex((b, i) => i > active && !b.src && !b.title)
        if (next >= 0 && !book.src && !(source instanceof File)) setActive(next)
      }
    } catch {
      setError(
        source instanceof File
          ? '图片读取失败，请上传 JPG、PNG、WebP 图片。'
          : '封面大图和缩略图都未能加载，请重试、换一个版本或上传本地封面。',
      )
    } finally {
      setBusy('')
    }
  }
  async function exportImage() {
    setBusy('正在导出…')
    setError('')
    try {
      await download(svg.current!, title, format)
    } catch {
      setError('导出失败，请检查图片后重试。')
    } finally {
      setBusy('')
    }
  }
  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">
            <BookOpen size={28} />
            MyBest10
          </div>
          <span className="saved">
            {status === '未保存' ? (
              <CloudOff size={15} />
            ) : (
              <HardDrive size={15} />
            )}
            {status}
          </span>
          <div className="export">
            <select
              aria-label="图片格式"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
            >
              <option value="png">PNG</option>
              <option value="jpeg">JPG</option>
            </select>
            <button disabled={!!busy} onClick={exportImage}>
              <Download size={17} />
              导出图片
            </button>
          </div>
        </div>
      </header>
      {(busy || error) && (
        <div role="status" className="toast">
          {busy || error}
          {error && <button onClick={() => setError('')}>关闭</button>}
        </div>
      )}
      <main>
        <fieldset disabled={!!busy}>
          <section>
            <h2>
              <LayoutGrid />
              海报版式
            </h2>
            <div className="tabs">
              {layouts.map((l, i) => {
                const Icon = icons[i]
                return (
                  <button
                    key={l}
                    aria-pressed={d.mode === i}
                    onClick={() => {
                      update({ mode: i })
                      setActive(0)
                      setSwap(false)
                    }}
                  >
                    <Icon size={19} />
                    {l}
                  </button>
                )
              })}
            </div>
            {!table && (
              <div className="tabs sizes" role="group" aria-label="榜单数量">
                {sizes.map((size) => (
                  <button
                    key={size}
                    aria-pressed={d.size === size}
                    onClick={() => {
                      update({ size })
                      setActive(Math.min(active, size - 1))
                      setSwap(false)
                    }}
                  >
                    Top {size}
                  </button>
                ))}
              </div>
            )}
            <label>
              海报标题
              <input
                maxLength={32}
                value={title}
                onChange={(e) =>
                  update({
                    titles: d.titles.map((t, i) =>
                      i === d.mode ? e.target.value : t,
                    ),
                  })
                }
              />
            </label>
          </section>
          <section ref={editor}>
            <h2>
              <BookOpen />
              {table ? '填写喜好' : '编辑书目'}
              <span className="step">
                <button
                  aria-label="上一格"
                  disabled={!active}
                  onClick={() => select(active - 1)}
                >
                  <ChevronLeft />
                </button>
                第 {active + 1} {table ? '格' : '名'}
                <button
                  aria-label="下一格"
                  disabled={active === books.length - 1}
                  onClick={() => select(active + 1)}
                >
                  <ChevronRight />
                </button>
              </span>
            </h2>
            {table && (
              <label className="prompt">
                格子标签
                <input
                  maxLength={16}
                  value={d.labels[active]}
                  onChange={(e) =>
                    update({
                      labels: d.labels.map((l, i) =>
                        i === active ? e.target.value : l,
                      ),
                    })
                  }
                />
              </label>
            )}
            <BookSearch key={key + active} choose={processImage} />
            <div className="actions">
              <UploadButton upload={processImage} />
              <button className="outline" onClick={() => setSwap(!swap)}>
                <ArrowLeftRight size={16} />
                {swap ? '取消互换' : '互换位置'}
              </button>
              <button
                title="清空此格"
                className="outline"
                onClick={() => {
                  setSwap(false)
                  edit(empty)
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="metadata">
              {book.src && <img src={book.src} alt="当前封面" />}
              <div>
                <input
                  aria-label="书名"
                  placeholder="书名"
                  value={book.title}
                  maxLength={60}
                  onChange={(e) => edit({ title: e.target.value })}
                />
                <input
                  aria-label="作者"
                  placeholder="作者"
                  maxLength={60}
                  value={book.author}
                  onChange={(e) => edit({ author: e.target.value })}
                />
              </div>
            </div>
          </section>
          <section>
            <h2>
              <Palette />
              画面风格
            </h2>
            <div className="themes">
              {themes.map(([name, , ink, leaf], i) => (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
                  aria-pressed={!d.bg && d.theme === i}
                  style={{ background: leaf, color: ink }}
                  onClick={() => update({ theme: i, bg: '' })}
                >
                  {!d.bg && d.theme === i && <Check size={16} />}
                </button>
              ))}
              <UploadButton background upload={(f) => processImage(f, true)} />
            </div>
            <div className="fit">
              封面适配
              <select
                aria-label="封面适配"
                value={d.contain ? 'contain' : 'cover'}
                onChange={(e) =>
                  update({ contain: e.target.value === 'contain' })
                }
              >
                <option value="cover">居中裁切</option>
                <option value="contain">完整显示</option>
              </select>
            </div>
            <div className="fonts">
              {(['titleFont', 'bodyFont'] as const).map((field) => (
                <label key={field}>
                  {field === 'titleFont' ? '标题字体' : table ? '标签字体' : '正文字体'}
                  <select
                    value={d[field]}
                    style={{ fontFamily: fonts[d[field]] }}
                    onChange={(e) => update({ [field]: e.target.value })}
                  >
                    {Object.entries(fonts).map(([name, family]) => (
                      <option key={name} style={{ fontFamily: family }}>{name}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {!table && (
              <label className="brackets">
                <input
                  type="checkbox"
                  checked={d.brackets}
                  onChange={(e) => update({ brackets: e.target.checked })}
                />
                作品名加书名号《 》
              </label>
            )}
          </section>
        </fieldset>
        <article>
          <div className="preview">
            <strong>海报预览</strong>
            <span>
              已填 {count} / {books.length}
            </span>
            <button
              className="reset"
              disabled={
                !!busy || !books.some((b) => b.title || b.src || b.author)
              }
              onClick={() => {
                if (
                  confirm(
                    table
                      ? '清空喜好表的全部书目？标签会保留。'
                      : `清空宫格和长榜单共用的前 ${d.size} 名？其余名次会保留。`,
                  )
                ) {
                  update({ [key]: d[key].map((b, i) => i < books.length ? empty : b) })
                  setActive(0)
                  setSwap(false)
                }
              }}
            >
              清空书目
            </button>
            <small>
              <MousePointer2 size={14} />
              {swap ? '点击目标格子互换位置' : '点击格子编辑'}
            </small>
          </div>
          <div className="stage">
            <Poster draft={d} active={active} select={select} svgRef={svg} />
          </div>
        </article>
      </main>
    </>
  )
}
