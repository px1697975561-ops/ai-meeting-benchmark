import { useDeferredValue, useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  CurrencyCny,
  Table,
  ArrowCounterClockwise,
  CheckCircle,
  Buildings,
  MagnifyingGlass,
  Info,
} from '@phosphor-icons/react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  MatrixRow,
  PRODUCT_META,
  ProductName,
  PRODUCTS,
  ScenarioItem,
} from '../types';
import {
  computeScoring,
  estimateMonthlyCost,
  runSensitivity,
} from '../lib/scoring';

interface B2BRow {
  product: ProductName;
  personal_plan: string;
  enterprise_tiers: string;
  enterprise_only_gates: string;
  billing_risk: string;
  sources: string[];
}

interface ScoringAndCostLabProps {
  dimensions: string[];
  matrix: MatrixRow[];
  scenarios: ScenarioItem[];
  b2b: { summary: string; rows: B2BRow[] };
  reconciliationNote: string;
  externalSelectedScenario: string | null;
  onOpenSource: (id: string) => void;
}

export function ScoringAndCostLab({
  dimensions,
  matrix,
  scenarios,
  b2b,
  reconciliationNote,
  externalSelectedScenario,
  onOpenSource,
}: ScoringAndCostLabProps) {
  // Active tab inside Section 02: scenarios+cost | weights | matrix
  const [subTab, setSubTab] = useState<'scenarios' | 'weights' | 'matrix'>('scenarios');

  // Cost calculator state
  const [selectedSceneName, setSelectedSceneName] = useState<string>('项目管理');
  const [meetings, setMeetings] = useState<number>(20);
  const [minutesPerMeeting, setMinutesPerMeeting] = useState<number>(60);
  const [isImport, setIsImport] = useState<boolean>(false);
  const [assumeGift, setAssumeGift] = useState<boolean>(false);
  const [showB2B, setShowB2B] = useState<boolean>(true);

  // Sync when user clicks "查看详细选型与月费" from Hero
  const [lastExternal, setLastExternal] = useState<string | null>(null);
  if (externalSelectedScenario && externalSelectedScenario !== lastExternal) {
    setLastExternal(externalSelectedScenario);
    const match = scenarios.find((s) => s.name === externalSelectedScenario);
    if (match) {
      setSelectedSceneName(match.name);
      setMeetings(match.default_hours);
      setMinutesPerMeeting(60);
      setIsImport(match.default_input === '文件导入');
      setSubTab('scenarios');
    }
  }

  // Weight lab state
  const [rawWeights, setRawWeights] = useState<number[]>([25, 25, 15, 15, 10, 10]);
  const [presetLabel, setPresetLabel] = useState<string>('均衡参考');
  const [anchor, setAnchor] = useState<number>(150);
  const [strictPrimaryOnly, setStrictPrimaryOnly] = useState<boolean>(false);
  const [radarProduct, setRadarProduct] = useState<ProductName>('飞书妙记');

  // Matrix filter state
  const [tierFilter, setTierFilter] = useState<'differentiator' | 'baseline' | 'empirical' | 'all'>('differentiator');
  const [dimFilter, setDimFilter] = useState<string>('全部');
  const [matrixSearch, setMatrixSearch] = useState<string>('');
  const deferredSearch = useDeferredValue(matrixSearch);

  const activeScene = scenarios.find((s) => s.name === selectedSceneName) ?? scenarios[0];

  const applyScene = (sc: ScenarioItem) => {
    setSelectedSceneName(sc.name);
    setMeetings(sc.default_hours);
    setMinutesPerMeeting(60);
    setIsImport(sc.default_input === '文件导入');
    setRawWeights([...sc.weights]);
    setPresetLabel(sc.name);
  };

  const costEstimates = useMemo(
    () => estimateMonthlyCost(meetings, minutesPerMeeting, isImport, assumeGift),
    [meetings, minutesPerMeeting, isImport, assumeGift]
  );

  const scoringParams = useMemo(
    () => ({
      rawWeights,
      meetings,
      minutesPerMeeting,
      isImport,
      anchor,
      strictPrimaryOnly,
      assumeTingwuGift: assumeGift,
    }),
    [rawWeights, meetings, minutesPerMeeting, isImport, anchor, strictPrimaryOnly, assumeGift]
  );

  const scoring = useMemo(
    () => computeScoring(matrix, scoringParams),
    [matrix, scoringParams]
  );

  const sensitivity = useMemo(
    () => runSensitivity(matrix, scoringParams, scoring),
    [matrix, scoringParams, scoring]
  );

  const radarData = useMemo(() => {
    const res =
      scoring.results.find((r) => r.product === radarProduct) ?? scoring.results[0];
    return dimensions.map((dim, idx) => ({
      dim,
      coverage: res.dimCoverage[idx],
    }));
  }, [scoring, radarProduct, dimensions]);

  const filteredMatrix = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return matrix.filter((row) => {
      if (tierFilter !== 'all' && row.tier !== tierFilter) return false;
      if (dimFilter !== '全部' && row.group_name !== dimFilter) return false;
      if (!q) return true;
      const hay = [
        row.name,
        row.category,
        row.group_name,
        row.rubric,
        ...row.cells.map((c) => `${c.product} ${c.detail}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [matrix, tierFilter, dimFilter, deferredSearch]);

  const totalHours = ((meetings * minutesPerMeeting) / 60).toFixed(1);

  return (
    <section id="lab" className="border-b border-[#E5E0D5] bg-[#FAF9F5] py-12 lg:py-16">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        {/* Heading + Mode Switcher */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <div className="font-editorial-num text-[13px] font-semibold tracking-wider text-[#C96442]">
              SECTION 02 · DECISION & SCORING WORKBENCH
            </div>
            <h2 className="mt-1 text-[24px] font-bold tracking-tight text-[#191817] sm:text-[28px]">
              交互式选型、月费测算与 32 项能力矩阵
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-[#57534E]">
              {reconciliationNote}
            </p>
          </div>

          <div
            className="inline-flex rounded-xl border border-[#E5E0D5] bg-[#F2EFE9] p-1"
            role="tablist"
            aria-label="选型实验室视图切换"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'scenarios'}
              onClick={() => setSubTab('scenarios')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                subTab === 'scenarios'
                  ? 'bg-white text-[#191817] shadow-xs'
                  : 'text-[#57534E] hover:text-[#191817]'
              }`}
            >
              <CurrencyCny size={15} aria-hidden="true" />
              场景选型与成本
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'weights'}
              onClick={() => setSubTab('weights')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                subTab === 'weights'
                  ? 'bg-white text-[#191817] shadow-xs'
                  : 'text-[#57534E] hover:text-[#191817]'
              }`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              六维权重评分
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'matrix'}
              onClick={() => setSubTab('matrix')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                subTab === 'matrix'
                  ? 'bg-white text-[#191817] shadow-xs'
                  : 'text-[#57534E] hover:text-[#191817]'
              }`}
            >
              <Table size={15} aria-hidden="true" />
              32 项能力矩阵
            </button>
          </div>
        </div>

        {/* TAB 1: Scenarios + Cost Calculator + B2B Table */}
        {subTab === 'scenarios' && (
          <div className="mt-6 space-y-6">
            {/* 6 Scenario Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {scenarios.map((sc) => {
                const isSelected = selectedSceneName === sc.name;
                const pMeta = PRODUCT_META[sc.primary_pick];
                return (
                  <button
                    key={sc.name}
                    type="button"
                    onClick={() => applyScene(sc)}
                    className={`flex cursor-pointer flex-col rounded-xl border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-[#C96442] bg-white ring-1 ring-[#C96442]/30'
                        : 'border-[#E5E0D5] bg-white hover:border-[#CFC7B8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14.5px] font-semibold text-[#191817]">
                        {sc.name}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#78716C]">
                        {sc.default_hours}h · {sc.default_input}
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] text-[#57534E]">{sc.job}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#EFECE4] pt-2.5 text-[12px]">
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold"
                        style={{ backgroundColor: pMeta.softBg, color: pMeta.color }}
                      >
                        首选：{pMeta.short}
                      </span>
                      <span className="rounded-md bg-[#F2EFE9] px-2 py-0.5 text-[#57534E]">
                        备选：{PRODUCT_META[sc.alternative_pick].short}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Scenario Deep Detail */}
            <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[12px] font-semibold text-[#C96442]">
                    当前选中场景 · 必要条件硬筛选建议
                  </span>
                  <h3 className="mt-0.5 text-[18px] font-bold text-[#191817]">
                    {activeScene.name}：优先考察{' '}
                    <span style={{ color: PRODUCT_META[activeScene.primary_pick].color }}>
                      {activeScene.primary_pick}
                    </span>
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeScene.refs.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onOpenSource(id)}
                      className="cursor-pointer rounded bg-[#F2EFE9] px-2 py-0.5 font-mono-num text-[11.5px] text-[#57534E] hover:bg-[#E5E0D5]"
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 text-[13px] md:grid-cols-3">
                <div className="rounded-xl bg-[#FAF9F5] p-3.5">
                  <div className="font-semibold text-[#191817]">首选理由</div>
                  <p className="mt-1 leading-relaxed text-[#57534E]">{activeScene.reason}</p>
                </div>
                <div className="rounded-xl bg-[#FAF9F5] p-3.5">
                  <div className="font-semibold text-[#191817]">
                    何时切换至 {activeScene.alternative_pick}
                  </div>
                  <p className="mt-1 leading-relaxed text-[#57534E]">{activeScene.switch_if}</p>
                </div>
                <div className="rounded-xl bg-[#FDF2EE] p-3.5">
                  <div className="font-semibold text-[#B25232]">采购/使用前必查清单</div>
                  <p className="mt-1 leading-relaxed text-[#57534E]">
                    {activeScene.verify_checklist}
                  </p>
                </div>
              </div>
            </div>

            {/* Free Personal Cost Calculator */}
            <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE4] pb-4">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#191817]">
                    个人月费动态试算器（自由调节场次、时长与录入方式）
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-[#78716C]">
                    当前测算总量：<strong className="font-mono-num text-[#191817]">{meetings} 场 × {minutesPerMeeting} 分钟 = {meetings * minutesPerMeeting} 分钟（{totalHours} 小时/月）</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                  {[5, 20, 50].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => {
                        setMeetings(h);
                        setMinutesPerMeeting(60);
                      }}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono-num font-medium ${
                        meetings === h && minutesPerMeeting === 60
                          ? 'border-[#191817] bg-[#191817] text-white'
                          : 'border-[#E5E0D5] bg-[#FAF9F5] text-[#57534E] hover:bg-[#F2EFE9]'
                      }`}
                    >
                      {h} 小时/月
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block text-[12.5px]">
                  <span className="flex justify-between font-medium text-[#57534E]">
                    每月场次 <strong className="font-mono-num text-[#191817]">{meetings} 场</strong>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={80}
                    value={meetings}
                    onChange={(e) => setMeetings(Number(e.target.value))}
                    className="warm-slider mt-2 w-full"
                  />
                </label>

                <label className="block text-[12.5px]">
                  <span className="flex justify-between font-medium text-[#57534E]">
                    每场时长{' '}
                    <strong className="font-mono-num text-[#191817]">
                      {minutesPerMeeting} 分钟
                    </strong>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={180}
                    step={15}
                    value={minutesPerMeeting}
                    onChange={(e) => setMinutesPerMeeting(Number(e.target.value))}
                    className="warm-slider mt-2 w-full"
                  />
                </label>

                <div className="text-[12.5px]">
                  <span className="block font-medium text-[#57534E]">处理入口</span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsImport(false)}
                      className={`cursor-pointer rounded-lg border py-1.5 text-[12px] font-medium ${
                        !isImport
                          ? 'border-[#C96442] bg-[#FDF2EE] text-[#B25232]'
                          : 'border-[#E5E0D5] bg-[#FAF9F5] text-[#57534E]'
                      }`}
                    >
                      直接录音
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsImport(true)}
                      className={`cursor-pointer rounded-lg border py-1.5 text-[12px] font-medium ${
                        isImport
                          ? 'border-[#C96442] bg-[#FDF2EE] text-[#B25232]'
                          : 'border-[#E5E0D5] bg-[#FAF9F5] text-[#57534E]'
                      }`}
                    >
                      文件导入
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#EFECE4] bg-[#FAF9F5] px-3 py-2 text-[12px] text-[#57534E]">
                  <input
                    type="checkbox"
                    checked={assumeGift}
                    onChange={(e) => setAssumeGift(e.target.checked)}
                    className="h-4 w-4 accent-[#C96442]"
                  />
                  <span>假设通义听悟每日登录领时长持续有效（按 ¥0 计）</span>
                </label>
              </div>

              {/* 5 Product Cost Cards */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {costEstimates.map((est) => {
                  const meta = PRODUCT_META[est.product];
                  return (
                    <div
                      key={est.product}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-[#FAF9F5] p-3.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#191817]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: meta.color }}
                            />
                            {meta.short}
                          </span>
                          <span className="font-mono-num text-[10.5px] text-[#78716C]">
                            {est.ruleTag}
                          </span>
                        </div>
                        <div className="mt-2 font-mono-num text-[24px] font-bold text-[#191817]">
                          {est.cny !== null
                            ? `¥${est.cny}`
                            : est.conditionalZero
                            ? '¥0*'
                            : '待核'}
                          <span className="ml-1 text-[11.5px] font-normal text-[#78716C]">
                            /月
                          </span>
                        </div>
                        <div className="mt-1 text-[12px] font-medium text-[#C96442]">
                          {est.plan}
                        </div>
                      </div>
                      <p className="mt-2 border-t border-[#E5E0D5] pt-2 text-[11.5px] leading-relaxed text-[#57534E]">
                        {est.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* B2B Enterprise vs Personal Tier Comparison */}
            <div className="overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white">
              <button
                type="button"
                onClick={() => setShowB2B((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left hover:bg-[#FAF9F5]"
              >
                <div className="flex items-center gap-2.5">
                  <Buildings size={18} className="text-[#C96442]" aria-hidden="true" />
                  <div>
                    <div className="text-[15px] font-semibold text-[#191817]">
                      个人版 vs B 端企业采购门槛对照表（补充企业周会真实定价口径）
                    </div>
                    <p className="text-[12px] text-[#78716C]">{b2b.summary}</p>
                  </div>
                </div>
                <span className="rounded-md bg-[#F2EFE9] px-2.5 py-1 text-[12px] font-medium text-[#57534E]">
                  {showB2B ? '收起' : '展开'}
                </span>
              </button>

              {showB2B && (
                <div className="thin-scroll overflow-x-auto border-t border-[#EFECE4]">
                  <table className="w-full min-w-[920px] border-collapse text-left text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[#E5E0D5] bg-[#FAF9F5] text-[12px] text-[#57534E]">
                        <th className="px-4 py-3 font-semibold">产品</th>
                        <th className="px-4 py-3 font-semibold">个人端常规档位</th>
                        <th className="px-4 py-3 font-semibold">B 端企业版体系</th>
                        <th className="px-4 py-3 font-semibold">仅企业版/租户开放的关键能力</th>
                        <th className="px-4 py-3 font-semibold">计费与权限暗礁</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {b2b.rows.map((row) => (
                        <tr key={row.product} className="align-top hover:bg-[#FAF9F5]/70">
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#191817]">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: PRODUCT_META[row.product].color }}
                              />
                              {PRODUCT_META[row.product].short}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#57534E]">{row.personal_plan}</td>
                          <td className="px-4 py-3 font-medium text-[#191817]">
                            {row.enterprise_tiers}
                          </td>
                          <td className="px-4 py-3 text-[#57534E]">{row.enterprise_only_gates}</td>
                          <td className="px-4 py-3 text-[#57534E]">
                            <div>{row.billing_risk}</div>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {row.sources.map((sid) => (
                                <button
                                  key={sid}
                                  type="button"
                                  onClick={() => onOpenSource(sid)}
                                  className="cursor-pointer rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono-num text-[10.5px] text-[#57534E] hover:bg-[#E5E0D5]"
                                >
                                  {sid}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 6-Dimension Interactive Weighting & Sensitivity Lab */}
        {subTab === 'weights' && (
          <div className="mt-6 space-y-6">
            {/* Preset Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-medium text-[#57534E]">快速载入权重预设：</span>
              <button
                type="button"
                onClick={() => {
                  setRawWeights([25, 25, 15, 15, 10, 10]);
                  setPresetLabel('均衡参考');
                }}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium ${
                  presetLabel === '均衡参考'
                    ? 'border-[#C96442] bg-[#C96442] text-white'
                    : 'border-[#E5E0D5] bg-white text-[#57534E] hover:bg-[#F2EFE9]'
                }`}
              >
                均衡参考
              </button>
              {scenarios.map((sc) => (
                <button
                  key={sc.name}
                  type="button"
                  onClick={() => applyScene(sc)}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium ${
                    presetLabel === sc.name
                      ? 'border-[#C96442] bg-[#C96442] text-white'
                      : 'border-[#E5E0D5] bg-white text-[#57534E] hover:bg-[#F2EFE9]'
                  }`}
                >
                  {sc.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Sliders Control Panel */}
              <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5 lg:col-span-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-[#191817]">六维权重调节</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setRawWeights([25, 25, 15, 15, 10, 10]);
                      setPresetLabel('均衡参考');
                      setStrictPrimaryOnly(false);
                      setAssumeGift(false);
                      setAnchor(150);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E0D5] px-2 py-1 text-[11.5px] text-[#57534E] hover:bg-[#F2EFE9]"
                  >
                    <ArrowCounterClockwise size={12} aria-hidden="true" />
                    还原默认
                  </button>
                </div>
                <p className="mt-1 text-[12px] text-[#78716C]">
                  拖动滑块自动按比例归一至 100%，右侧实时重算全量区间与稳健性。
                </p>

                <div className="mt-4 space-y-3.5">
                  {dimensions.map((dim, idx) => (
                    <div key={dim}>
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-medium text-[#191817]">{dim}</span>
                        <span className="font-mono-num font-semibold text-[#C96442]">
                          {(scoring.normalizedWeights[idx] * 100).toFixed(1)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        value={rawWeights[idx]}
                        onChange={(e) => {
                          const next = [...rawWeights];
                          next[idx] = Number(e.target.value);
                          setRawWeights(next);
                          setPresetLabel('自定义权重');
                        }}
                        className="warm-slider mt-1.5 w-full"
                        aria-label={`${dim} 权重`}
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[#EFECE4] pt-4 text-[12.5px]">
                  <label className="flex items-center justify-between gap-2">
                    <span className="text-[#57534E]">月费零分锚点</span>
                    <select
                      value={anchor}
                      onChange={(e) => setAnchor(Number(e.target.value))}
                      className="rounded-md border border-[#D1C9BA] bg-[#FAF9F5] px-2 py-1 font-mono-num text-[12px] text-[#191817]"
                    >
                      {[75, 100, 150, 200, 300].map((v) => (
                        <option key={v} value={v}>
                          ¥{v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-[#57534E]">
                    <input
                      type="checkbox"
                      checked={strictPrimaryOnly}
                      onChange={(e) => setStrictPrimaryOnly(e.target.checked)}
                      className="h-4 w-4 accent-[#C96442]"
                    />
                    <span>严格模式：仅保留一手规则与操作说明（A 级）</span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-[#57534E]">
                    <input
                      type="checkbox"
                      checked={assumeGift}
                      onChange={(e) => setAssumeGift(e.target.checked)}
                      className="h-4 w-4 accent-[#C96442]"
                    />
                    <span>假设通义听悟登录领时长足够（月费按 ¥0 计入）</span>
                  </label>
                </div>
              </div>

              {/* Interval Score Table + Visual Bars */}
              <div className="flex flex-col gap-5 lg:col-span-8">
                <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#191817]">
                        全量上下界区间（0–10）与共同计分项得分
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[#78716C]">
                        实色段 = 已有公开证据贡献下界；斜纹段 = 未知/待测项可能取值区间。区间高度交叠时，不输出绝对总排名。
                      </p>
                    </div>
                    <span className="rounded-md bg-[#FDF2EE] px-2.5 py-1 font-mono-num text-[11.5px] font-semibold text-[#B25232]">
                      共同项 {scoring.commonIndicators.length} 项 · 覆盖{' '}
                      {scoring.commonCoveragePct.toFixed(2)}% 权重
                    </span>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    {scoring.results.map((r) => {
                      const meta = PRODUCT_META[r.product];
                      const isLeader = scoring.leaders.includes(r.product);
                      return (
                        <div
                          key={r.product}
                          className="grid grid-cols-1 items-center gap-2 rounded-xl border border-[#EFECE4] bg-[#FAF9F5] px-3.5 py-2.5 sm:grid-cols-12"
                        >
                          <div className="flex items-center gap-2 sm:col-span-3">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: meta.color }}
                            />
                            <span className="text-[13.5px] font-semibold text-[#191817]">
                              {meta.short}
                            </span>
                            {isLeader && (
                              <span className="rounded bg-[#ECFAF6] px-1.5 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                                共同项首位
                              </span>
                            )}
                          </div>

                          <div className="sm:col-span-5">
                            <div className="flex justify-between font-mono-num text-[11.5px] text-[#57534E]">
                              <span>
                                区间 {r.low.toFixed(2)} – {r.high.toFixed(2)}
                              </span>
                              <span>覆盖 {r.coveredWeightPct.toFixed(1)}%</span>
                            </div>
                            <div className="relative mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E5E0D5]/70">
                              <div
                                className="absolute top-0 left-0 h-full rounded-l-full transition-all duration-200"
                                style={{
                                  width: `${Math.min(100, r.low * 10)}%`,
                                  backgroundColor: meta.color,
                                }}
                              />
                              <div
                                className="bg-hatched absolute top-0 h-full border-r border-[#78716C]/50 transition-all duration-200"
                                style={{
                                  left: `${Math.min(100, r.low * 10)}%`,
                                  width: `${Math.max(0, (r.high - r.low) * 10)}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-right sm:col-span-4 sm:justify-end sm:gap-5">
                            <div>
                              <div className="text-[10.5px] text-[#78716C]">共同项小计</div>
                              <div className="font-mono-num text-[15px] font-bold text-[#191817]">
                                {r.commonScore !== null ? r.commonScore.toFixed(2) : '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10.5px] text-[#78716C]">估算月费</div>
                              <div className="font-mono-num text-[14px] font-semibold text-[#57534E]">
                                {r.monthlyCost !== null
                                  ? `¥${r.monthlyCost}`
                                  : r.conditionalZero
                                  ? '¥0*'
                                  : '待核'}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Row: Coverage Radar + Sensitivity Test */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[14px] font-semibold text-[#191817]">
                        六维证据覆盖率雷达
                      </h4>
                      <select
                        value={radarProduct}
                        onChange={(e) => setRadarProduct(e.target.value as ProductName)}
                        className="rounded-md border border-[#D1C9BA] bg-[#FAF9F5] px-2 py-1 text-[12px] text-[#191817]"
                        aria-label="选择雷达图查看的产品"
                      >
                        {PRODUCTS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[#78716C]">
                      反映该产品在各维度已有可计分证据的占比，不直接等同产品强弱。
                    </p>
                    <div className="mt-2 h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={radarData} outerRadius="72%">
                          <PolarGrid stroke="#E5E0D5" />
                          <PolarAngleAxis
                            dataKey="dim"
                            tick={{ fill: '#57534E', fontSize: 11.5 }}
                          />
                          <PolarRadiusAxis
                            domain={[0, 100]}
                            tick={{ fill: '#78716C', fontSize: 10 }}
                            tickCount={3}
                          />
                          <Tooltip
                            formatter={(val: number) => [`${val}%`, '已计分权重占比']}
                          />
                          <Radar
                            name={radarProduct}
                            dataKey="coverage"
                            stroke={PRODUCT_META[radarProduct].color}
                            fill={PRODUCT_META[radarProduct].color}
                            fillOpacity={0.24}
                            strokeWidth={2}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
                    <h4 className="text-[14px] font-semibold text-[#191817]">
                      稳健性检验与优先补证缺口
                    </h4>
                    <div className="mt-3 space-y-2 text-[12.5px]">
                      <div className="flex justify-between border-b border-[#EFECE4] pb-2">
                        <span className="text-[#57534E]">单维权重 ±20% 扰动首位不变</span>
                        <strong className="font-mono-num text-[#191817]">
                          {sensitivity.perturbationsUnchanged} / {sensitivity.perturbationsTotal} 次
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-[#EFECE4] pb-2">
                        <span className="text-[#57534E]">仅留一手 A 级规则</span>
                        <strong className="text-[#191817]">
                          {sensitivity.strictCommonCount} 项 ·{' '}
                          {sensitivity.strictLeaders.length > 2
                            ? `${sensitivity.strictLeaders.length} 款并列`
                            : sensitivity.strictLeaders.map((p) => PRODUCT_META[p].short).join('/')}
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-[#EFECE4] pb-2">
                        <span className="text-[#57534E]">受限项改 3 分 / 7 分首位</span>
                        <strong className="text-[#191817]">
                          {sensitivity.partial3Leaders.map((p) => PRODUCT_META[p].short).join('/')}{' '}
                          /{' '}
                          {sensitivity.partial7Leaders.map((p) => PRODUCT_META[p].short).join('/')}
                        </strong>
                      </div>
                      <div className="flex justify-between border-b border-[#EFECE4] pb-2">
                        <span className="text-[#57534E]">逐项删除（LOO）首位变化</span>
                        <strong className="font-mono-num text-[#B45309]">
                          {sensitivity.looChangedCount} / {sensitivity.looTotal} 项
                        </strong>
                      </div>
                    </div>

                    <div className="mt-3 rounded-lg bg-[#FAF9F5] p-3 text-[12px] text-[#57534E]">
                      <div className="font-semibold text-[#191817]">最大未计分权重缺口：</div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono-num">
                        {scoring.topGaps.map((g) => (
                          <span key={g.id}>
                            {g.name} ({g.missingMassPct.toFixed(1)}%)
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Layered 32-Indicator Matrix */}
        {subTab === 'matrix' && (
          <div className="mt-6 rounded-2xl border border-[#E5E0D5] bg-white">
            <div className="flex flex-col gap-3 border-b border-[#EFECE4] p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'differentiator', label: '核心差异项 (22)' },
                  { id: 'baseline', label: '全员标配项 (5)' },
                  { id: 'empirical', label: '实测效果项 (5)' },
                  { id: 'all', label: '全部 32 项' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTierFilter(t.id as typeof tierFilter)}
                    className={`cursor-pointer rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      tierFilter === t.id
                        ? 'border-[#191817] bg-[#191817] text-white'
                        : 'border-[#E5E0D5] bg-[#FAF9F5] text-[#57534E] hover:bg-[#F2EFE9]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={dimFilter}
                  onChange={(e) => setDimFilter(e.target.value)}
                  className="rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] px-2.5 py-1.5 text-[12.5px] text-[#191817]"
                  aria-label="按六大维度筛选"
                >
                  <option value="全部">全部维度</option>
                  {dimensions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <MagnifyingGlass
                    size={14}
                    className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[#78716C]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={matrixSearch}
                    onChange={(e) => setMatrixSearch(e.target.value)}
                    placeholder="搜索指标或规则..."
                    className="w-44 rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] py-1.5 pr-3 pl-8 text-[12.5px] text-[#191817] placeholder:text-[#78716C] focus:border-[#C96442] focus:outline-none sm:w-52"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 border-b border-[#EFECE4] bg-[#FAF9F5] px-4 py-2 text-[12px] text-[#57534E]">
              <Info size={14} className="shrink-0 text-[#C96442]" aria-hidden="true" />
              <span>
                为消除全员满分带来的区分度天花板，默认优先展示「核心差异项（22 项）」。点任意 <code className="font-mono-num">SRC-xxx</code> 编号可查看原始依据。当前显示 {filteredMatrix.length} 项。
              </span>
            </div>

            <div className="thin-scroll max-h-[640px] overflow-auto">
              <table className="w-full min-w-[1040px] border-collapse text-left text-[12px]">
                <thead className="sticky top-0 z-20 bg-[#FAF9F5] text-[#57534E] shadow-[0_1px_0_#E5E0D5]">
                  <tr>
                    <th className="sticky left-0 z-30 w-[185px] bg-[#FAF9F5] px-3.5 py-3 font-semibold">
                      指标与评分口径
                    </th>
                    {PRODUCTS.map((p) => (
                      <th key={p} className="w-[170px] px-3 py-3 font-semibold text-[#191817]">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: PRODUCT_META[p].color }}
                          />
                          {PRODUCT_META[p].short}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filteredMatrix.map((row) => (
                    <tr key={row.id} className="align-top hover:bg-[#FAF9F5]/70">
                      <td className="sticky left-0 z-10 bg-white px-3.5 py-3 shadow-[1px_0_0_#EFECE4]">
                        <div className="flex items-center justify-between gap-1 font-mono-num text-[11px] text-[#78716C]">
                          <span>
                            #{String(row.id).padStart(2, '0')} · {row.group_name}
                          </span>
                          <span>{row.weight}%</span>
                        </div>
                        <div className="mt-0.5 text-[13px] font-semibold text-[#191817]">
                          {row.name}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#78716C]">
                          {row.rubric}
                        </p>
                      </td>
                      {row.cells.map((cell) => {
                        const isScored = cell.value !== null && cell.value !== undefined;
                        return (
                          <td key={cell.product} className="px-3 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {cell.value === 10 && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-[#ECFAF6] px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#0F766E]">
                                  <CheckCircle size={11} weight="fill" aria-hidden="true" />
                                  10 分
                                </span>
                              )}
                              {cell.value === 5 && (
                                <span className="rounded bg-[#FEF7E6] px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#B45309]">
                                  5 分 · 受限
                                </span>
                              )}
                              {cell.value === 'cost' && (
                                <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#2563EB]">
                                  动态月费分
                                </span>
                              )}
                              {!isScored && (
                                <span className="rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono-num text-[11px] text-[#78716C]">
                                  待验证
                                </span>
                              )}
                              {cell.updated_in_consolidation && (
                                <span className="rounded bg-[#FDF2EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#C96442]">
                                  已补证
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 leading-relaxed text-[#57534E]">
                              {cell.detail}
                            </p>
                            {cell.sources.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {cell.sources.map((sid) => (
                                  <button
                                    key={sid}
                                    type="button"
                                    onClick={() => onOpenSource(sid)}
                                    className="cursor-pointer rounded bg-[#F2EFE9] px-1.5 py-0.5 font-mono-num text-[10px] text-[#57534E] hover:bg-[#E5E0D5] hover:text-[#191817]"
                                  >
                                    {sid}
                                  </button>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
