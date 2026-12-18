#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Krillion Vietnam Data Pipeline & Matcher (v2 - Fast Batch vi.wikipedia.org + Wikidata)
--------------------------------------------------------------------------------------
Công cụ Python mở rộng bộ dữ liệu Krillion phiên bản Việt Nam trên máy cá nhân:
1. Kéo nhanh theo lô từ Wikipedia Tiếng Việt (MediaWiki API + prop=pageviews 60 ngày, 50 bài/request)
   với 28 danh mục chủ đề Việt Nam đã được kiểm chứng tồn tại trên vi.wikipedia.org.
2. Kéo dữ liệu cấu trúc từ Wikidata SPARQL Endpoint + Wikimedia REST Pageviews API.
3. Tự động làm sạch tiêu đề, tạo aliases không dấu và phân tầng 6 bậc điểm chuẩn Krillion.
4. Bộ chuẩn hóa tiếng Việt (`normalize_vi`, `match_player_answer`) dùng trực tiếp trong game.

Cài đặt:
    pip install requests

Cách chạy trên máy cá nhân:
    python3 tools/krillion_vn_viwiki.py --fetch-viwiki --contact ban@email.com --out expanded_viwiki_prompts.json
    node tools/build_vn_dives.mjs data-src/krillion_vn_dives.json expanded_viwiki_prompts.json

