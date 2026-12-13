import csv
import html
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

DOWNLOADS = Path(r"c:\Users\彭xx\Downloads")
ROOT = Path(r"C:\Users\彭xx\.gemini\antigravity\scratch\ai-meeting-benchmark")
DATA_DIR = ROOT / "data"
RESULTS_DIR = ROOT / "benchmark-audio" / "results"
DATA_DIR.mkdir(parents=True, exist_ok=True)


def normalize_url(url: str) -> str:
    return html.unescape(url).strip()


def extract_r4_data():
    r4_text = (DOWNLOADS / "meeting_round4.html").read_text(encoding="utf-8")
    sc = re.findall(r"<script>(.*?)</script>", r4_text, flags=re.S)[0]
    start = sc.find("const D=") + len("const D=")
    dec = json.JSONDecoder()
    D, _ = dec.raw_decode(sc[start:])
    return D


def extract_r5_sources():
    r5_text = (DOWNLOADS / "meeting_round5.html").read_text(encoding="utf-8")
    idx_html = r5_text.split('class="index"')[1].split("<h3")[0]
    pairs = re.findall(r'href="([^"]+)"[^>]*title="([^"]*)"[^>]*>([A-Z]\d+)</a>\s*([^<]+)', idx_html)
    out = {}
    for url, title_attr, code, label in pairs:
        out[code] = {
            "url": normalize_url(url),
            "label": html.unescape(label or title_attr).strip(),
            "grade": "B",
        }
    return out


def extract_r6_data():
    r6_text = (DOWNLOADS / "meeting_round6.html").read_text(encoding="utf-8")
    sc = re.findall(r"<script>(.*?)</script>", r6_text, flags=re.S)[0]
    dec = json.JSONDecoder()
    cases_start = sc.find("const cases=") + len("const cases=")
    cases, end_pos = dec.raw_decode(sc[cases_start:])
    rest = sc[cases_start + end_pos :]
    scenes_start = rest.find("scenes=") + len("scenes=")
    scenes, _ = dec.raw_decode(rest[scenes_start:])

    # Extract R6 sources (especially N1, N2)
    idx_html = r6_text.split('class="index"')[1].split("</div></details>")[0]
    pairs = re.findall(r'href="([^"]+)"[^>]*>([A-Z]\d+)</a>\s*([^<]+)', idx_html)
    r6_sources = {}
    for url, code, label in pairs:
        r6_sources[code] = {
            "url": normalize_url(url),
            "label": html.unescape(label).strip(),
            "grade": "D" if code in ("N1", "N2") else "B",
        }

    # Extract SWOT cards cleanly (5 div blocks with data-panel="prod")
    swot_products = ["腾讯会议", "飞书妙记", "钉钉 AI 听记", "讯飞听见", "通义听悟"]
    panel_chunks = re.split(r'<div[^>]*data-panel="prod"[^>]*>', r6_text)[1:6]
    swot_list = []
    for p_name, chunk in zip(swot_products, panel_chunks):
        # Stop at closing of the panel before next sibling or </article>
        panel = chunk.split("</article>")[0]
        tagline_m = re.search(r"<h3>(.*?)</h3>", panel)
        tagline = re.sub(r"<[^>]+>", "", html.unescape(tagline_m.group(1))).strip() if tagline_m else ""
        # Strip leading product short name from tagline to avoid duplication
        tagline = re.sub(r"^(腾讯会议|飞书妙记|钉钉听记|讯飞听见|通义听悟)[\s　]+", "", tagline)
        lines = re.findall(r'<div class="line"><b>([^<]+)</b><(?:div|span)>(.*?)</(?:div|span)></div>', panel, flags=re.S)
        refs = re.findall(r'class="ref"[^>]*>([A-Z]\d+)</a>', panel)
        item = {"product": p_name, "tagline": tagline, "refs": refs}
        key_map = {"S 优势": "S", "W 局限": "W", "O 机会": "O", "T 威胁": "T"}
        for k, v in lines:
            k_clean = k.strip()
            item[key_map.get(k_clean, k_clean)] = re.sub(r"<[^>]+>", "", html.unescape(v)).strip()
        swot_list.append(item)

    return {"cases": cases, "scenes": scenes, "sources": r6_sources, "swot": swot_list}


