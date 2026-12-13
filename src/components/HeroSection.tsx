import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Crosshair,
  SlidersHorizontal,
  Sparkle,
} from '@phosphor-icons/react';
import { PRODUCT_META, ProductName, PRODUCTS, ScenarioItem } from '../types';

interface SwotItem {
  product: ProductName;
  tagline: string;
  S: string;
  W: string;
  O: string;
  T: string;
  refs: string[];
}

interface PositioningPoint {
  product: ProductName;
  x: number;
  y: number;
  archetype: string;
}

interface HeroProps {
  metrics: {
    products_count: number;
    indicators_count: number;
    matrix_cells_scored_after_consolidation: number;
    unique_sources_total: number;
    feedback_records_total: number;
    hands_on_audio_duration: string;
  };
  points: PositioningPoint[];
  swot: SwotItem[];
  scenarios: ScenarioItem[];
  onOpenSource: (id: string) => void;
  onJumpScenario: (scenarioName: string) => void;
}

function ProductMarker({
  shape,
  color,
  size = 12,
}: {
  shape: 'circle' | 'square' | 'diamond' | 'triangle' | 'hex';
  color: string;
  size?: number;
}) {
  const half = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="shrink-0">
      {shape === 'circle' && <circle cx={half} cy={half} r={half - 1} fill={color} />}
      {shape === 'square' && <rect x={1.5} y={1.5} width={size - 3} height={size - 3} rx={2} fill={color} />}
      {shape === 'diamond' && (
        <polygon points={`${half},1 ${size - 1},${half} ${half},${size - 1} 1,${half}`} fill={color} />
      )}
      {shape === 'triangle' && (
        <polygon points={`${half},1 ${size - 1},${size - 1.5} 1,${size - 1.5}`} fill={color} />
      )}
      {shape === 'hex' && (
        <polygon
          points={`${half},1 ${size - 1},${size * 0.3} ${size - 1},${size * 0.7} ${half},${size - 1} 1,${size * 0.7} 1,${size * 0.3}`}
          fill={color}
        />
      )}
    </svg>
  );
}

