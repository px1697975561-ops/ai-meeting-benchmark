import { useState } from 'react';
import {
  ShieldCheck,
  GitDiff,
  CheckCircle,
  PauseCircle,
  Prohibit,
  Question,
  PaperPlaneTilt,
  ArrowCounterClockwise,
  Flask,
} from '@phosphor-icons/react';
import { PrototypeCase } from '../types';

interface PriorityItem {
  level: string;
  title: string;
  target_scene: string;
  evidence_basis: string;
  solution: string;
  metrics: string;
}

interface DecisionPrototypeProps {
  data: {
    core_thesis: string;
    priorities: PriorityItem[];
    prototype_cases: PrototypeCase[];
    validation_protocol: {
      phase1_interviews: string;
      phase2_ab_experiment: string;
      ground_truth_labeling: string;
      pilot_gate: string;
    };
  };
}

const TIMESTAMPS = ['09:12', '09:24', '09:37'];

export function DecisionPrototype({ data }: DecisionPrototypeProps) {
  const [caseIdx, setCaseIdx] = useState(0);
  const [ownerVal, setOwnerVal] = useState(data.prototype_cases[0].owner);
  const [dueVal, setDueVal] = useState(data.prototype_cases[0].due);
  const [verified, setVerified] = useState(false);
  const [auditLog, setAuditLog] = useState<Record<number, string>>({});

  const current = data.prototype_cases[caseIdx];
  const isDispatchable = current.state === '可派发';
  const recordedAction = auditLog[caseIdx];
  const isFieldValid = ownerVal === current.owner && dueVal === current.due;

  const selectCase = (idx: number) => {
    setCaseIdx(idx);
    setOwnerVal(data.prototype_cases[idx].owner);
    setDueVal(data.prototype_cases[idx].due);
    setVerified(false);
  };

  const commitRecord = (label: string) => {
    setAuditLog((prev) => ({ ...prev, [caseIdx]: label }));
  };

  const resetCase = () => {
    setAuditLog((prev) => {
      const next = { ...prev };
      delete next[caseIdx];
      return next;
    });
    setOwnerVal(current.owner);
    setDueVal(current.due);
    setVerified(false);
  };

  const stateBadge = (state: string) => {
    if (state === '可派发') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFAF6] px-2.5 py-0.5 text-[12px] font-semibold text-[#0F766E]">
          <CheckCircle size={14} weight="fill" aria-hidden="true" /> 可派发
        </span>
      );
    }
    if (state === '暂停') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF7E6] px-2.5 py-0.5 text-[12px] font-semibold text-[#B45309]">
          <PauseCircle size={14} weight="fill" aria-hidden="true" /> 已暂停 · 禁止派发
        </span>
      );
    }
    if (state === '撤销') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[12px] font-semibold text-[#B91C1C]">
          <Prohibit size={14} weight="fill" aria-hidden="true" /> 已撤销 · 禁止派发
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[12px] font-semibold text-[#2563EB]">
        <Question size={14} weight="fill" aria-hidden="true" /> 待确认 · 阻断派发
      </span>
    );
  };

  return (
    <section id="prototype" className="border-b border-[#E5E0D5] bg-[#FAF9F5] py-12 lg:py-16">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="font-editorial-num text-[13px] font-semibold tracking-wider text-[#C96442]">
            SECTION 04 · PRODUCT PROPOSAL & INTERACTIVE PROTOTYPE
          </div>
          <h2 className="mt-1 text-[24px] font-bold tracking-tight text-[#191817] sm:text-[28px]">
            产品破局方案与「最终决策复核」交互原型
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[#57534E]">
            {data.core_thesis}
          </p>
        </div>

        {/* P0 / P1 Priority Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {data.priorities.map((p) => (
            <div
              key={p.title}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                p.level === 'P0'
                  ? 'border-[#C96442]/50 bg-white shadow-[0_2px_10px_rgba(201,100,66,0.06)]'
                  : 'border-[#E5E0D5] bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono-num text-[11.5px] font-bold ${
                      p.level === 'P0'
                        ? 'bg-[#C96442] text-white'
                        : 'bg-[#F2EFE9] text-[#57534E]'
                    }`}
                  >
                    {p.level}
                  </span>
                  <span className="text-[11.5px] text-[#78716C]">{p.target_scene}</span>
                </div>
                <h3 className="mt-2.5 text-[15.5px] font-semibold text-[#191817]">{p.title}</h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[#57534E]">
                  <strong className="text-[#191817]">证据依据：</strong>
                  {p.evidence_basis}
                </p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-[#57534E]">
                  <strong className="text-[#191817]">机制设计：</strong>
                  {p.solution}
                </p>
              </div>
              <div className="mt-3 border-t border-[#EFECE4] pt-2.5 text-[11.5px] text-[#78716C]">
                <strong className="text-[#191817]">评估口径：</strong>
                {p.metrics}
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Prototype Workbench */}
        <div className="mt-8 rounded-2xl border border-[#D1C9BA] bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFECE4] pb-4">
            <div>
              <div className="flex items-center gap-2 text-[16px] font-bold text-[#191817]">
                <GitDiff size={19} className="text-[#C96442]" aria-hidden="true" />
                交互原型：派发前「最终决策复核卡」（7 类典型冲突场景）
              </div>
              <p className="mt-0.5 text-[12.5px] text-[#78716C]">
                面向项目评审主持人。以下为虚构脚本与前端状态机模拟，所有操作仅在本地演示，不调用外部接口或发送真实消息。
              </p>
            </div>
            <span className="rounded-md bg-[#F2EFE9] px-2.5 py-1 font-mono-num text-[12px] text-[#57534E]">
              已完成演示 {Object.keys(auditLog).length} / {data.prototype_cases.length}
            </span>
          </div>

          {/* 7 Scenario Tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="七类决策冲突场景">
            {data.prototype_cases.map((c, idx) => {
              const active = idx === caseIdx;
              const done = Boolean(auditLog[idx]);
              return (
                <button
                  key={c.title}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectCase(idx)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    active
                      ? 'border-[#191817] bg-[#191817] text-white'
                      : 'border-[#E5E0D5] bg-[#FAF9F5] text-[#57534E] hover:bg-[#F2EFE9]'
                  }`}
                >
                  {done && (
                    <CheckCircle
                      size={13}
                      weight="fill"
                      className={active ? 'text-[#5EEAD4]' : 'text-[#0F766E]'}
                      aria-hidden="true"
                    />
                  )}
                  {c.title}
                </button>
              );
            })}
          </div>

          {/* Split Prototype Canvas */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Chronological Original Quotes */}
            <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F5] p-4 lg:col-span-6">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-semibold text-[#191817]">会议原话变更链 · 证据溯源</span>
                <span className="font-mono-num text-[11px] text-[#78716C]">产品组 · 初稿评审</span>
              </div>

              <div className="mt-3 space-y-2.5">
                {current.lines.map((line, i) => {
                  const isLatest = i === current.lines.length - 1;
                  const isSuperseded = current.lines.length > 1 && !isLatest;
                  return (
                    <div
                      key={i}
                      className={`rounded-lg border p-3 text-[13px] ${
                        isLatest
                          ? 'border-[#C96442]/60 bg-white shadow-2xs'
                          : 'border-[#E5E0D5] bg-[#F2EFE9]/60 text-[#78716C]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono-num font-semibold text-[#C96442]">
                          {TIMESTAMPS[i] ?? '09:40'}
                        </span>
                        <span className="font-medium">
                          {isLatest ? '最新有效发言' : isSuperseded ? '已被后续发言覆盖' : ''}
                        </span>
                      </div>
                      <p
                        className={`mt-1 leading-relaxed ${
                          isSuperseded ? 'line-through decoration-[#A8A29E]' : 'font-medium text-[#191817]'
                        }`}
                      >
                        {line}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 rounded-lg border border-[#E5E0D5] bg-white p-3 text-[12.5px] text-[#57534E]">
                <strong className="text-[#191817]">状态机判定依据：</strong>
                {current.reason}
              </div>
            </div>

            {/* Right: Dispatch Gatekeeper Card */}
            <div className="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-4 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3">
                  <div className="text-[14px] font-semibold text-[#191817]">
                    待办审核项：交付初稿
                  </div>
                  {stateBadge(current.state)}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-[12.5px]">
                    <span className="font-medium text-[#57534E]">负责人</span>
                    <select
                      value={ownerVal}
                      disabled={!isDispatchable || Boolean(recordedAction)}
                      onChange={(e) => {
                        setOwnerVal(e.target.value);
                        setVerified(false);
                      }}
                      className="mt-1 w-full rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] px-3 py-2 text-[13px] text-[#191817] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <option value="">待确认（留空，禁止乱填）</option>
                      <option value="小张">小张</option>
                      <option value="小李">小李</option>
                    </select>
                  </label>

                  <label className="block text-[12.5px]">
                    <span className="font-medium text-[#57534E]">截止日期</span>
                    <select
                      value={dueVal}
                      disabled={!isDispatchable || Boolean(recordedAction)}
                      onChange={(e) => {
                        setDueVal(e.target.value);
                        setVerified(false);
                      }}
                      className="mt-1 w-full rounded-lg border border-[#D1C9BA] bg-[#FAF9F5] px-3 py-2 text-[13px] text-[#191817] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <option value="">待确认（留空）</option>
                      <option value="本周五">本周五</option>
                      <option value="下周一">下周一</option>
                    </select>
                  </label>
                </div>

                {/* Guardrail Action Area */}
                <div className="mt-4 rounded-xl bg-[#FAF9F5] p-3.5 text-[12.5px]">
                  {recordedAction ? (
                    <div className="flex items-start gap-2 text-[#0F766E]">
                      <ShieldCheck size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <div className="font-semibold">已写入本次演示审核记录：{recordedAction}</div>
                        <p className="mt-0.5 text-[#57534E]">
                          仅本地状态记录，未向任何外部系统发送通知。
                        </p>
                      </div>
                    </div>
                  ) : isDispatchable ? (
                    <div>
                      <label className="flex cursor-pointer items-center gap-2 text-[#191817]">
                        <input
                          type="checkbox"
                          checked={verified}
                          onChange={(e) => setVerified(e.target.checked)}
                          className="h-4 w-4 accent-[#C96442]"
                        />
                        <span>我已对照左侧时间轴原话，确认最终负责人与截止时间无误</span>
                      </label>
                      {!isFieldValid && (
                        <p className="mt-2 font-medium text-[#B91C1C]">
                          当前所选字段与左侧最新有效发言不一致（应为 {current.owner} · {current.due}），请修正后再派发。
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={!isFieldValid || !verified}
                          onClick={() =>
                            commitRecord(`已模拟派发给 ${ownerVal} · ${dueVal}`)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#C96442] px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#B25232] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <PaperPlaneTilt size={14} weight="bold" aria-hidden="true" />
                          模拟派发任务
                        </button>
                        <button
                          type="button"
                          onClick={() => commitRecord('已暂缓处理')}
                          className="cursor-pointer rounded-lg border border-[#D1C9BA] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#57534E] hover:bg-[#F2EFE9]"
                        >
                          暂缓处理
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium text-[#B25232]">
                        派发按钮已由状态机自动锁定。
                        {current.state === '待确认'
                          ? '需先由主持人补充确认人选或定案，避免错误派单。'
                          : '旧指派仅保留在变更链中供回查，不会下发给成员。'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          commitRecord(
                            current.state === '待确认'
                              ? '已生成追问草稿（请确认最终负责人与截止时间）'
                              : `已归档为「${current.state}」状态（零误派）`
                          )
                        }
                        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#191817] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#33312F]"
                      >
                        {current.state === '待确认'
                          ? '生成主持人追问草稿'
                          : `归档记录为「${current.state}」`}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE4] pt-3 text-[12px]">
                <button
                  type="button"
                  onClick={resetCase}
                  className="inline-flex cursor-pointer items-center gap-1 text-[#78716C] hover:text-[#191817]"
                >
                  <ArrowCounterClockwise size={13} aria-hidden="true" />
                  重置当前场景
                </button>
                <span className="text-[#78716C]">刷新页面后演示记录自动清空</span>
              </div>
            </div>
          </div>

          {Object.keys(auditLog).length > 0 && (
            <div className="mt-4 rounded-xl border border-[#EFECE4] bg-[#FAF9F5] px-4 py-3 text-[12px]">
              <div className="font-semibold text-[#191817]">本次交互审核日志：</div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {Object.entries(auditLog).map(([idxStr, text]) => (
                  <span
                    key={idxStr}
                    className="rounded-md border border-[#E5E0D5] bg-white px-2.5 py-1 text-[#57534E]"
                  >
                    <strong className="text-[#191817]">
                      {data.prototype_cases[Number(idxStr)].title}
                    </strong>
                    ：{text}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* AB Validation Protocol */}
        <div className="mt-6 rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#191817]">
            <Flask size={17} className="text-[#C96442]" aria-hidden="true" />
            后续上线验证方案与试点通过门槛（未取得实验数据前的预设协议）
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-[#FAF9F5] p-3.5">
              <div className="font-mono-num text-[11px] font-semibold text-[#C96442]">STEP 1</div>
              <div className="mt-0.5 font-semibold text-[#191817]">问题验证访谈</div>
              <p className="mt-1 leading-relaxed text-[#57534E]">
                {data.validation_protocol.phase1_interviews}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF9F5] p-3.5">
              <div className="font-mono-num text-[11px] font-semibold text-[#C96442]">STEP 2</div>
              <div className="mt-0.5 font-semibold text-[#191817]">组内交叉 AB 实验</div>
              <p className="mt-1 leading-relaxed text-[#57534E]">
                {data.validation_protocol.phase2_ab_experiment}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF9F5] p-3.5">
              <div className="font-mono-num text-[11px] font-semibold text-[#C96442]">STEP 3</div>
              <div className="mt-0.5 font-semibold text-[#191817]">双人独立标注口径</div>
              <p className="mt-1 leading-relaxed text-[#57534E]">
                {data.validation_protocol.ground_truth_labeling}
              </p>
            </div>
            <div className="rounded-xl bg-[#FDF2EE] p-3.5">
              <div className="font-mono-num text-[11px] font-semibold text-[#B25232]">GATE</div>
              <div className="mt-0.5 font-semibold text-[#191817]">试点上线门槛</div>
              <p className="mt-1 leading-relaxed text-[#57534E]">
                {data.validation_protocol.pilot_gate}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
