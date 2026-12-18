import { describe, expect, it, vi, afterEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { Poster } from './Poster'
import { BookSearch } from './Search'
import { coverURL, fonts, fresh, readCover, sizes, upgradeDraft } from './studio'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('在线封面', () => {
  const url = coverURL('img1.doubanio.com/s123.jpg')
  it.each([
    [url, url + '&thumb=1'],
    ['https://covers.openlibrary.org/b/id/2911491-L.jpg',
      'https://covers.openlibrary.org/b/id/2911491-M.jpg'],
  ])('大图请求失败时读取搜索结果中的缩略图 %s', async (full, thumb) => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 502 }))
      .mockResolvedValueOnce(new Response('image'))
    vi.stubGlobal('fetch', fetcher)
    const convert = vi.fn().mockResolvedValue('data:image/jpeg;base64,AA==')
    await expect(readCover(full, convert)).resolves.toContain('data:image')
    expect(fetcher.mock.calls.map(([src]) => src)).toEqual([full, thumb])
    expect(convert).toHaveBeenCalledTimes(1)
  })
  it('大图和缩略图都超时后停止请求', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('timeout'))
    vi.stubGlobal('fetch', fetcher)
    await expect(readCover(url)).rejects.toThrow('timeout')
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
})

describe('海报编辑', () => {
  it('旧草稿默认展示前十名并保留原书目', () => {
    const rank = fresh().rank.slice(0, 10)
    rank[9] = { title: '方舟', author: '', src: '' }
    const d = upgradeDraft({ rank })
    expect(d.size).toBe(10)
    expect(d.rank).toHaveLength(20)
    expect(d.rank.slice(0, 10)).toEqual(rank)
    expect(d.brackets).toBe(false)
  })
  it.each(sizes)('两种榜单只展示前 %i 名，书名号不重复', (size) => {
    const draft = { ...fresh(), size, brackets: true }
    draft.rank[0] = { title: '《方舟》', author: '', src: '' }
    draft.rank[size - 1] = { title: '夜行', author: '', src: '' }
    for (const mode of [0, 1]) {
      const view = render(
        <Poster draft={{ ...draft, mode }} active={0} select={vi.fn()} svgRef={createRef()} />,
      )
      expect(screen.getAllByRole('button')).toHaveLength(size)
      expect(screen.getByText('BEST ' + size)).toBeInTheDocument()
      expect(screen.getByText('《方舟》')).toBeInTheDocument()
      expect(screen.getByText('《夜行》')).toBeInTheDocument()
      expect(draft.rank[size - 1].title).toBe('夜行')
      view.unmount()
    }
  })
  it('喜好表独立设置标题与标签字体，标签不加书名号', () => {
    const d = fresh()
    d.mode = 2
    d.titleFont = '楷体'
    d.bodyFont = '宋体'
    d.brackets = true
    render(<Poster draft={d} active={0} select={vi.fn()} svgRef={createRef()} />)
    expect(screen.getByText(d.titles[2])).toHaveAttribute('font-family', fonts.楷体)
    expect(screen.getByText(d.labels[0]).closest('svg')).toHaveAttribute('font-family', fonts.宋体)
  })
  it.each([
    [0, 10],
    [1, 10],
    [2, 15],
  ])('版式 %i 的格子数量和选择', (mode, n) => {
    const select = vi.fn()
    const draft = fresh()
    draft.mode = mode
    render(
      <Poster draft={draft} active={0} select={select} svgRef={createRef()} />,
    )
    const slots = screen.getAllByRole('button')
    expect(slots).toHaveLength(n)
    fireEvent.click(slots[n - 1])
    expect(select).toHaveBeenCalledWith(n - 1)
  })
  it('切换完整显示时保持封面尺寸和标签', () => {
    const d = fresh()
    d.mode = 2
    d.labels = [...d.labels]
    d.labels[0] = '最喜欢的对白'
    d.favorites[0] = {
      title: '方舟',
      author: '',
      src: 'data:image/png;base64,AA==',
    }
    const props = {
      active: 0,
      select: vi.fn(),
      svgRef: createRef<SVGSVGElement>(),
    }
    const { container, rerender } = render(<Poster {...props} draft={d} />)
    expect(screen.getByText('最喜欢的对白')).toBeInTheDocument()
    const image = container.querySelector('image')!
    expect(image.getAttribute('preserveAspectRatio')).toContain('slice')
    rerender(<Poster {...props} draft={{ ...d, contain: true }} />)
    expect(image.getAttribute('preserveAspectRatio')).toContain('meet')
    expect(image.getAttribute('width')).toBe('174')
  })
  it('快速连续输入只检索最后的书名，清空后取消请求', async () => {
    vi.useFakeTimers()
    const fetcher = vi.fn(() => new Promise(() => {}))
    vi.stubGlobal('fetch', fetcher)
    render(<BookSearch choose={vi.fn()} />)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '嫌疑' } })
    fireEvent.change(input, { target: { value: '嫌疑人X' } })
    await vi.advanceTimersByTimeAsync(351)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher).toHaveBeenCalledWith(
      '/api/books?q=' + encodeURIComponent('嫌疑人X'),
      expect.anything(),
    )
    fireEvent.change(input, { target: { value: '' } })
    expect(vi.mocked(fetch).mock.calls[0][1]?.signal?.aborted).toBe(true)
  })
})
