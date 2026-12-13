import asyncio
import json
import subprocess
import tempfile
from pathlib import Path
import edge_tts
import imageio_ffmpeg

VOICES = {
    "陈总监": ("zh-CN-YunjianNeural", "+0%", "-2Hz"),
    "林晚": ("zh-CN-XiaoxiaoNeural", "+2%", "+0Hz"),
    "张浩": ("zh-CN-YunxiNeural", "+3%", "+0Hz"),
    "周敏": ("zh-CN-XiaoyiNeural", "+2%", "+0Hz"),
}

# (speaker, pause_after_ms, text)
LINES = [
    ("陈总监", 450, "大家下午好，今天是智汇助手 2.3 版本项目周会，一共四个人参会，我、林晚、张浩和周敏。时间紧，我们直接过一遍本周的上线节奏和待办事项。"),
    ("林晚", 220, "好的陈总。我先同步一下需求进度，2.3 版本的 PRD 昨天已经终审通过，Prompt 模板优化也合进测试分支了。按原计划，我们想这周三全量开放给所有客户。"),
    ("张浩", 380, "等等，周三全量开放风险有点大。后端核心 API 在高并发下的 QPS 压测还没完全跑完，而且要保证百分之九十九点九的 SLA，我建议先把压测做完再放量。"),
    ("陈总监", 300, "有道理，稳妥第一。那定一下第一件事：张浩，你负责输出一份 2.3 版本核心接口压测报告，本周四下班前发到项目群里，没问题吧？"),
    ("张浩", 450, "没问题，周四下班前一定发出来。"),
    ("陈总监", 350, "好。既然不急着全量，那我们就走灰度发布。第二件事，灰度发布方案文档谁来写？张浩你先牵头，本周五之前整理完行吗？"),
    ("张浩", 200, "陈总，我周四赶压测，周五还要盯测试环境部署，方案文档可能真写不完。"),
    ("林晚", 350, "陈总，要不灰度发布方案文档改成我来写吧，张浩只需要把关键接口清单发我就行，我本周五前把完整方案交出来。"),
    ("陈总监", 500, "行，那就敲定了。灰度发布方案文档改由林晚负责，截止时间不变，还是本周五前，张浩只配合提供接口清单。"),
    ("周敏", 350, "那运营这边我同步一下，首批 10 家试点客户已经拉进沟通群了。试点客户培训手册初稿，我原计划本周五交给大家评审。"),
    ("陈总监", 250, "可以。还有全量上线公告文案，先让张浩按技术亮点起个草稿，也是本周五交。"),
    ("林晚", 300, "陈总，公告文案偏对外宣传，我觉得周敏写更合适，要不改成周敏下周一交，我来帮她评审？"),
    ("陈总监", 420, "好，那公告文案改给周敏下周一交，林晚负责评审。"),
    ("周敏", 320, "陈总，我刚看了一眼排期，我这周五全天有两场客户回访，试点客户培训手册初稿周五肯定赶不完，能不能延期到下周一中午十二点前交？"),
    ("陈总监", 280, "行，试点客户培训手册初稿同意延期，改到下周一中午十二点前，还是周敏你负责。"),
    ("周敏", 400, "收到，周一中午前准时同步到飞书多维表格里。对了，我顺便提个想法，要不让林晚下周二组织一场种子用户访谈会，顺便看看大家对新 ROI 看板和 D 加 1 留存数据的反馈？"),
    ("陈总监", 350, "这个提议挺好，但下周大家排期都太满了，先记在备忘里，先不定下来，等周五复盘完看研发和产品资源再决定做不做。"),
    ("林晚", 280, "明白，那我先不排这个访谈。另外还有一个历史项要确认，上个月排的旧版埋点看板迁移，原本写的是下周二由张浩完成，这次还要继续做吗？"),
    ("张浩", 260, "那个不用了，数据团队昨天已经正式下线旧看板，所有指标都切到新系统了，没必要迁移。"),
    ("陈总监", 480, "那就直接撤销吧，旧版埋点看板迁移这项任务取消，不用做了。"),
    ("陈总监", 450, "另外新增一项必须做的事，下周三之前要完成一份竞品定价复盘 PPT，给老板看。但运营组实习生刚入职，市场部又在出差，现在人选还没定，散会后我单独协调负责人，你们先记住这个截止时间就行。"),
    ("周敏", 240, "好的。那陈总，我们前面说好的全量上线公告文案，我还是下周一交吗？"),
    ("陈总监", 350, "哎，幸亏你提醒我！刚才一聊我都差点忘了，法务合规审批还没走完，而且我们这周决定只开放给 10 家试点客户，根本不发全量公告。所以全量上线公告文案先暂停，先别派单给张浩也别派给周敏，等下周试点数据出来，听我通知再启动。"),
    ("周敏", 280, "明白，那我就先把全量公告放一放，专心做培训手册。"),
    ("林晚", 260, "好的，那今天关键变化我都记下来了，散会后我核对一下纪要再同步大家。"),
    ("陈总监", 500, "行，今天就到这里，大家辛苦，散会。"),
]