export function HeroSection({
  metrics,
  points,
  swot,
  scenarios,
  onOpenSource,
  onJumpScenario,
}: HeroProps) {
  const [selectedProduct, setSelectedProduct] = useState<ProductName>('飞书妙记');
  const [activeScenario, setActiveScenario] = useState<string | null>(null);

  const currentSwot = swot.find((s) => s.product === selectedProduct) ?? swot[0];
  const currentPoint = points.find((p) => p.product === selectedProduct) ?? points[0];
  const currentScenarioObj = scenarios.find((s) => s.name === activeScenario) ?? null;

  // Tight X axis [0.5 .. 3.5] and Y axis [0.5 .. 4.4] so 5 products fill the plot evenly
  const svgW = 560;
  const svgH = 268;
  const padL = 50;
  const padR = 28;
  const padT = 22;
  const padB = 40;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const xMin = 0.5;
  const xMax = 3.5;
  const yMin = 0.5;
  const yMax = 4.4;
  const toX = (v: number) => padL + ((v - xMin) / (xMax - xMin)) * plotW;
  const toY = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * plotH;

  return (
    <section id="overview" className="border-b border-[#E5E0D5] bg-[#FAF9F5]">
      <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        {/* Top Row: Balanced 5:7 Split */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Narrative Column */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#E5E0D5] bg-white px-3 py-1 text-[12px] font-medium text-[#57534E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C96442]" />
                独立产品竞品研究 · 公开资料核验 + 同源音频一手实测
              </div>

              <h1 className="text-[28px] leading-[1.22] font-bold tracking-[-0.02em] text-[#191817] sm:text-[34px]">
                五款国产 AI 会议纪要工具横评与决策实验室
              </h1>

              <p className="mt-3.5 text-[14.5px] leading-[1.7] text-[#57534E]">
                围绕中文项目周会、访谈复盘与个人高频记录场景，对比
                <strong className="font-semibold text-[#191817]">
                  腾讯会议、飞书妙记、钉钉 AI 听记、讯飞听见、通义听悟
                </strong>
                。五款产品均已跨过「自动转写与待办提取」门槛；本次实测揭示的核心断点在于
                <strong className="font-semibold text-[#191817]">
                  改派、延期、暂停、撤销与缺执行人
                </strong>
                等决策变更未能与可执行待办池一致同步。
              </p>

              {/* 4 Key Metrics */}
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2.5">
                  <div className="font-mono-num text-[20px] font-semibold text-[#191817]">
                    5 款 · {metrics.hands_on_audio_duration}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#78716C]">同源模拟周会一手实测</div>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2.5">
                  <div className="font-mono-num text-[20px] font-semibold text-[#191817]">
                    32 项
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#78716C]">
                    能力指标（{metrics.matrix_cells_scored_after_consolidation}/160 格已计分）
                  </div>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2.5">
                  <div className="font-mono-num text-[20px] font-semibold text-[#C96442]">
                    {metrics.unique_sources_total} 条
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#78716C]">全局去重 A–D 分级证据</div>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2.5">
                  <div className="font-mono-num text-[20px] font-semibold text-[#191817]">
                    {metrics.feedback_records_total} 条
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#78716C]">公开用户反馈与工单台账</div>
                </div>
              </div>

              {/* Primary Actions */}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href="#hands-on"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#191817] px-4 py-2.5 text-[13.5px] font-medium text-[#FAF9F5] transition-colors hover:bg-[#33312F]"
                >
                  查看五款实测对比
                  <ArrowDown size={15} weight="bold" aria-hidden="true" />
                </a>
                <a
                  href="#lab"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#D1C9BA] bg-white px-4 py-2.5 text-[13.5px] font-medium text-[#191817] transition-colors hover:bg-[#F2EFE9]"
                >
                  <SlidersHorizontal size={15} weight="bold" aria-hidden="true" />
                  自定义权重与月费测算
                </a>
              </div>
            </div>
          </div>

          {/* Right Interactive Scatter Plot + Scenario Strip */}
          <div className="flex flex-col lg:col-span-7">
            <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-[0_1px_3px_rgba(25,24,23,0.04)] sm:p-5">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EFECE4] pb-3">
                  <div>
                    <div className="flex items-center gap-2 text-[14.5px] font-semibold text-[#191817]">
                      <Crosshair size={16} className="text-[#C96442]" aria-hidden="true" />
                      产品能力定位图：原文复核 × 任务跟进
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#78716C]">
                      坐标按公开材料可确认的「直接操作路径」项数定位（各 4 项），点击节点切换下方 SWOT。
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-md bg-[#F2EFE9] px-2 py-0.5 font-mono-num text-[11px] text-[#57534E]">
                    已同步 R6 补证
                  </span>
                </div>

                {/* SVG Scatter Plot */}
                <div className="mt-2 w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="h-auto w-full min-w-[360px]"
                    role="img"
                    aria-label="五款国产 AI 会议纪要产品在原文复核与任务跟进两个维度的定位散点图"
                  >
                    {/* Subtle Quadrant Highlight */}
                    <rect
                      x={toX(2)}
                      y={toY(4.4)}
                      width={toX(3.5) - toX(2)}
                      height={toY(2) - toY(4.4)}
                      fill="#FDF2EE"
                      fillOpacity={0.6}
                    />
                    <text
                      x={toX(3.44)}
                      y={toY(4.15)}
                      textAnchor="end"
                      fontSize="10.5"
                      fill="#B25232"
                      fontWeight="600"
                    >
                      强复核 + 强任务跟进象限
                    </text>

                    {/* Gridlines X: 1, 2, 3 */}
                    {[1, 2, 3].map((v) => (
                      <g key={`x-${v}`}>
                        <line
                          x1={toX(v)}
                          y1={padT}
                          x2={toX(v)}
                          y2={svgH - padB}
                          stroke="#EFECE4"
                          strokeWidth={1}
                          strokeDasharray="3 3"
                        />
                        <text
                          x={toX(v)}
                          y={svgH - padB + 16}
                          textAnchor="middle"
                          fontSize="11"
                          fill="#78716C"
                          className="font-mono-num"
                        >
                          {v} 项
                        </text>
                      </g>
                    ))}

                    {/* Gridlines Y: 1, 2, 3, 4 */}
                    {[1, 2, 3, 4].map((v) => (
                      <g key={`y-${v}`}>
                        <line
                          x1={padL}
                          y1={toY(v)}
                          x2={svgW - padR}
                          y2={toY(v)}
                          stroke="#EFECE4"
                          strokeWidth={1}
                          strokeDasharray="3 3"
                        />
                        <text
                          x={padL - 10}
                          y={toY(v) + 4}
                          textAnchor="end"
                          fontSize="11"
                          fill="#78716C"
                          className="font-mono-num"
                        >
                          {v}
                        </text>
                      </g>
                    ))}

                    {/* Outer Axes Frame */}
                    <line x1={padL} y1={padT} x2={padL} y2={svgH - padB} stroke="#CFC7B8" strokeWidth={1.2} />
                    <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="#CFC7B8" strokeWidth={1.2} />

                    {/* Axis Labels */}
                    <text
                      x={padL + plotW / 2}
                      y={svgH - 6}
                      textAnchor="middle"
                      fontSize="11.5"
                      fill="#57534E"
                      fontWeight="500"
                    >
                      原文复核直接路径（术语纠错 / 修正说话人 / 回听溯源 / 修改复核，满分 4 项）→
                    </text>
                    <text
                      x={16}
                      y={padT + plotH / 2}
                      textAnchor="middle"
                      fontSize="11.5"
                      fill="#57534E"
                      fontWeight="500"
                      transform={`rotate(-90 16 ${padT + plotH / 2})`}
                    >
                      ↑ 任务跟进（满分 4 项）
                    </text>

                    {/* Product Points */}
                    {points.map((pt) => {
                      const meta = PRODUCT_META[pt.product];
                      const cx = toX(pt.x);
                      const cy = toY(pt.y);
                      const isSelected = selectedProduct === pt.product;
                      const isPrimaryPick = currentScenarioObj?.primary_pick === pt.product;
                      const isAltPick = currentScenarioObj?.alternative_pick === pt.product;
                      const dimmed =
                        currentScenarioObj !== null && !isPrimaryPick && !isAltPick;

                      const placeLeft = pt.x >= 2;
                      const labelDx = placeLeft ? -14 : 14;
                      const labelAnchor = placeLeft ? 'end' : 'start';
                      const labelDy = pt.y === 4 ? 4 : -8;

                      return (
                        <g
                          key={pt.product}
                          className="cursor-pointer transition-opacity"
                          opacity={dimmed ? 0.35 : 1}
                          onClick={() => setSelectedProduct(pt.product)}
                          role="button"
                          tabIndex={0}
                          aria-label={`选择 ${pt.product}：原文复核 ${pt.x} 项，任务跟进 ${pt.y} 项`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedProduct(pt.product);
                            }
                          }}
                        >
                          {(isSelected || isPrimaryPick) && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isPrimaryPick ? 17 : 14}
                              fill={meta.color}
                              fillOpacity={0.14}
                              stroke={meta.color}
                              strokeWidth={isPrimaryPick ? 1.5 : 1}
                              strokeDasharray={isPrimaryPick ? undefined : '3 2'}
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isSelected ? 7.5 : 6}
                            fill={meta.color}
                            stroke="#FFFFFF"
                            strokeWidth={2}
                          />
                          <text
                            x={cx + labelDx}
                            y={cy + labelDy}
                            textAnchor={labelAnchor}
                            fontSize="12"
                            fontWeight={isSelected || isPrimaryPick ? '700' : '600'}
                            fill="#191817"
                          >
                            {meta.short}
                            {isPrimaryPick ? ' ★首选' : isAltPick ? ' · 备选' : ''}
                          </text>
                          <text
                            x={cx + labelDx}
                            y={cy + labelDy + 13}
                            textAnchor={labelAnchor}
                            fontSize="10"
                            fill="#78716C"
                            className="font-mono-num"
                          >
                            ({pt.x}, {pt.y})
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* 6-Scenario Quick Highlight Strip */}
              <div className="mt-2 rounded-xl border border-[#EFECE4] bg-[#FAF9F5] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#57534E]">
                    按使用场景高亮首选与备选：
                  </span>
                  {activeScenario && (
                    <button
                      type="button"
                      onClick={() => setActiveScenario(null)}
                      className="cursor-pointer text-[11.5px] font-medium text-[#C96442] hover:underline"
                    >
                      清除高亮
                    </button>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {scenarios.map((sc) => {
                    const on = activeScenario === sc.name;
                    return (
                      <button
                        key={sc.name}
                        type="button"
                        onClick={() => {
                          setActiveScenario(on ? null : sc.name);
                          if (!on) setSelectedProduct(sc.primary_pick);
                        }}
                        className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                          on
                            ? 'border-[#C96442] bg-[#C96442] text-white'
                            : 'border-[#E5E0D5] bg-white text-[#57534E] hover:border-[#CFC7B8] hover:text-[#191817]'
                        }`}
                      >
                        {sc.name}
                      </button>
                    );
                  })}
                </div>
                {currentScenarioObj && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D5] pt-2 text-[12.5px] text-[#57534E]">
                    <div>
                      <strong className="text-[#191817]">{currentScenarioObj.name}</strong>：首选{' '}
                      <strong style={{ color: PRODUCT_META[currentScenarioObj.primary_pick].color }}>
                        {currentScenarioObj.primary_pick}
                      </strong>
                      ，备选{' '}
                      <strong className="text-[#191817]">
                        {currentScenarioObj.alternative_pick}
                      </strong>
                      ——{currentScenarioObj.reason}
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpScenario(currentScenarioObj.name)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium text-[#C96442] hover:underline"
                    >
                      查看详细选型与月费
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Full-Width 4-Column SWOT Strip */}
        <div className="mt-6 rounded-2xl border border-[#E5E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(25,24,23,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <ProductMarker
                shape={PRODUCT_META[selectedProduct].shape}
                color={PRODUCT_META[selectedProduct].color}
                size={11}
              />
              <span className="text-[14.5px] font-semibold text-[#191817]">
                {selectedProduct}
              </span>
              <span className="rounded bg-[#F2EFE9] px-2 py-0.5 text-[11.5px] text-[#57534E]">
                {currentPoint.archetype}
              </span>
              <span className="text-[12.5px] font-medium text-[#C96442]">
                · {currentSwot.tagline}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {PRODUCTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedProduct(p)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    selectedProduct === p
                      ? 'bg-[#191817] text-white'
                      : 'bg-[#F2EFE9] text-[#57534E] hover:bg-[#E5E0D5]'
                  }`}
                >
                  {PRODUCT_META[p].short}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-[#FAF9F5] p-3">
              <span className="font-mono-num font-semibold text-[#0F766E]">S 优势</span>
              <p className="mt-1 leading-relaxed text-[#57534E]">{currentSwot.S}</p>
            </div>
            <div className="rounded-lg bg-[#FAF9F5] p-3">
              <span className="font-mono-num font-semibold text-[#B45309]">W 局限</span>
              <p className="mt-1 leading-relaxed text-[#57534E]">{currentSwot.W}</p>
            </div>
            <div className="rounded-lg bg-[#FAF9F5] p-3">
              <span className="font-mono-num font-semibold text-[#2563EB]">O 机会</span>
              <p className="mt-1 leading-relaxed text-[#57534E]">{currentSwot.O}</p>
            </div>
            <div className="rounded-lg bg-[#FAF9F5] p-3">
              <span className="font-mono-num font-semibold text-[#B91C1C]">T 威胁</span>
              <p className="mt-1 leading-relaxed text-[#57534E]">{currentSwot.T}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#78716C]">
            <span className="inline-flex items-center gap-1">
              <Sparkle size={12} className="text-[#C96442]" aria-hidden="true" />
              优势与局限基于公开资料归纳，机会与威胁为产品策略推演
            </span>
            <div className="flex flex-wrap gap-1">
              {currentSwot.refs.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onOpenSource(id)}
                  className="cursor-pointer rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono-num text-[11px] text-[#57534E] hover:bg-[#E5E0D5] hover:text-[#191817]"
                >
                  {id}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
