import { useState, useEffect } from 'react'
import { Search, X } from 'lucide-react'
import { endpoint, coverURL, type Book } from './studio'

type Result = Book & { year: string; source: string }
type Suggestion = { title: string; author: string; year: string; cover: string }
type Library = {
  title: string
  author_name?: string[]
  first_publish_year: string
  cover_i: number
}

async function lookup(q: string, signal: AbortSignal): Promise<Result[]> {
  const encoded = encodeURIComponent(q)
  try {
    const res = await fetch(endpoint + '?q=' + encoded, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    })
    if (!res.ok) throw Error()
    const data: Suggestion[] = await res.json()
    if (data.length)
      return data.map((r) => ({
        ...r,
        src: coverURL(r.cover),
        source: '豆瓣读书',
      }))
  } catch {
    signal.throwIfAborted()
  }
  const res = await fetch(
    'https://openlibrary.org/search.json?title=' +
      encoded +
      '&fields=title,cover_i,author_name,first_publish_year&limit=10',
    { signal: AbortSignal.any([signal, AbortSignal.timeout(7000)]) },
  )
  const data: { docs: Library[] } = await res.json()
  return data.docs
    .filter((r) => r.cover_i)
    .map((r) => ({
      title: r.title,
      author: r.author_name?.join(' / ') || '',
      year: r.first_publish_year,
      src: 'https://covers.openlibrary.org/b/id/' + r.cover_i + '-L.jpg',
      source: 'Open Library',
    }))
}

export function BookSearch({ choose }: { choose: (book: Book) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [message, setMessage] = useState('')
  function change(q: string) {
    setQuery(q)
    setResults([])
    setMessage(q.trim() ? '正在查找封面…' : '')
  }
  useEffect(() => {
    if (!query.trim()) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const rows = await lookup(query.trim(), controller.signal)
        if (!controller.signal.aborted) {
          setResults(rows)
          setMessage(
            rows.length
              ? rows[0].source
              : '没有找到封面，试试更短的书名或上传图片',
          )
        }
      } catch {
        if (!controller.signal.aborted)
          setMessage('检索暂时不可用，可手动上传封面')
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])
  return (
    <div className="search">
      <div className="field">
        <Search size={18} />
        <input
          aria-label="搜索书名"
          placeholder="输入书名搜索封面"
          maxLength={100}
          value={query}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') change('')
          }}
        />
        {query && (
          <button aria-label="关闭搜索" onClick={() => change('')}>
            <X size={16} />
          </button>
        )}
      </div>
      {message && (
        <div className="results">
          <small role="status">{message}</small>
          {results.map(({ src, title, author, year, source }, i) => (
            <button
              key={i}
              onClick={() => {
                change('')
                choose({ src, title, author })
              }}
            >
              <img
                src={
                  source === '豆瓣读书'
                    ? src + '&thumb=1'
                    : src.replace('-L.jpg', '-M.jpg')
                }
                alt=""
                loading="lazy"
              />
              <span>
                {title}
                <small>{[author, year].filter(Boolean).join(' · ')}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
