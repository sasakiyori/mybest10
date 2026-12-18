// Shared by Vite, Express and Vercel. Accept book cover identifiers only.
const covers = /^img\d+\.doubanio\.com\/s\d+\.jpg$/
const cache = new Map()
const headers = { Referer: 'https://book.douban.com/' }

export default async function books(req, res) {
  res.setHeader('Vary', 'Origin')
  if (req.headers.origin === 'https://sasakiyori.github.io') {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin)
  }
  if (req.method !== 'GET') return res.writeHead(405, { Allow: 'GET' }).end()
  const params = new URL(req.url, 'http://localhost').searchParams
  const id = params.get('cover')
  const q = params.get('q')?.trim()
  try {
    if (id) {
      if (!covers.test(id)) return res.writeHead(400).end()
      const [host, filename] = id.split('/')
      const size = params.has('thumb') ? 'm' : 'l'
      const image = await fetch(
        'https://' + host + '/view/subject/' + size + '/public/' + filename,
        { headers, redirect: 'error', signal: AbortSignal.timeout(9000) },
      )
      const type = image.headers.get('content-type')
      if (!image.ok || !/^image\/(jpeg|webp|png)$/.test(type)) throw Error()
      const data = Buffer.from(await image.arrayBuffer())
      return res
        .writeHead(200, {
          'Content-Type': type,
          'Cache-Control': 'public,max-age=86400',
        })
        .end(data)
    }
    if (!q || q.length > 100) return res.writeHead(400).end()
    let hit = cache.get(q)
    if (!hit || hit.until < Date.now()) {
      const response = await fetch(
        'https://book.douban.com/j/subject_suggest?q=' + encodeURIComponent(q),
        { headers, signal: AbortSignal.timeout(5000) },
      )
      if (!response.ok) throw Error()
      const rows = await response.json()
      const results = rows
        .flatMap(({ pic, title, author_name, year, type }) => {
          const cover = pic?.replace(
            /^https:\/\/([^/]+)\/view\/subject\/[sml]\/public\//,
            '$1/',
          )
          return type === 'b' && title && covers.test(cover)
            ? [{ title, author: author_name || '', year, cover }]
            : []
        })
        .slice(0, 10)
      hit = { until: Date.now() + 300000, data: JSON.stringify(results) }
      if (cache.size >= 150) cache.delete(cache.keys().next().value)
      cache.set(q, hit)
    }
    res
      .writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'public,max-age=300',
      })
      .end(hit.data)
  } catch {
    res.writeHead(502).end()
  }
}
