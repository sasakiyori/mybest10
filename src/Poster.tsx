import { memo, type Ref } from 'react'
import { fonts, themes, visibleBooks, type Draft } from './studio'

function fit(text: string, width: number, size: number) {
  const units = Array.from(text).reduce(
    (sum, c) => sum + (c.charCodeAt(0) > 127 ? 1 : 0.61),
    0,
  )
  return Math.min(size, width / Math.max(units, 1))
}

function Landscape({ height, colors }: { height: number; colors: string[] }) {
  const [, paper, ink, leaf, sun] = colors
  return (
    <>
      <circle cx="824" cy="93" r="47" fill={sun} />
      <path
        d="M700 80q14 -6 25 7q6 -16 23 -17M753 46q10 -3 17 5q6 -11 16 -11M160 108q14 -6 25 7q6 -16 23 -17"
        fill="none"
        stroke={ink}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g transform={'translate(0 ' + (height - 116) + ')'}>
        <path
          d="M0 0Q175 96 290 66T580 75Q760 93 960 2V116H0"
          fill={leaf}
          opacity=".55"
        />
        <path d="M0 62Q160 16 386 91T960 45V116H0" fill={leaf} />
        <path
          d="M0 86Q210 46 430 106Q690 120 960 61V116H0"
          fill={ink}
          opacity=".38"
        />
        {[48, 85, 108, 780, 897, 924].map((x, i) => (
          <g
            key={x}
            transform={'translate(' + x + ' ' + (54 + (i % 3) * 8) + ')'}
          >
            <ellipse
              cy="-22"
              rx={i % 2 ? 11 : 15}
              ry={i % 2 ? 24 : 33}
              fill={ink}
            />
            <path d="M0 10v-38m0 16l-7 -9" stroke={paper} strokeWidth="2" />
          </g>
        ))}
        <path d="M814 68v-38l23 -16 23 16v38" fill={paper} />
        <path d="M805 34l32 -28 32 28h-12l-20 -15 -20 15" fill={ink} />
        <rect x="832" y="43" width="11" height="18" fill={sun} />
        {Array.from({ length: 43 }, (_, i) => (
          <circle
            key={i}
            cx={i * 23}
            cy={85 + 19 * Math.sin(i * 3.8)}
            r={i % 3 ? 2 : 4}
            fill={i % 2 ? paper : sun}
          />
        ))}
      </g>
    </>
  )
}

const Cover = memo(function Cover({
  src,
  w,
  h,
  contain,
}: {
  src: string
  w: number
  h: number
  contain: boolean
}) {
  return (
    <image
      href={src}
      width={w}
      height={h}
      preserveAspectRatio={contain ? 'xMidYMid meet' : 'xMidYMid slice'}
    />
  )
})