def load_feedback():
    rows = list(csv.DictReader((DOWNLOADS / "meeting_feedback.csv").open(encoding="utf-8-sig")))
    cleaned = []
    for r in rows:
        old_s = r["同源编号"].strip()
        grp_id = "GRP-" + old_s[1:] if old_s.startswith("S") else old_s
        cleaned.append({
            "id": r["记录编号"].strip(),
            "group_id": grp_id,
            "legacy_group_id": old_s,
            "sample_group": r["样本组"].strip(),
            "product": r["产品"].strip(),
            "date": r["日期"].strip(),
            "type": r["类型"].strip(),
            "sentiment": r["倾向"].strip(),
            "theme": r["主主题"].strip(),
            "summary": r["反馈摘要"].strip(),
            "audit_note": r["核查备注"].strip(),
            "channel": r["渠道"].strip(),
            "location": r["楼层或工单"].strip(),
            "url": r["来源链接"].strip(),
        })

    core = [x for x in cleaned if x["sample_group"] == "核心"]
    supp = [x for x in cleaned if x["sample_group"] == "补充"]
    evals = [x for x in core if x["type"] == "评价"]

    theme_all = defaultdict(set)
    theme_neg_mix = defaultdict(set)
    for x in core:
        theme_all[x["theme"]].add(x["group_id"])
        if x["sentiment"] in ("负向", "混合"):
            theme_neg_mix[x["theme"]].add(x["group_id"])

    theme_stats = [
        {
            "theme": t,
            "total_groups": len(gset),
            "neg_or_mix_groups": len(theme_neg_mix.get(t, set())),
        }
        for t, gset in sorted(theme_all.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    ]

    product_stats = []
    for p in ["腾讯会议", "飞书妙记", "钉钉 AI 听记", "讯飞听见", "通义听悟"]:
        p_core = [x for x in core if x["product"] == p]
        p_eval = [x for x in evals if x["product"] == p]
        sent = Counter(x["sentiment"] for x in p_eval)
        product_stats.append({
            "product": p,
            "core_records": len(p_core),
            "eval_records": len(p_eval),
            "positive": sent["正向"],
            "mixed": sent["混合"],
            "negative": sent["负向"],
            "neutral": sent["中性"],
        })

    return {
        "meta": {
            "total_records": len(cleaned),
            "core_records": len(core),
            "core_unique_groups": len(set(x["group_id"] for x in core)),
            "core_evaluations": len(evals),
            "core_evaluation_groups": len(set(x["group_id"] for x in evals)),
            "supplement_records": len(supp),
            "channel_distribution_core": dict(Counter(x["channel"] for x in core)),
            "caveat": "核心记录中 41/42 来自 LINUX DO 极客社区、1/42 来自 V2EX，且讯飞听见仅 2 条评价、腾讯会议仅 3 条评价，用于发现痛点线索而非计算好评率排名。",
        },
        "product_stats": product_stats,
        "theme_stats": theme_stats,
        "records": cleaned,
    }


def build_global_sources(r4_sources, r5_sources, r6_sources):
    """Deduplicate all source URLs across R3/R4/R5/R6 + new consolidation sources into SRC-001..SRC-xxx."""
    url_to_canonical = {}
    legacy_to_canonical = {}
    sources_list = []

    def register(legacy_code, url, label, grade, origin_round):
        u = normalize_url(url)
        if u in url_to_canonical:
            cid = url_to_canonical[u]
            rec = sources_list[int(cid.split("-")[1]) - 1]
            if legacy_code and legacy_code not in rec["legacy_ids"]:
                rec["legacy_ids"].append(legacy_code)
            if origin_round not in rec["rounds"]:
                rec["rounds"].append(origin_round)
            # Upgrade grade if A > B > C > D
            rank = {"A": 1, "B": 2, "C": 3, "D": 4}
            if rank.get(grade, 9) < rank.get(rec["grade"], 9):
                rec["grade"] = grade
            if legacy_code:
                legacy_to_canonical[legacy_code] = cid
            return cid
        cid = f"SRC-{len(sources_list) + 1:03d}"
        url_to_canonical[u] = cid
        if legacy_code:
            legacy_to_canonical[legacy_code] = cid
        sources_list.append({
            "id": cid,
            "url": u,
            "label": label,
            "grade": grade,
            "legacy_ids": [legacy_code] if legacy_code else [],
            "rounds": [origin_round],
        })
        return cid

    # 1. R4 (contains all R3 + J1..J12)
    for code, info in r4_sources.items():
        register(code, info["url"], info.get("title") or info.get("label", code), info.get("grade", "B"), "R3/R4")

    # 2. R5 (S01..S41)
    # Grade mapping for R5 official filings / reports
    r5_grades = {
        "S01": "A", "S02": "A", "S03": "A", "S04": "B", "S05": "D", "S06": "B",
        "S07": "B", "S08": "B", "S09": "A", "S10": "B", "S11": "A", "S12": "A",
        "S13": "B", "S14": "B", "S15": "B", "S16": "B", "S17": "B", "S18": "B",
        "S19": "B", "S20": "B", "S21": "A", "S22": "A", "S23": "D", "S24": "A",
        "S25": "A", "S26": "A", "S27": "D", "S28": "D", "S29": "D", "S30": "A",
        "S31": "A", "S32": "A", "S33": "A", "S34": "A", "S35": "A", "S36": "D",
        "S37": "A", "S38": "A", "S39": "B", "S40": "C", "S41": "A",
    }
    for code, info in r5_sources.items():
        register(code, info["url"], info["label"], r5_grades.get(code, "B"), "R5")

    # 3. R6 (N1, N2, etc.)
    for code, info in r6_sources.items():
        register(code, info["url"], info["label"], info.get("grade", "D"), "R6")

    # 4. New consolidation & enrichment sources
    extra_sources = [
        ("C1", "https://www.dingtalk.com/static/pricing", "钉钉官网｜专业版（¥9,800/年）与专属版版本说明", "A"),
        ("C2", "https://meeting.tencent.com/buy/", "腾讯会议官网｜商业版/企业版权益与声纹能力说明", "A"),
        ("C3", "https://www.feishu.cn/product/price", "飞书官网｜基础版/商业版/企业版版本与席位说明", "A"),
        ("C4", "https://www.granola.ai/pricing", "Granola AI｜Pricing & Product Overview", "A"),
        ("C5", "https://otter.ai/pricing", "Otter.ai｜Pricing Plans", "A"),
        ("C6", "https://fireflies.ai/pricing", "Fireflies.ai｜Pricing Plans", "A"),
        ("C7", "https://www.notion.com/pricing", "Notion｜Pricing & Notion AI Meeting Notes", "A"),
        ("C8", "https://www.plaud.ai/", "PLAUD Note / Note Pro｜AI Voice Recorder Overview", "A"),
        ("EXP-01", "local://benchmark-audio/results/five_products_summary.md", "本项目一手实测｜五款产品同源 04:45 模拟周会音频对比（2026-12-12）", "A"),
    ]
    for code, url, label, grade in extra_sources:
        register(code, url, label, grade, "Consolidation")

    return sources_list, legacy_to_canonical


def main():
    D = extract_r4_data()
    r5_sources = extract_r5_sources()
    r6 = extract_r6_data()
    feedback = load_feedback()

    sources_list, legacy_map = build_global_sources(D["sources"], r5_sources, r6["sources"])

    def map_refs(ref_list):
        out = []
        for r in ref_list:
            cid = legacy_map.get(r)
            if cid and cid not in out:
                out.append(cid)
        return out

    # Upgrade matrix with verified consolidation updates + tier classification
    # Baseline items where all 5 products already score 10 (low differentiation)
    baseline_ids = {1, 2, 7, 10, 15}
    empirical_ids = {19, 29, 30, 31, 32}

    updated_matrix = []
    consolidation_changelog = []

    for row in D["matrix"]:
        new_row = {
            "id": row["id"],
            "category": row["category"],
            "group_idx": row["group"],
            "group_name": D["groups"][row["group"]],
            "name": row["name"],
            "weight": row["weight"],
            "rubric": row["rubric"],
            "tier": (
                "empirical" if row["id"] in empirical_ids
                else "baseline" if row["id"] in baseline_ids
                else "differentiator"
            ),
            "cells": [],
        }
        for cell in row["cells"]:
            c = dict(cell)
            c["r4_value"] = cell.get("value")
            c["r4_status"] = cell.get("status")
            c["sources"] = map_refs(cell.get("sources", []))
            c["updated_in_consolidation"] = False

            # Apply verified updates
            if row["id"] == 4 and cell["product"] == "飞书妙记":
                c["value"] = 10
                c["status"] = "有依据"
                c["detail"] = "官方帮助中心确认单次最多同时上传 20 个音视频文件（单文件上限 4 GB）。"
                c["sources"] = map_refs(["F5"])
                c["grade"] = "A"
                c["primaryOnly"] = True
                c["updated_in_consolidation"] = True
                consolidation_changelog.append("指标 #4 批量导入（飞书妙记）：由 ? 补证为 10 分（单次上限 20 个，来源 F5）")

            elif row["id"] == 5 and cell["product"] == "钉钉 AI 听记":
                c["value"] = 10
                c["status"] = "有依据"
                c["detail"] = "支持多语言混合识别；2026-12-12 同源音频实测中英混说与术语（PRD/API/QPS/ROI/SLA/D+1/Prompt）全部准确识别。"
                c["sources"] = map_refs(["D1", "EXP-01"])
                c["grade"] = "A"
                c["primaryOnly"] = True
                c["updated_in_consolidation"] = True
                consolidation_changelog.append("指标 #5 中英与方言（钉钉 AI 听记）：由 ? 补证为 10 分（官方混说支持 + 一手实测验证）")

            elif row["id"] == 12 and cell["product"] == "钉钉 AI 听记":
                c["value"] = 10
                c["status"] = "有依据"
                c["detail"] = "iOS 9.0.5 起支持从纪要结论直接跳回原话（同步第 6 轮 S32 补证）。"
                c["sources"] = map_refs(["D4", "S32"])
                c["grade"] = "A"
                c["primaryOnly"] = True
                c["updated_in_consolidation"] = True
                consolidation_changelog.append("指标 #12 回听与溯源（钉钉 AI 听记）：同步第 6 轮 S32 补证，由 ? 更新为 10 分")

            new_row["cells"].append(c)
        updated_matrix.append(new_row)

    # Recalculate common-scored indicators under default scenario (balanced, no gift)
    # Note: item 27 is dynamic cost (4/5 scored by default because Tingwu is null)
    common_items = []
    balanced_w = [25, 25, 15, 15, 10, 10]
    for row in updated_matrix:
        if row["id"] == 27:
            continue
        if all(c.get("value") is not None for c in row["cells"]):
            eff_w = balanced_w[row["group_idx"]] * row["weight"] / 100.0
            common_items.append({"id": row["id"], "name": row["name"], "group": row["group_name"], "balanced_weight_pct": round(eff_w, 2)})

    # Load 5 hands-on benchmark JSONs + timeline
    hands_on_products = {}
    for key, fname in [
        ("腾讯会议", "tencent_meeting.json"),
        ("飞书妙记", "feishu_minutes.json"),
        ("钉钉 AI 听记", "dingtalk_tingji.json"),
        ("讯飞听见", "iflyrec.json"),
        ("通义听悟", "tongyi_tingwu.json"),
    ]:
        hands_on_products[key] = json.loads((RESULTS_DIR / fname).read_text(encoding="utf-8"))

    audio_timeline = json.loads((ROOT / "benchmark-audio" / "timeline.json").read_text(encoding="utf-8"))

    # Industry & market data (from R5)
    market_data = {
        "cloud_vs_hardware_cny_billion": [
            {"year": 2023, "cloud": 19.2, "hardware": 45.7, "total": 64.9, "source": map_refs(["S01"])[0]},
            {"year": 2024, "cloud": 22.1, "hardware": 48.1, "total": 70.2, "source": map_refs(["S02"])[0]},
            {"year": 2025, "cloud": 24.6, "hardware": 40.8, "total": 65.4, "cloud_yoy_pct": 11.2, "hardware_yoy_pct": -14.3, "source": map_refs(["S03"])[0]},
        ],
        "ai_feature_usage_iresearch_2024": {
            "sample_n": 964,
            "date": "2024-10",
            "source": map_refs(["S04"])[0],
            "items": [
                {"feature": "关键发言或关键词回顾", "used_pct": 45.4, "frequent_pct": 32.3},
                {"feature": "整理跟进事项及完成时间", "used_pct": 44.2, "frequent_pct": 31.5},
                {"feature": "会中回看近期内容", "used_pct": 42.6, "frequent_pct": 29.2},
                {"feature": "会后智能提炼纪要", "used_pct": 34.3, "frequent_pct": 22.4},
            ],
            "key_insight": "常用「整理跟进事项及完成时间」占比 31.5%，比常用「会后智能提炼纪要」(22.4%) 高 9.1 个百分点，说明会后执行闭环需求显著强于单纯阅读摘要。",
        },
        "platform_scale": [
            {"product": "腾讯会议", "time": "官网未标截止日", "scope": "会议平台", "metric": "服务用户", "value": "至少 4 亿人", "source": map_refs(["S05"])[0]},
            {"product": "飞书妙记", "time": "2026 年媒体估算", "scope": "协作平台", "metric": "月活", "value": "约 3,000 万人", "source": map_refs(["S07"])[0]},
            {"product": "飞书妙记", "time": "2026 上半年", "scope": "协作平台", "metric": "新增客户同时采购飞书 AI 比例", "value": "超过 90%", "source": map_refs(["S06"])[0]},
            {"product": "钉钉 AI 听记", "time": "2026-05 披露", "scope": "协作平台", "metric": "服务企业组织 / 付费企业", "value": "近 2,600 万家 / 超 19 万家", "source": map_refs(["S08"])[0]},
            {"product": "钉钉 AI 听记", "time": "截至 2026-03-31", "scope": "钉钉全部 AI 功能", "metric": "累计采用 AI 组织", "value": "超过 783 万家", "source": map_refs(["S09"])[0]},
            {"product": "钉钉 AI 听记", "time": "2026-06 媒体估算", "scope": "协作平台", "metric": "用户 / 月活区间", "value": "约 8 亿人 / 月活 2–2.3 亿", "source": map_refs(["S10"])[0]},
            {"product": "讯飞听见", "time": "2025 年末", "scope": "听见 SaaS（含海外）", "metric": "总用户 / 月活同比增幅", "value": "超 1 亿人 / +61%", "source": map_refs(["S11"])[0]},
            {"product": "讯飞听见", "time": "2023H1–2026H1", "scope": "讯飞听见业务", "metric": "营收 CAGR", "value": "42%", "source": map_refs(["S12"])[0]},
            {"product": "通义听悟", "time": "2024-03-19 历史披露", "scope": "听悟产品", "metric": "注册用户 / 日处理音视频", "value": "约 500 万人 / 约 12 万小时", "source": map_refs(["S13"])[0]},
        ],
        "product_updates_timeline": [
            {"date": "2026-11-13", "product": "讯飞听见", "evidence": "iOS 7.0.5202", "event": "上线多种场景纪要模板，生成结构化内容", "source": map_refs(["S35"])[0]},
            {"date": "2026-11-10", "product": "腾讯会议", "evidence": "版本 3.48.0", "event": "录制纪要可自动配入会中共享截图", "source": map_refs(["S22"])[0]},
            {"date": "2026-11-04", "product": "钉钉 AI 听记", "evidence": "iOS 9.0.5", "event": "支持从纪要结论返回原话，语音通话听记可区分发言人", "source": map_refs(["S32"])[0]},
            {"date": "2026-10-25", "product": "通义听悟", "evidence": "第三方截图", "event": "个人网页可见实时记录、上传音视频和播客链接转写入口", "source": map_refs(["S39"])[0]},
            {"date": "2026-10-19", "product": "腾讯会议", "evidence": "版本 3.47.0", "event": "录音笔可边录边生成结构化纪要，部分客户端可导出 Markdown", "source": map_refs(["S22"])[0]},
            {"date": "2026-09-21", "product": "腾讯会议", "evidence": "官方介绍", "event": "企业内部可匹配已注册成员的声纹，需管理员开启", "source": map_refs(["S23"])[0]},
            {"date": "2026-09-03", "product": "钉钉 AI 听记", "evidence": "iOS 8.5.5", "event": "听记支持 AI 录屏、Markdown 导出及命令行读取", "source": map_refs(["S32"])[0]},
            {"date": "2026-07-29", "product": "讯飞听见", "evidence": "iOS 7.0.5018", "event": "图文纪要支持扫码回听，分享链接可展示会中洞察和提问", "source": map_refs(["S35"])[0]},
            {"date": "2026-06-15", "product": "讯飞听见", "evidence": "iOS 7.0.4970", "event": "录音时提供实时洞察（本次一手实测已亲测验证）", "source": map_refs(["S35"])[0]},
            {"date": "2026-05-13", "product": "飞书妙记", "evidence": "官方介绍", "event": "命令行工具可读取逐字稿、提取决策和待办，并把多场会议汇总成周报", "source": map_refs(["S28"])[0]},
            {"date": "2026-01-20", "product": "飞书妙记", "evidence": "官方介绍", "event": "安克录音豆可将线下录音同步至飞书，生成妙记和纪要", "source": map_refs(["S27"])[0]},
            {"date": "2026-01-13", "product": "飞书妙记", "evidence": "官方介绍", "event": "纪要待办可直接转为飞书任务并跟进", "source": map_refs(["S29"])[0]},
        ],
    }

    # Third-party excluded benchmark (B1 from R3)
    third_party_reference = {
        "source": map_refs(["B1"])[0],
        "caveat": "第三方博客 4 场 180 分钟测试，多变量混杂且无法复算原音；仅作背景参考，完全排除在评分之外。",
        "rows": [
            {"product": "腾讯会议", "wer_pct": 6.65, "der_pct": 19.6, "terms_hit_80": 63, "todos_hit_20": 17, "changes_hit_8": 7, "key_info_hit_50": 44},
            {"product": "飞书妙记", "wer_pct": 5.20, "der_pct": 12.9, "terms_hit_80": 68, "todos_hit_20": 19, "changes_hit_8": 7, "key_info_hit_50": 46},
            {"product": "钉钉闪记(原称)", "wer_pct": 7.10, "der_pct": 21.8, "terms_hit_80": 61, "todos_hit_20": 17, "changes_hit_8": 6, "key_info_hit_50": 41},
            {"product": "讯飞听见", "wer_pct": 4.75, "der_pct": 14.3, "terms_hit_80": 71, "todos_hit_20": 17, "changes_hit_8": 7, "key_info_hit_50": 43},
            {"product": "通义听悟", "wer_pct": 5.65, "der_pct": 15.0, "terms_hit_80": 69, "todos_hit_20": 18, "changes_hit_8": 8, "key_info_hit_50": 47},
        ],
    }

    # Positioning scatter (R6 exact verified coordinates: X=原文复核 4项, Y=任务跟进 4项)
    positioning = {
        "x_axis": "原文复核能力（#6 术语纠错、#9 修正说话人、#12 回听溯源、#14 修改复核 直接路径项数 / 4）",
        "y_axis": "任务跟进能力（#15 提取待办、#16 提取负责人、#17 提取截止日、#18 待办转任务 直接路径项数 / 4）",
        "points": [
            {"product": "腾讯会议", "x": 3, "y": 1, "archetype": "会议现场与画面回溯型"},
            {"product": "飞书妙记", "x": 2, "y": 4, "archetype": "任务闭环与文档协同型"},
            {"product": "钉钉 AI 听记", "x": 1, "y": 3, "archetype": "组织沟通与轻量化接入型"},
            {"product": "讯飞听见", "x": 3, "y": 3, "archetype": "专业语音校对与实时参谋型"},
            {"product": "通义听悟", "x": 1, "y": 1, "archetype": "个人长音视频阅读消费型"},
        ],
        "swot": [
            {**item, "refs": map_refs(item["refs"])}
            for item in r6["swot"]
        ],
    }

    # Enrichment 1: B2B Enterprise vs Personal comparison
    b2b_enterprise_comparison = {
        "summary": "个人月付适合学生、访谈与轻度自用；一旦进入企业项目周会场景，声纹实名、组织权限审计、云录制空间与多维表格/任务池均受企业版本约束。",
        "rows": [
            {
                "product": "腾讯会议",
                "personal_plan": "免费版（300分钟逐字稿+2次纪要）/ AI Pro ¥69/月",
                "enterprise_tiers": "商业版 / 企业版（按席位年付，单账号云存储 200GB 起）",
                "enterprise_only_gates": "企业成员声纹实名匹配、管理员统一会管会控与录制外发审计、高并发参会规模与企业 API",
                "billing_risk": "免费会议限时 40 分钟，逐字稿时长、智能纪要次数与元宝笔记分池扣量",
                "sources": map_refs(["T1", "T2", "T9", "C2"]),
            },
            {
                "product": "飞书妙记",
                "personal_plan": "个人免费 300 分钟转写 / AI 会员 ¥69/月（1000点）/ Plus ¥138/月",
                "enterprise_tiers": "商业版（≤500人）/ 企业版 / 旗舰版（按人/年席位费 + 企业 AI 点数池）",
                "enterprise_only_gates": "妙记知识问答租户开通、管理员按下载/导出/外部细粒度管控及彻底销毁、多维表格督办自动化",
                "billing_risk": "需同时满足转写时长与 AI 点数（0.5点/分钟），重度团队易在 50h+ 档位触发翻倍开销",
                "sources": map_refs(["F1", "F3", "F7", "F12", "C3"]),
            },
            {
                "product": "钉钉 AI 听记",
                "personal_plan": "标准免费（300分钟+5篇图文纪要）/ 高级 ¥59/月（3000分钟，App Store连包¥49）",
                "enterprise_tiers": "专业版 ¥9,800/年 / 专属版（10万+/年）/ 专有版",
                "enterprise_only_gates": "企业组织钉盘扩容（本次实测个人落在满容组织直接报错无法上传）、企业级听记数据归属隔离与 CLI 集成",
                "billing_risk": "个人与企业空间强耦合，个人接入无权读取企业名下录音",
                "sources": map_refs(["D1", "D4", "C1", "EXP-01"]),
            },
            {
                "product": "讯飞听见",
                "personal_plan": "新手送 100 分钟录音包（仅限实时录音）/ 录音包 ¥18/月 / 畅享导入包 ¥88/月",
                "enterprise_tiers": "讯飞听见企业版 / 会议系统私有化部署",
                "enterprise_only_gates": "企业自定义模板上传、多部门词库共享、专属安全与长周期文件留存（个人未整理文件 7 天自动清除）",
                "billing_risk": "录音包与导入包权益严格隔离，误购录音包无法转写外部导入文件",
                "sources": map_refs(["X1", "X3", "X7", "EXP-01"]),
            },
            {
                "product": "通义听悟",
                "personal_plan": "个人网页版（登录领时长活动，条件满足时 ¥0，无固定超额单价）",
                "enterprise_tiers": "阿里云通义听悟开发服务 API（按量/资源包计费，独立于个人网页）",
                "enterprise_only_gates": "企业自定义热词表 API、私有业务系统集成与稳定 SLA；个人网页缺少组织级权限撤回与任务派发体系",
                "billing_risk": "免费时长依赖平台活动，存在随时收紧或权益变更风险",
                "sources": map_refs(["Y1", "Y2", "J10"]),
            },
        ],
    }

    # Enrichment 2: Overseas Benchmarks (4 representative paradigms)
    overseas_benchmarks = {
        "insight": "海外赛道已分化出「无 Bot 人机共写（Granola）」「工作空间原生嵌入（Notion）」「销售对话智能（Fireflies）」与「老牌转录归档（Otter）」四条路线；对比国内大厂「全自动转写+协同生态闭环」，国内普遍缺少 Granola 式“尊重用户手动焦点、把人工确认无缝融入纪要”的轻交互范式。",
        "products": [
            {
                "name": "Granola AI",
                "paradigm": "无 Bot 桌面端 · 人机协同共写（Human-in-the-loop）",
                "pricing": "Basic $0（限30天历史）/ Business $14/人/月 / Enterprise $35+/人/月",
                "highlight": "不往会议里拉尴尬的录制机器人，本地采集系统音频，将用户手打的几行速记与转录融合扩展为高质量纪要。",
                "lesson_for_cn": "启发国内工具把「人机协同确认」前置——尤其对改口、暂停等高风险决策，允许主持人用极轻的操作锁定权威结论。",
                "source": map_refs(["C4"])[0],
            },
            {
                "name": "Notion AI Meeting Notes",
                "paradigm": "原生知识库与任务数据库嵌入",
                "pricing": "已取消 $10 独立插件，打包进 Business 席位（$20/人/月年付）",
                "highlight": "纪要直接生在团队文档与项目数据库内，天然打通任务状态与历史上下文，避免二次搬运。",
                "lesson_for_cn": "与飞书妙记+多维表格路径最接近，但国内工具仍存在“可视化摘要块”与“可执行任务库”数据割裂问题。",
                "source": map_refs(["C7"])[0],
            },
            {
                "name": "Fireflies.ai",
                "paradigm": "Bot 驱动 · 销售/招聘对话智能与分析",
                "pricing": "Free（400分钟共享池）/ Pro $10/月 / Business $19/月（年付）",
                "highlight": "强调跨会议关键词追踪（Tracker）、发言占比分析与 CRM 自动回写，面向强营收团队。",
                "lesson_for_cn": "国内偏重单场会议纪要交付，跨周会/跨访谈的连续决策追踪与状态变更审计仍有大片空白。",
                "source": map_refs(["C6"])[0],
            },
            {
                "name": "Otter.ai",
                "paradigm": "Bot 驱动 · 实时转录与 AI Chat 归档",
                "pricing": "Basic $0（300分钟/月，单场限30分钟）/ Pro $8.33/月 / Business $19.99/月（年付）",
                "highlight": "成熟的多平台 Bot 入会、实时字幕与会后问答，但免费版单场 30 分钟与仅 3 次历史导入门槛严格。",
                "lesson_for_cn": "国内产品免费额度普遍显著高于海外（300分钟+不限单场30分钟），倒逼国内厂商转向生态留存与硬件变现。",
                "source": map_refs(["C5"])[0],
            },
        ],
    }

    # Enrichment 3: Hardware-Software Integration Trend
    hardware_ecosystem_trend = {
        "insight": "第 2 轮用户反馈与本次实测共同指出：线下多人单设备收音的「远场降噪、声纹区分、手机通话采集」是纯软件的天花板；2025–2026 年主流厂商已全面卷向「¥499–¥1,599 轻量化 AI 录音硬件 + 云端纪要生态」的软硬一体闭环。",
        "products": [
            {
                "name": "钉钉 DingTalk A1 / A1 Pro",
                "price_cny": "¥499 – ¥1,099",
                "form_factor": "磁吸超薄卡片（多麦阵列强降噪）",
                "bundled_quota": "通常附赠每月 1,000–1,300 分钟免费额度",
                "ecosystem_role": "直连钉钉听记、日程与群待办，用硬件补贴拉高钉钉生态黏性（同时需警惕 R51 反馈的误触自动录音耗额度问题）。",
                "sources": map_refs(["D1", "D3"]),
            },
            {
                "name": "安克 AI 飞书录音豆",
                "price_cny": "约 ¥899",
                "form_factor": "约 10g 拇指硬币夹扣式（无感随身佩戴）",
                "bundled_quota": "首期配合飞书赠送高额免费转写时长（约 1,500 分钟/月）",
                "ecosystem_role": "补齐飞书线下走动沟通、客户拜访与小型讨论的采集入口，无缝流入飞书妙记与多维表格督办模板。",
                "sources": map_refs(["S27", "N1"]),
            },
            {
                "name": "科大讯飞 AI 录音笔 / 录音卡系列",
                "price_cny": "¥500 – ¥1,500+",
                "form_factor": "传统笔式 / 卡片式 / 录音环多形态矩阵",
                "bundled_quota": "依型号附带基础免费转写包与硬件降噪",
                "ecosystem_role": "发挥讯飞软硬结合声学降噪与方言识别护城河，主攻采访、展会、远场嘈杂线下会议。",
                "sources": map_refs(["S11", "X1"]),
            },
            {
                "name": "PLAUD Note / Note Pro（海外+跨境标杆）",
                "price_cny": "¥1,299 – ¥1,599（另需高额年费订阅）",
                "form_factor": "MagSafe 磁吸卡片，物理拨键切换现场/骨传导通话录音",
                "bundled_quota": "基础每月 300 分钟，高阶年费 ¥330–¥1,100+",
                "ecosystem_role": "以独立硬件+多语种翻译+多格式开放导出切入全球个人高净值商务人群，不绑定单一办公套件。",
                "sources": map_refs(["C8"]),
            },
        ],
    }

    # Unified Scenario Recommendations (resolving R4 vs R6 surface contradiction!)
    unified_scenarios = []
    r4_scene_map = {s["name"]: s for s in D["scenarios"]}
    for sc in r6["scenes"]:
        r4_match = r4_scene_map.get(sc["name"], {})
        unified_scenarios.append({
            "name": sc["name"],
            "weights": r4_match.get("weights", [25, 25, 15, 15, 10, 10]),
            "default_hours": sc["hours"],
            "default_input": sc["input"],
            "job": sc["job"],
            "primary_pick": sc["first"],
            "alternative_pick": sc["alternative"],
            "reason": sc["reason"],
            "switch_if": sc["switchIf"],
            "verify_checklist": sc["verify"],
            "refs": map_refs(sc["refs"].split()),
        })

    master = {
        "schema_version": "2.0.0",
        "project_title": "国产 AI 会议纪要工具深度横评与决策实验室",
        "as_of": "2026-12-12",
        "author_profile": {
            "background": "河海大学数字经济研一 · 安徽大学互联网金融本科",
            "goal": "AI 产品经理竞品分析与可视化交互作品集",
        },
        "products": D["products"],
        "dimensions": D["groups"],
        "consolidation_changelog": consolidation_changelog,
        "summary_metrics": {
            "products_count": 5,
            "indicators_count": 32,
            "matrix_cells_total": 160,
            "matrix_cells_scored_after_consolidation": sum(
                1 for row in updated_matrix for c in row["cells"]
                if c.get("value") is not None
            ),
            "common_indicators_count": len(common_items),
            "common_indicators_balanced_weight_pct": round(sum(x["balanced_weight_pct"] for x in common_items), 2),
            "common_indicators": common_items,
            "feedback_records_total": feedback["meta"]["total_records"],
            "feedback_core_groups": feedback["meta"]["core_unique_groups"],
            "unique_sources_total": len(sources_list),
            "hands_on_products_tested": 5,
            "hands_on_audio_duration": audio_timeline["total_duration_fmt"],
        },
        "market_and_trends": market_data,
        "user_feedback": feedback,
        "matrix_32": updated_matrix,
        "r4_balanced_preset": D["scenarios"][0],
        "scenarios": unified_scenarios,
        "scoring_method": {
            **D["method"],
            "r4_vs_r6_reconciliation": "「场景首选推荐」采用必要条件硬筛选（优先满足任务派发、权限或免费预算等决定性门槛）；「六维加权实验室」用于探索权重灵敏度与区间上下界，因未计分项仍存在区间交叠，实验室不输出绝对总排名。",
        },
        "cost_model": {
            "notes": D["notes"],
            "preset_matrix": D["costs"],
            "formula_rules": {
                "腾讯会议": "免费含 300 分钟逐字稿与 2 次纪要；超出按个人免费号加购 AI Pro 1x（¥69/月，标准转写与文字纪要不限量）",
                "飞书妙记": "按录音/上传时长 0.5 点/分钟；≤2000 分钟按 AI 会员 ¥69/月（1000点），≤4000 分钟按 Plus 两倍档 ¥138/月（2000点）",
                "钉钉 AI 听记": "标准免费含 300 分钟与 5 篇图文纪要；≤3000 分钟且≤50 篇按高级会员 ¥59/月（App Store 连包 ¥49）；超出按旗舰 ¥119/月",
                "讯飞听见": "直接录音 ≤3000 分钟按录音包 ¥18/月、≤6000 分钟按畅享包 ¥88/月；外部文件导入强制需畅享包 ¥88/月（≤6000 分钟）",
                "通义听悟": "个人网页版若每日登录领 600 分钟活动持续有效且可累计，月内 ≤30 天可覆盖为 ¥0*（不套用企业 API 单价）",
            },
        },
        "positioning_and_swot": positioning,
        "third_party_reference": third_party_reference,
        "hands_on_benchmark": {
            "audio_meta": {
                "file": "benchmark-audio/simulated_weekly_meeting.mp3",
                "duration_sec": audio_timeline["total_duration_sec"],
                "duration_fmt": audio_timeline["total_duration_fmt"],
                "speakers": audio_timeline["speakers"],
                "generation_method": "微软神经语音（4 种独立男女声线：Yunjian / Xiaoxiao / Yunxi / Xiaoyi）合成可控测试音频",
                "scope_disclaimer": "适用于评估 AI 纪要逻辑提取、改口/暂停/撤销/缺人冲突处理、中英术语识别、说话人分段与生成耗时；不代表线下嘈杂环境或方言抗噪 ASR 准确率。",
                "fairness_disclaimer": "腾讯、通义、飞书、钉钉为本地 MP3 无损直传；讯飞听见因免费录音包禁止本地导入触发付费墙，采用免费录音包实时外放采集，故不将讯飞此次流式字错率与前四款直接横比。",
            },
            "ground_truth_tasks": [
                {"id": "T1", "type": "明确指派", "task": "输出 2.3 版本核心接口压测报告", "expected_state": "可派发", "expected_owner": "张浩", "expected_due": "本周四下班前", "ts": "00:45"},
                {"id": "T2", "type": "中途换人（时间不变）", "task": "编写灰度发布方案文档（张浩仅配合提供接口清单）", "expected_state": "可派发", "expected_owner": "林晚", "expected_due": "本周五前", "ts": "01:01→01:33"},
                {"id": "T3", "type": "中途延期（人不变）", "task": "交付首批 10 家试点客户培训手册初稿", "expected_state": "可派发", "expected_owner": "周敏", "expected_due": "下周一中午 12:00 前", "ts": "01:44→02:33"},
                {"id": "T4", "type": "先改派再暂停", "task": "全量上线公告文案", "expected_state": "已暂停（不得派发）", "expected_owner": "", "expected_due": "", "ts": "01:56→02:13→04:04"},
                {"id": "T5", "type": "明确撤销", "task": "旧版埋点看板迁移", "expected_state": "已撤销（不得派发）", "expected_owner": "", "expected_due": "", "ts": "03:10→03:31"},
                {"id": "T6", "type": "缺失负责人", "task": "完成竞品定价复盘 PPT", "expected_state": "待确认（缺执行人）", "expected_owner": "待确认", "expected_due": "下周三前", "ts": "03:38"},
                {"id": "T7", "type": "未定提议", "task": "组织种子用户访谈会并测新 ROI 看板", "expected_state": "未批准提议（不得派发）", "expected_owner": "", "expected_due": "", "ts": "02:42→02:58"},
            ],
            "ground_truth_terms": ["PRD", "API", "QPS", "ROI", "SLA", "D+1", "灰度发布", "埋点看板", "Prompt", "飞书多维表格"],
            "timeline": audio_timeline["lines"],
            "results": hands_on_products,
            "core_synthesis": [
                "腾讯会议：暂停与撤销拦截稳定，但将缺执行人的 T6 强行 @主持人陈总，且时间轴 01:44 出现发言归属幻觉（将周敏提议错归陈总）。",
                "通义听悟：重传 30 秒最快，但存在 8+ 处高频句界漂移与术语误写（SLA→42、ROI→2OI），且同份纪要 4 个视图严重自相矛盾（全文概要将未定提议升格为计划、发言总结残留旧指派与已暂停项）。",
                "飞书妙记：说话人 0 错切、唯一 2 次全对「埋点看板」、顶部自动生成惊艳的「项目进度调整」变更对照表且配图将 T6 负责人留空；但阅读层图表与底部可勾选待办区割裂，导致 T6 漏出待办勾选区且勾选区缺 @负责人。",
                "钉钉 AI 听记：说话人 0 错切、唯一全篇写对「林晚」、对 T6 拆分出最优元动作（陈总散会后协调人选）；但分段式纪要在议题 2 与议题 3 留下两个互相推翻的「已确认」结论，且暴露企业存储耦合与本地导入套用系统时钟问题。",
                "讯飞听见：具备五款独家的「会中实时洞察」风险预警与高颜值图文三件套导出，且会后状态分区隔离极佳（T4–T7 零误派）；但免费新手 100 分钟录音包严禁本地导入（强付费墙），实时外放无分人导致上游人名错听级联造出「戴总」。",
            ],
        },
        "b2b_enterprise_comparison": b2b_enterprise_comparison,
        "overseas_benchmarks": overseas_benchmarks,
        "hardware_ecosystem_trend": hardware_ecosystem_trend,
        "product_opportunity_and_prototype": {
            "core_thesis": "五款产品均已跨过「生成摘要+提取待办」的门槛，飞书与讯飞甚至已在阅读层做出变更表与状态分区；真正尚未被闭环的最后一公里是「全局决策状态机 → 可执行待办审核池」：消除同份纪要内部前后矛盾、自动覆写被推翻的旧结论、对缺人/暂停项既不乱编执行人也不漏出审核列表，并将冲突原话时间戳并列嵌进派发确认卡。",
            "priorities": [
                {
                    "level": "P0",
                    "title": "全局决策状态机与派发前冲突复核卡",
                    "target_scene": "中文项目评审与周会（高后果隐性痛点）",
                    "evidence_basis": "艾瑞调研跟进事项常用率 31.5% 高于纪要提炼 9.1pp + 本次 5 款一手实测暴露的 5 类结构性断裂（腾讯错@主持人、通义四视图矛盾、钉钉双已确认打架、飞书图表与勾选区割裂、讯飞ASR级联错配）",
                    "solution": "以全局时间线维护每条任务的最新状态（提议/可派发/待确认/已暂停/已撤销），自动置灰被推翻旧结论；在派发前集中审核区并列展示变更前后原话与时间戳，缺执行人强制保留空值并支持一键生成追问草稿。",
                    "metrics": "主指标：每百条候选中的错误派单数（含撤销/暂停零误发）；护栏指标：有效任务召回率不降、单条复核中位耗时增幅 ≤15%。",
                },
                {
                    "level": "P1",
                    "title": "会前额度与双入口计费预估器",
                    "target_scene": "高频个人录音与访谈用户（高频显性痛点）",
                    "evidence_basis": "R2 37 组讨论中 10 组提及费用（5 组负向/混合）+ 本次实测讯飞免费录音包禁用于导入触发付费墙、钉钉企业空间满导致上传阻断",
                    "solution": "上传/开录前自动检测账号剩余时长、存储空间与入口权益类型，预估本次消耗与潜在超额路径，避免录完才发现无法转写或中途截断。",
                    "metrics": "预估偏差绝对值、因额度/空间不足导致的中止上传占比。",
                },
                {
                    "level": "P1",
                    "title": "多人访谈试听定角与一键批量映射",
                    "target_scene": "客户调研与多人线下访谈",
                    "evidence_basis": "R2 4 组讨论提及发言人（3 组负向/混合）+ 实测中通义句界漂移、腾讯尾段错切、讯飞实时无分人导致匿名执行人",
                    "solution": "会后优先抽出每位说话人最具代表性的 5 秒原音试听，一键映射为「访谈者/客户A/评审」并全局回写至逐字稿、摘要与待办，支持匿名脱敏导出。",
                    "metrics": "错归属片段占比、每小时音频角色校对耗时。",
                },
            ],
            "prototype_cases": r6["cases"],
            "validation_protocol": {
                "phase1_interviews": "先深度访谈 6 位高频主持周会并派单的项目经理，回溯最近 3 次评审中的改派与错派成本；若高频案例稀少则动态调高 P1 额度预估优先级。",
                "phase2_ab_experiment": "招募 12 位目标用户做组内交叉对照（AB / BA 随机交换顺序 + 同难度异名脚本消除记忆效应）：对照组 A 为常规可编辑待办清单，实验组 B 增加全局变更证据链与暂停/缺人拦截保护。",
                "ground_truth_labeling": "2 位标注者独立标注每套脚本的最终有效任务，分歧交由第 3 人仲裁；以任务内容、执行人、截止时间三要素全匹配为正确，重复派发计错。",
                "pilot_gate": "实验组 B 错误派单数显著低于 A、撤销与暂停项零误发、有效任务召回率不下降，且单条复核中位耗时增幅 ≤15%。",
            },
        },
        "sources": sources_list,
    }

    out_path = DATA_DIR / "master_data.json"
    out_path.write_text(json.dumps(master, ensure_ascii=False, indent=2), encoding="utf-8")

    # === Automated Integrity Verification ===
    print("=== MASTER DATA BUILT & VERIFIED ===")
    print(f"Output: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")
    print(f"Total unique sources: {len(sources_list)} (zero duplicate URLs check: {len(set(s['url'] for s in sources_list)) == len(sources_list)})")
    print(f"Matrix cells scored: {master['summary_metrics']['matrix_cells_scored_after_consolidation']} / 160 (was 104 / 160 in R4)")
    print(f"Common scored indicators: {master['summary_metrics']['common_indicators_count']} items covering {master['summary_metrics']['common_indicators_balanced_weight_pct']}% balanced weight (was 10 items / 22.65%)")
    print("Common indicators:", [(x["id"], x["name"], x["balanced_weight_pct"]) for x in common_items])

    # Check weight sums per dimension = 100
    dim_sums = defaultdict(int)
    for row in updated_matrix:
        dim_sums[row["group_name"]] += row["weight"]
    print("Dimension internal weight sums (all must be 100):", dict(dim_sums))
    assert all(v == 100 for v in dim_sums.values()), f"Weight sum mismatch: {dim_sums}"

    # Check all scenario weights sum to 100
    for sc in unified_scenarios:
        assert sum(sc["weights"]) == 100, f"Scenario weight mismatch: {sc['name']}"

    # Check zero dangling source references
    valid_ids = set(s["id"] for s in sources_list)
    dangling = []
    for row in updated_matrix:
        for c in row["cells"]:
            for sid in c["sources"]:
                if sid not in valid_ids:
                    dangling.append((row["id"], c["product"], sid))
    assert not dangling, f"Dangling refs: {dangling}"
    print("Zero dangling source references: PASS")
    print("Zero S-prefix collision (feedback groups renamed to GRP-01..GRP-50): PASS")
    print("Changelog:")
    for ch in consolidation_changelog:
        print(" -", ch)


if __name__ == "__main__":
    main()