Ghi chú bản 7 (Claude): file này là bản v2 Gemini gửi trong krillion_vn_dataset_v5.zip, chỉ sửa tên lệnh, thêm --contact
(Wikimedia yêu cầu User-Agent có thông tin liên lạc). Bản này chỉ có --fetch-viwiki; đường Wikidata nằm ở
tools/krillion_vn_pipeline.py (bản 5). Chưa chạy thử: máy làm bản 7 không chạy code lấy dữ liệu từ zip.
Phải chạy build_vn_dives.mjs với CẢ HAI file như trên, vì lệnh đó viết lại bank_vi_gemini.js từ các file được đưa vào.
"""

import argparse
import json
import math
import re
import time
import unicodedata
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Set, Tuple

TIER_ORDER = [
    "Plankton",
    "Too Clever",
    "Schooler",
    "Rare",
    "Deep Cut",
    "One in a Krillion",
]
TIER_POINTS = {
    "Plankton": 10,
    "Too Clever": 15,
    "Schooler": 30,
    "Rare": 60,
    "Deep Cut": 85,
    "One in a Krillion": 100,
}

USER_AGENT = "PaperRingVNDataBuilder/2.0 (contact: {contact})"
VIWIKI_API = "https://vi.wikipedia.org/w/api.php"

META_PREFIXES = (
    "danh sách ", "danh mục ", "lịch sử ", "bản mẫu:", "thể loại:",
    "cổng thông tin:", "sơ khai ", "tổng quan ", "hiệp hội ", "liên đoàn ",
    "giải thưởng ", "cuộc thi ", "hội nghị ", "ngành ", "nền ",
)


# =============================================================================
# 1. BỘ CHUẨN HÓA & SO KHỚP TIẾNG VIỆT (Dùng trực tiếp cho Game Engine)
# =============================================================================

def normalize_vi(text: str) -> str:
    if not text:
        return ""
    s = text.strip().lower()
    s = s.replace("đ", "d").replace("Đ", "d")
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def expand_aliases(canonical: str, explicit_aliases: Optional[List[str]] = None) -> List[str]:
    candidates = [canonical] + list(explicit_aliases or [])
    m = re.match(r"^(.*?)\s*\((.*?)\)\s*$", canonical)
    if m:
        base, inner = m.group(1).strip(), m.group(2).strip()
        if base:
            candidates.append(base)
        for part in re.split(r"\s*/\s*", inner):
            if part and len(part) >= 2:
                candidates.append(part.strip())
    seen, out = set(), []
    for c in candidates:
        nc = normalize_vi(c)
        if nc and nc not in seen:
            seen.add(nc)
            out.append(nc)
    return out


def build_answer_lookup(prompt_obj: Dict) -> Dict[str, Dict]:
    lookup = {}
    for ans in prompt_obj.get("answers", []):
        keys = [ans["canonical"]] + ans.get("aliases", [])
        for k in keys:
            nk = normalize_vi(k)
            if nk and nk not in lookup:
                lookup[nk] = ans
    return lookup


def match_player_answer(user_input: str, prompt_obj: Dict) -> Optional[Dict]:
    nk = normalize_vi(user_input)
    if not nk:
        return None
    return build_answer_lookup(prompt_obj).get(nk)


# =============================================================================
# 2. DANH MỤC VI.WIKIPEDIA.ORG ĐÃ KIỂM CHỨNG (Batch API + Pageviews 60 ngày)
# =============================================================================

VIWIKI_CATEGORIES = [
    ("vn_wiki_001", "Nghệ thuật Việt Nam", "Kể tên một họa sĩ nổi tiếng của Việt Nam", "Thể loại:Họa sĩ Việt Nam", True, 6, 160),
    ("vn_wiki_002", "Nghệ thuật & Kiến trúc", "Kể tên một kiến trúc sư nổi tiếng của Việt Nam", "Thể loại:Kiến trúc sư Việt Nam", False, 0, 50),
    ("vn_wiki_003", "Lịch sử Việt Nam", "Kể tên một vị Trạng nguyên trong lịch sử khoa cử Việt Nam", "Thể loại:Trạng nguyên Việt Nam", False, 0, 60),
    ("vn_wiki_004", "Lịch sử Việt Nam", "Kể tên một Hoàng hậu hoặc Thái hậu trong lịch sử Việt Nam", "Thể loại:Hoàng hậu Việt Nam", True, 9, 100),
    ("vn_wiki_005", "Văn hóa & Đời sống", "Kể tên một Hoa hậu hoặc Á hậu nổi tiếng của Việt Nam", "Thể loại:Hoa hậu Việt Nam", True, 4, 100),
    ("vn_wiki_006", "Văn học Việt Nam", "Kể tên một nhà thơ của Việt Nam", "Thể loại:Nhà thơ Việt Nam", True, 8, 260),
    ("vn_wiki_007", "Văn học Việt Nam", "Kể tên một cuốn tiểu thuyết của tác giả Việt Nam", "Thể loại:Tiểu thuyết Việt Nam", False, 0, 80),
    ("vn_wiki_008", "Âm nhạc Việt Nam", "Kể tên một bài hát tiếng Việt (mọi thể loại và thời kỳ)", "Thể loại:Bài hát Việt Nam", True, 12, 300),
    ("vn_wiki_009", "Địa lý & Hạ tầng", "Kể tên một nhà máy thủy điện tại Việt Nam", "Thể loại:Nhà máy thủy điện Việt Nam", False, 0, 220),
    ("vn_wiki_010", "Địa lý & Hạ tầng", "Kể tên một tuyến đường cao tốc tại Việt Nam", "Thể loại:Đường cao tốc Việt Nam", False, 0, 90),
    ("vn_wiki_011", "Địa lý & Hành chính", "Kể tên một quận nội thành tại Việt Nam (trước sắp xếp 2025)", "Thể loại:Quận Việt Nam", False, 0, 70),
    ("vn_wiki_012", "Địa lý & Hành chính", "Kể tên một thị xã tại Việt Nam (trước sắp xếp 2025)", "Thể loại:Thị xã Việt Nam", False, 0, 70),
    ("vn_wiki_013", "Địa lý & Hành chính", "Kể tên một huyện tại Việt Nam (trước sắp xếp 2025)", "Thể loại:Huyện Việt Nam", False, 0, 350),
    ("vn_wiki_014", "Địa lý & Đô thị", "Kể tên một con đường hoặc tuyến phố nổi tiếng tại Hà Nội", "Thể loại:Đường phố Hà Nội", False, 0, 80),
    ("vn_wiki_015", "Địa lý & Đô thị", "Kể tên một con đường nổi tiếng tại TP. Hồ Chí Minh", "Thể loại:Đường phố Thành phố Hồ Chí Minh", False, 0, 60),
    ("vn_wiki_016", "Văn hóa & Kiến trúc", "Kể tên một bảo tàng tại Việt Nam", "Thể loại:Bảo tàng tại Việt Nam", True, 5, 100),
    ("vn_wiki_017", "Văn hóa & Tín ngưỡng", "Kể tên một ngôi đền nổi tiếng tại Việt Nam", "Thể loại:Đền tại Việt Nam", True, 6, 120),
    ("vn_wiki_018", "Thiên nhiên Việt Nam", "Kể tên một khu bảo tồn thiên nhiên tại Việt Nam", "Thể loại:Khu bảo tồn thiên nhiên Việt Nam", False, 0, 50),
    ("vn_wiki_019", "Địa lý & Thiên nhiên", "Kể tên một vịnh biển của Việt Nam", "Thể loại:Vịnh Việt Nam", False, 0, 40),
    ("vn_wiki_020", "Ẩm thực Việt Nam", "Kể tên một món ăn hoặc đặc sản trong kho tàng ẩm thực Việt Nam", "Thể loại:Ẩm thực Việt Nam", True, 10, 320),
    ("vn_wiki_021", "Ẩm thực Việt Nam", "Kể tên một đặc sản địa phương các tỉnh thành Việt Nam", "Thể loại:Đặc sản Việt Nam", True, 20, 260),
    ("vn_wiki_022", "Thể thao Việt Nam", "Kể tên một môn phái hoặc dòng võ thuật tại Việt Nam", "Thể loại:Võ thuật Việt Nam", True, 4, 60),
    ("vn_wiki_023", "Lịch sử Việt Nam", "Kể tên một vị tướng lĩnh trong Quân đội nhân dân Việt Nam", "Thể loại:Tướng lĩnh Quân đội nhân dân Việt Nam", True, 10, 240),
    ("vn_wiki_024", "Điện ảnh & Truyền hình", "Kể tên một bộ phim Việt Nam", "Thể loại:Phim Việt Nam", True, 7, 260),
    ("vn_wiki_025", "Khoa học & Giáo dục", "Kể tên một nhà khoa học của Việt Nam", "Thể loại:Nhà khoa học Việt Nam", True, 14, 220),
    ("vn_wiki_026", "Văn hóa & Đời sống", "Kể tên một công viên tại Việt Nam", "Thể loại:Công viên Việt Nam", True, 5, 60),
    ("vn_wiki_027", "Thể thao Việt Nam", "Kể tên một vận động viên thể thao Việt Nam", "Thể loại:Vận động viên Việt Nam", True, 10, 220),
    ("vn_wiki_028", "Lịch sử & Văn hóa", "Kể tên một làng nghề truyền thống của Việt Nam", "Thể loại:Làng nghề truyền thống Việt Nam", False, 0, 50),
]


def _clean_title(title: str) -> str:
    return re.sub(r"\s*\([^)]*\)\s*$", "", title).strip()


def _is_valid_title(title: str) -> bool:
    low = title.lower().strip()
    if len(low) < 2 or len(low) > 65 or ":" in title:
        return False
    if any(low.startswith(p) for p in META_PREFIXES):
        return False
    if re.match(r"^(năm |thế kỷ |thập niên |\d{4})", low):
        return False
    return True


def fetch_viwiki_category(
    sess,
    category: str,
    include_subcats: bool = False,
    max_subcats: int = 10,
    max_pages: int = 300,
) -> List[str]:
    titles: List[str] = []
    seen: Set[str] = set()

    def _pull(cat_title: str, cmtype: str, limit: int) -> List[str]:
        out, cont = [], None
        while len(out) < limit:
            params = {
                "action": "query",
                "format": "json",
                "list": "categorymembers",
                "cmtitle": cat_title,
                "cmtype": cmtype,
                "cmlimit": min(500, limit - len(out)),
            }
            if cont:
                params["cmcontinue"] = cont
            r = sess.get(VIWIKI_API, params=params, timeout=20)
            r.raise_for_status()
            data = r.json()
            for m in data.get("query", {}).get("categorymembers", []):
                out.append(m["title"])
            cont = data.get("continue", {}).get("cmcontinue")
            if not cont:
                break
        return out

    for t in _pull(category, "page", max_pages):
        if t not in seen and _is_valid_title(t):
            seen.add(t)
            titles.append(t)

    if include_subcats and len(titles) < max_pages:
        for sc in _pull(category, "subcat", max_subcats):
            if len(titles) >= max_pages:
                break
            if any(w in sc.lower() for w in ("sơ khai", "danh sách", "bản mẫu", "hình ảnh")):
                continue
            for t in _pull(sc, "page", max_pages - len(titles)):
                if t not in seen and _is_valid_title(t):
                    seen.add(t)
                    titles.append(t)
    return titles[:max_pages]


def fetch_batch_pageviews_60d(sess, titles: List[str]) -> Dict[str, int]:
    views_map: Dict[str, int] = {}
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        r = sess.get(VIWIKI_API, params={
            "action": "query",
            "format": "json",
            "prop": "pageviews",
            "pvipdays": 60,
            "titles": "|".join(batch),
        }, timeout=25)
        r.raise_for_status()
        for _, info in r.json().get("query", {}).get("pages", {}).items():
            t = info.get("title")
            pv = info.get("pageviews") or {}
            if t:
                views_map[t] = sum(v for v in pv.values() if isinstance(v, int))
        time.sleep(0.05)
    return views_map


def assign_krillion_tiers(scored_items: List[Tuple[str, int]]) -> List[Dict]:
    if not scored_items:
        return []
    ordered = sorted(scored_items, key=lambda x: x[1], reverse=True)
    n = len(ordered)
    krillion_count = 2 if n >= 30 else 1
    answers = []
    for idx, (label, views) in enumerate(ordered):
        pct = idx / max(1, n - 1) if n > 1 else 0.0
        if idx >= n - krillion_count:
            tier = "One in a Krillion"
        elif pct < 0.08:
            tier = "Plankton"
        elif pct < 0.15:
            tier = "Too Clever"
        elif pct < 0.40:
            tier = "Schooler"
        elif pct < 0.72:
            tier = "Rare"
        else:
            tier = "Deep Cut"
        answers.append({
            "canonical": label,
            "aliases": expand_aliases(label),
            "tier": tier,
            "points": TIER_POINTS[tier],
            "viwiki_views_60d": views,
        })
    return answers


CONTACT = ""


def build_from_viwiki(out_path: str):
    import requests
    sess = requests.Session()
    sess.headers.update({"User-Agent": USER_AGENT.format(contact=CONTACT)})

    prompts = []
    for pid, category, prompt_text, cat_title, inc_sub, max_sub, max_p in VIWIKI_CATEGORIES:
        print(f"[+] Fetching {pid}: {cat_title}...")
        titles = fetch_viwiki_category(sess, cat_title, inc_sub, max_sub, max_p)
        views_map = fetch_batch_pageviews_60d(sess, titles)

        dedup: Dict[str, Tuple[str, int]] = {}
        for t in titles:
            v = views_map.get(t, 0)
            if v < 10:
                continue
            clean = _clean_title(t)
            if not _is_valid_title(clean):
                continue
            nk = normalize_vi(clean)
            if nk and (nk not in dedup or v > dedup[nk][1]):
                dedup[nk] = (clean, v)

        answers = assign_krillion_tiers(list(dedup.values()))
        if len(answers) < 10:
            continue
        answers.sort(key=lambda x: (x["points"], x["canonical"]))
        prompts.append({
            "id": pid,
            "category": category,
            "prompt": prompt_text,
            "qualifiers": f"Nguồn tự động từ {cat_title} trên vi.wikipedia.org (xếp hạng theo lượt xem 60 ngày)",
            "accepted_answers": len(answers),
            "answers": answers,
        })
        print(f"    -> {len(answers)} answers")

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(prompts, f, ensure_ascii=False, indent=2)
    total = sum(p["accepted_answers"] for p in prompts)
    print(f"[✓] Saved {len(prompts)} prompts ({total:,} answers) to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Krillion VN Data Builder (vi.wikipedia.org Batch API)")
    parser.add_argument("--fetch-viwiki", action="store_true", help="Kéo 28 danh mục chủ đề Việt Nam từ vi.wikipedia.org")
    parser.add_argument("--out", default="expanded_viwiki_prompts.json", help="Đường dẫn file JSON đầu ra")
    parser.add_argument("--contact", default="", help="Email hoặc trang của bạn, gửi kèm User-Agent theo yêu cầu của Wikimedia")
    args = parser.parse_args()
    CONTACT = args.contact
    if args.fetch_viwiki and not CONTACT:
        parser.error("Cần --contact (email hoặc trang của bạn) để Wikimedia biết ai đang gọi API")

    if args.fetch_viwiki:
        build_from_viwiki(args.out)
    else:
        sample_prompt = {
            "answers": [
                {"canonical": "Bún bò Huế", "aliases": ["bun bo"], "tier": "Plankton", "points": 10},
                {"canonical": "Bún song thằn", "aliases": ["bun song than"], "tier": "One in a Krillion", "points": 100},
            ]
        }
        for test in ["BUN BO HUE", "bún bò", "bun song than", "Bún   Song   Thằn!"]:
            print(f"Input: {test!r:20} -> Match: {match_player_answer(test, sample_prompt)}")