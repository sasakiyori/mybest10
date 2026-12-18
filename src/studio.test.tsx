import { describe, expect, it, vi, afterEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { Poster } from './Poster'
import { BookSearch } from './Search'
import { fresh } from './studio'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('海报编辑', () => {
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