async def synth_all(tmp_dir: Path):
    clips = []
    for idx, (speaker, pause_ms, text) in enumerate(LINES, 1):
        voice, rate, pitch = VOICES[speaker]
        out_mp3 = tmp_dir / f"line_{idx:02d}.mp3"
        comm = edge_tts.Communicate(text, voice=voice, rate=rate, pitch=pitch)
        await comm.save(str(out_mp3))
        clips.append((idx, speaker, pause_ms, text, out_mp3))
        print(f"Synthesized {idx:02d}/{len(LINES)}: {speaker}")
    return clips


def get_duration(ffmpeg_exe: str, path: Path) -> float:
    # Use ffmpeg -i to parse duration
    res = subprocess.run(
        [ffmpeg_exe, "-i", str(path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    import re
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", res.stderr)
    if not m:
        return 0.0
    h, mn, s = int(m.group(1)), int(m.group(2)), float(m.group(3))
    return h * 3600 + mn * 60 + s


def fmt_ts(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


def main():
    out_dir = Path(__file__).resolve().parent
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        clips = asyncio.run(synth_all(tmp))

        # Build filter_complex to normalize each clip to 24kHz mono wav, append silence, and concat
        # Also record accurate timestamps
        wav_list = []
        timeline = []
        cur_t = 0.0
        for idx, speaker, pause_ms, text, mp3_path in clips:
            dur = get_duration(ffmpeg_exe, mp3_path)
            start_t = cur_t
            end_t = cur_t + dur
            timeline.append({
                "index": idx,
                "speaker": speaker,
                "start_sec": round(start_t, 2),
                "end_sec": round(end_t, 2),
                "timestamp": fmt_ts(start_t),
                "text": text,
            })
            # Convert clip + trailing silence into uniform wav
            seg_wav = tmp / f"seg_{idx:02d}.wav"
            pad_sec = pause_ms / 1000.0
            subprocess.run(
                [
                    ffmpeg_exe, "-y", "-i", str(mp3_path),
                    "-af", f"apad=pad_dur={pad_sec}",
                    "-ar", "24000", "-ac", "1",
                    str(seg_wav),
                ],
                check=True,
                capture_output=True,
            )
            wav_list.append(seg_wav)
            cur_t = end_t + pad_sec

        concat_txt = tmp / "concat.txt"
        concat_txt.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in wav_list),
            encoding="utf-8",
        )

        out_mp3 = out_dir / "simulated_weekly_meeting.mp3"
        out_wav = out_dir / "simulated_weekly_meeting.wav"

        subprocess.run(
            [
                ffmpeg_exe, "-y", "-f", "concat", "-safe", "0",
                "-i", str(concat_txt),
                "-ar", "24000", "-ac", "1",
                str(out_wav),
            ],
            check=True,
            capture_output=True,
        )
        subprocess.run(
            [
                ffmpeg_exe, "-y", "-i", str(out_wav),
                "-c:a", "libmp3lame", "-b:a", "128k",
                str(out_mp3),
            ],
            check=True,
            capture_output=True,
        )

        # Save exact timeline JSON
        meta = {
            "total_duration_sec": round(cur_t, 2),
            "total_duration_fmt": fmt_ts(cur_t),
            "speakers": list(VOICES.keys()),
            "lines": timeline,
        }
        (out_dir / "timeline.json").write_text(
            json.dumps(meta, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(f"DONE! Total duration: {fmt_ts(cur_t)} ({cur_t:.1f}s)")
        print(f"MP3: {out_mp3} ({out_mp3.stat().st_size / 1024:.1f} KB)")
        print(f"WAV: {out_wav} ({out_wav.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