export function Poster({
  draft: d,
  active,
  select,
  svgRef,
}: {
  draft: Draft
  active: number
  select: (i: number) => void
  svgRef: Ref<SVGSVGElement>
}) {
  const table = d.mode === 2,
    list = d.mode === 1
  const books = visibleBooks(d)
  const height = table ? 1100 : list
    ? 795 + (books.length - 3) * 105
    : 274 + (books.length / 5) * 323
  const colors = themes[d.bg ? 4 : d.theme]
  const [, paper, ink, leaf] = colors
  const title = d.titles[d.mode]
  return (
    <svg
      ref={svgRef}
      className="poster"
      viewBox={'0 0 960 ' + height}
      fontFamily={fonts[d.bodyFont]}
      textAnchor="middle"
      fill={ink}
    >
      <rect width="960" height={height} fill={paper} />
      {d.bg ? (
        <>
          <image
            href={d.bg}
            width="960"
            height={height}
            preserveAspectRatio="xMidYMid slice"
          />
          <rect width="960" height={height} fill="white" opacity=".26" />
        </>
      ) : (
        d.theme !== 4 && <Landscape height={height} colors={colors} />
      )}
      {d.bg && (
        <rect
          x="150"
          y="18"
          width="660"
          height={table ? 78 : 131}
          rx="22"
          fill="white"
          opacity=".9"
        />
      )}
      {!table && (
        <g transform="translate(480 61)">
          <path d="M-146 -7h65M81 -7h65" stroke={ink} strokeWidth="2" />
          <text
            fontSize="23"
            fontFamily="Georgia,serif"
            fontWeight="bold"
            letterSpacing="5"
          >
            BEST {d.size}
          </text>
        </g>
      )}
      <text
        x="480"
        y={table ? 75 : 128}
        fontSize={fit(title, 585, 54)}
        fontFamily={fonts[d.titleFont]}
        fontWeight="bold"
      >
        {title}
      </text>
      {books.map(({ src, title, author }, i) => {
        const raw = title.trim()
        const name = !table && d.brackets && raw && !/^《.*》$/.test(raw)
          ? '《' + raw + '》'
          : raw
        const row = list && i >= 3
        const w = table ? 174 : row ? 60 : list ? (i ? 208 : 240) : 156
        const h = w * 1.44
        const x = table
          ? 45 + (i % 5) * w
          : row
            ? 104
            : list
              ? [360, 92, 660][i]
              : 54 + (i % 5) * 174
        const y = table
          ? 115 + Math.floor(i / 5) * 293
          : row
            ? 663 + (i - 3) * 105
            : list
              ? i
                ? 259
                : 213
              : 179 + Math.floor(i / 5) * 323
        const label = table ? d.labels[i] : name
        const rank = String(i + 1).padStart(2, '0')
        return (
          <g
            key={i}
            transform={'translate(' + x + ' ' + y + ')'}
            role="button"
            tabIndex={0}
            aria-label={(table ? label : '第' + (i + 1) + '名') + ' ' + name}
            onClick={() => select(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                select(i)
              }
            }}
          >
            {row && (
              <rect
                x="-38"
                y="-10"
                width="828"
                height="103"
                rx="9"
                fill="white"
                opacity=".87"
              />
            )}
            {list && !row && (
              <text
                x={w / 2}
                y="-12"
                fontFamily="Georgia"
                fontWeight="bold"
                fontSize="34"
              >
                TOP {i + 1}
              </text>
            )}
            <rect
              width={w}
              height={h}
              fill="white"
              opacity={src ? 1 : 0.75}
              rx={table ? 0 : 6}
            />
            {src ? (
              <Cover src={src} w={w} h={h} contain={d.contain} />
            ) : (
              <g data-ui="">
                {!table && (
                  <rect
                    width={w}
                    height={h}
                    rx="6"
                    fill="none"
                    stroke={leaf}
                    strokeWidth="3"
                    strokeDasharray="8 6"
                  />
                )}
                <path
                  d="M-13 0h26M0 -13v26"
                  transform={'translate(' + w / 2 + ' ' + h / 2 + ')'}
                  stroke={ink}
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity=".55"
                />
              </g>
            )}
            {table ? (
              <>
                <rect y={h} width={w} height={293 - h} fill="white" />
                <path
                  d={'M0 0H174V293H0ZM0 ' + h + 'h174'}
                  stroke={ink}
                  strokeWidth="2.5"
                  fill="none"
                />
                <text
                  x="87"
                  y={h + 29}
                  fontSize={fit(label, 166, 23)}
                  fontWeight="bold"
                >
                  {label}
                </text>
              </>
            ) : row ? (
              <g textAnchor="start">
                <text x="86" y="51" fontSize="28" fontWeight="bold">
                  TOP {i + 1}
                </text>
                <text
                  x="213"
                  y="36"
                  fontSize={fit(name, 528, 31)}
                  fontWeight="bold"
                >
                  {name}
                </text>
                <text x="213" y="72" fontSize={fit(author, 528, 24)}>
                  {author}
                </text>
              </g>
            ) : (
              <>
                {!list && (
                  <>
                    <path d="M10 -3h41v54L30 40 10 51Z" fill={ink} />
                    <text
                      x="30"
                      y="26"
                      fill="white"
                      fontFamily="Georgia"
                      fontSize="21"
                      fontWeight="bold"
                    >
                      {rank}
                    </text>
                  </>
                )}
                {d.bg && name && (
                  <rect
                    y={h}
                    width={w}
                    height={list ? 68 : 42}
                    fill="white"
                    opacity=".92"
                  />
                )}
                <text
                  x={w / 2}
                  y={h + 31}
                  fontSize={fit(name, w, 22)}
                  fontWeight="bold"
                >
                  {name}
                </text>
                {list && (
                  <text x={w / 2} y={h + 59} fontSize={fit(author, w, 20)}>
                    {author}
                  </text>
                )}
              </>
            )}
            <rect
              data-ui=""
              className="target"
              x={row ? -38 : 0}
              y={row ? -10 : 0}
              width={row ? 828 : w}
              height={row ? 103 : table ? 293 : h}
              fill="transparent"
              stroke={active === i ? '#149575' : 'transparent'}
              strokeWidth="5"
              rx={table ? 0 : 6}
            />
          </g>
        )
      })}
    </svg>
  )
}
