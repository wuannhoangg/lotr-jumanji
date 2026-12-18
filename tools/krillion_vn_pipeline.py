#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Krillion Vietnam Data Pipeline & Matcher
----------------------------------------
Công cụ Python mở rộng bộ dữ liệu Krillion phiên bản Việt Nam tự động bằng:
1. Wikidata SPARQL Endpoint (lấy tập đáp án đóng chuẩn hóa theo chủ đề VN)
2. Wikimedia REST Pageviews API cho vi.wikipedia.org (đo mức độ phổ biến 12 tháng làm proxy cho Familiarity)
3. Phân tầng tự động 6 bậc điểm chuẩn Krillion (Plankton -> One in a Krillion)
4. Bộ chuẩn hóa tiếng Việt (Vietnamese Normalization & Alias Matcher) dùng trực tiếp trong backend/frontend game.

Yêu cầu cài đặt khi chạy trên máy cá nhân có Internet:
    pip install requests

Cách chạy:
    python3 krillion_vn_pipeline.py --fetch-sample --out expanded_vn_prompts.json
    python3 krillion_vn_pipeline.py --fetch-sample --templates vn_universities,vn_singers --contact ban@email --out more.json
Rồi gộp vào game:
    node tools/build_vn_dives.mjs <krillion_vn_dives.json> expanded_vn_prompts.json

Ghi chú (Claude, 17/12/2026): bản gốc do Gemini viết. Đã sửa lỗi bỏ nhầm mọi tên bắt đầu bằng chữ "Q" (Quang Dũng,
Quảng Ninh...), thêm --templates, --contact và 6 chủ đề gen Y/Z. Chưa chạy được phần tải dữ liệu trong môi trường của
Claude vì query.wikidata.org và wikimedia.org bị chặn ở đó; các câu SPARQL mới chưa được thử.
Wikimedia yêu cầu User-Agent có thông tin liên hệ thật: dùng --contact.
"""

import argparse
import json
import math
import re
import time
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

# Bảng điểm chuẩn Krillion (1 điểm = 10 mét, tối đa 7 câu x 100đ = 7.000 mét)
TIER_POINTS = {
    "Plankton": 10,
    "Too Clever": 15,
    "Schooler": 30,
    "Rare": 60,
    "Deep Cut": 85,
    "One in a Krillion": 100,
}

USER_AGENT = "KrillionVNDataBuilder/1.0 (https://github.com/your-org/krillion-vn; contact@example.com)"


# =============================================================================
# 1. BỘ CHUẨN HÓA & SO KHỚP TIẾNG VIỆT (Dùng trực tiếp cho Game Engine)
# =============================================================================

def normalize_vi(text: str) -> str:
    """
    Chuẩn hóa chuỗi tiếng Việt để so khớp khi người chơi gõ gấp trong 25 giây:
    - Chuyển chữ thường
    - Đổi đ/Đ -> d
    - Bỏ dấu thanh và dấu mũ (NFC -> NFD -> strip combining marks)
    - Xóa ký tự đặc biệt, gom khoảng trắng thừa
    """
    if not text:
        return ""
    s = text.strip().lower()
    s = s.replace("đ", "d").replace("Đ", "d")
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def build_answer_lookup(prompt_obj: Dict) -> Dict[str, Dict]:
    """
    Xây bảng tra cứu O(1) từ một prompt trong krillion_vn_dives.json.
    Trả về dict: {normalized_key: answer_object}
    """
    lookup = {}
    for ans in prompt_obj.get("answers", []):
        keys = [ans["canonical"]] + ans.get("aliases", []) + ans.get("normalized_aliases", [])
        for k in keys:
            nk = normalize_vi(k)
            if nk and nk not in lookup:
                lookup[nk] = ans
    return lookup


def match_player_answer(user_input: str, prompt_obj: Dict) -> Optional[Dict]:
    """
    Khớp đáp án người chơi nhập với prompt.
    Trả về object đáp án (canonical, tier, points) hoặc None nếu sai.
    """
    nk = normalize_vi(user_input)
    if not nk:
        return None
    lookup = build_answer_lookup(prompt_obj)
    return lookup.get(nk)


# =============================================================================
# 2. PIPELINE KÉO DỮ LIỆU TỰ ĐỘNG TỪ WIKIDATA + WIKIPEDIA PAGEVIEWS TIẾNG VIỆT
# =============================================================================

WIKIDATA_TEMPLATES = {
    "vn_rivers": {
        "category": "Địa lý & Hành chính",
        "prompt": "Kể tên một dòng sông tại Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31/wdt:P279* wd:Q4022 .
              ?item wdt:P17 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 250
        """,
    },
    "vn_national_parks": {
        "category": "Địa lý & Hành chính",
        "prompt": "Kể tên một Vườn quốc gia tại Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31 wd:Q46169 .
              ?item wdt:P17 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 100
        """,
    },
    "vn_films": {
        "category": "Điện ảnh & Truyền hình",
        "prompt": "Kể tên một bộ phim điện ảnh của Việt Nam",
        "qualifiers": "Phim có bài viết trên Wikipedia tiếng Việt",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31 wd:Q11424 .
              ?item wdt:P495 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 400
        """,
    },
    # --- thêm (Claude): chủ đề gen Y/Z, chưa thử chạy ---
    "vn_universities": {
        "category": "Giáo dục",
        "prompt": "Kể tên một trường đại học hoặc học viện ở Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31/wdt:P279* wd:Q3918 .
              ?item wdt:P17 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 400
        """,
    },
    "vn_singers": {
        "category": "Âm nhạc Việt Nam",
        "prompt": "Kể tên một ca sĩ hoặc rapper Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31 wd:Q5 ;
                    wdt:P27 wd:Q881 ;
                    wdt:P106/wdt:P279* wd:Q177220 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 500
        """,
    },
    "vn_footballers": {
        "category": "Thể thao Việt Nam",
        "prompt": "Kể tên một cầu thủ bóng đá Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31 wd:Q5 ;
                    wdt:P27 wd:Q881 ;
                    wdt:P106 wd:Q937857 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 500
        """,
    },
    "vn_tv_series": {
        "category": "Điện ảnh & Truyền hình",
        "prompt": "Kể tên một bộ phim truyền hình Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31/wdt:P279* wd:Q5398426 .
              ?item wdt:P495 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 400
        """,
    },
    "vn_companies": {
        "category": "Kinh tế & Thương hiệu",
        "prompt": "Kể tên một công ty hoặc thương hiệu Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31/wdt:P279* wd:Q4830453 .
              ?item wdt:P17 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 400
        """,
    },
    "vn_islands": {
        "category": "Địa lý & Thiên nhiên",
        "prompt": "Kể tên một hòn đảo của Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31/wdt:P279* wd:Q23442 .
              ?item wdt:P17 wd:Q881 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 300
        """,
    },
    "vn_writers": {
        "category": "Văn học Việt Nam",
        "prompt": "Kể tên một nhà văn hoặc nhà thơ Việt Nam",
        "qualifiers": "Nguồn tự động từ Wikidata + vi.wikipedia.org",
        "sparql": """
            SELECT DISTINCT ?item ?itemLabel ?article WHERE {
              ?item wdt:P31 wd:Q5 ;
                    wdt:P27 wd:Q881 ;
                    wdt:P106/wdt:P279* wd:Q36180 .
              ?article schema:about ?item ;
                       schema:isPartOf <https://vi.wikipedia.org/> .
              SERVICE wikibase:label { bd:serviceParam wikibase:language "vi". }
            } LIMIT 300
        """,
    },
}


def query_wikidata(sparql: str) -> List[Tuple[str, str]]:
    """Trả về danh sách (label_vi, viwiki_title) từ Wikidata SPARQL."""
    import requests
    from urllib.parse import unquote

    url = "https://query.wikidata.org/sparql"
    headers = {"Accept": "application/sparql-results+json", "User-Agent": USER_AGENT}
    resp = requests.get(url, params={"query": sparql}, headers=headers, timeout=45)
    resp.raise_for_status()
    rows = resp.json()["results"]["bindings"]
    results = []
    seen = set()
    for r in rows:
        label = r["itemLabel"]["value"]
        article_url = r["article"]["value"]
        title = unquote(article_url.split("/wiki/")[-1])
        norm = normalize_vi(label)
        # Nhãn chưa dịch có dạng "Q12345"; bản gốc bỏ mọi tên bắt đầu bằng chữ Q (lỗi).
        if norm and norm not in seen and not re.fullmatch(r"Q\d+", label):
            seen.add(norm)
            results.append((label, title))
    return results


def fetch_viwiki_pageviews(article_title: str, days: int = 365) -> int:
    """Lấy tổng lượt xem bài viết trên vi.wikipedia.org trong N ngày gần nhất."""
    import requests
    from urllib.parse import quote

    end = datetime.now(timezone.utc) - timedelta(days=1)
    start = end - timedelta(days=days)
    encoded_title = quote(article_title, safe="")
    url = (
        "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/"
        f"vi.wikipedia/all-access/user/{encoded_title}/monthly/"
        f"{start.strftime('%Y%m%d')}00/{end.strftime('%Y%m%d')}00"
    )
    headers = {"User-Agent": USER_AGENT}
    try:
        resp = requests.get(url, headers=headers, timeout=15)
        if resp.status_code != 200:
            return 0
        items = resp.json().get("items", [])
        return sum(it.get("views", 0) for it in items)
    except Exception:
        return 0


def assign_krillion_tiers(scored_items: List[Tuple[str, int]]) -> List[Dict]:
    """
    Phân tầng độ hiếm tự động dựa trên phân vị lượt xem (Pageviews Proxy):
    - Top 10%: Plankton (10)
    - 10% - 18%: Too Clever (15)  [Gợi ý sơ bộ — nên duyệt tay để đặt đúng bẫy tâm lý]
    - 18% - 45%: Schooler (30)
    - 45% - 75%: Rare (60)
    - 75% - 97%: Deep Cut (85)
    - Bottom 3% (tối thiểu 1, tối đa 2 mục hợp lệ): One in a Krillion (100)
    """
    if not scored_items:
        return []
    ordered = sorted(scored_items, key=lambda x: x[1], reverse=True)
    n = len(ordered)
    answers = []
    for idx, (label, views) in enumerate(ordered):
        pct = idx / max(1, n - 1) if n > 1 else 0.0
        if idx >= n - min(2, max(1, math.ceil(n * 0.03))):
            tier = "One in a Krillion"
        elif pct < 0.10:
            tier = "Plankton"
        elif pct < 0.18:
            tier = "Too Clever"
        elif pct < 0.45:
            tier = "Schooler"
        elif pct < 0.75:
            tier = "Rare"
        else:
            tier = "Deep Cut"

        answers.append({
            "canonical": label,
            "aliases": [normalize_vi(label)],
            "tier": tier,
            "points": TIER_POINTS[tier],
            "viwiki_views_12m": views,
        })
    return answers


def build_from_wikidata(template_keys: List[str], out_path: str, delay_sec: float = 0.08):
    prompts = []
    for key in template_keys:
        cfg = WIKIDATA_TEMPLATES[key]
        print(f"[+] Querying Wikidata for {key}...")
        items = query_wikidata(cfg["sparql"])
        print(f"    Found {len(items)} viwiki entries. Fetching pageviews...")
        scored = []
        for label, title in items:
            views = fetch_viwiki_pageviews(title)
            scored.append((label, views))
            time.sleep(delay_sec)
        answers = assign_krillion_tiers(scored)
        prompts.append({
            "id": f"auto_{key}",
            "category": cfg["category"],
            "prompt": cfg["prompt"],
            "qualifiers": cfg["qualifiers"],
            "accepted_answers": len(answers),
            "answers": answers,
        })

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(prompts, f, ensure_ascii=False, indent=2)
    print(f"[✓] Saved {len(prompts)} auto-generated prompts to {out_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Krillion VN Wikidata + Pageviews Builder")
    parser.add_argument("--fetch-sample", action="store_true", help="Kéo thử 4 chủ đề mẫu từ Wikidata + viwiki")
    parser.add_argument("--out", default="expanded_vn_prompts.json", help="Đường dẫn file JSON đầu ra")
    parser.add_argument("--templates", default="", help="Danh sách chủ đề, cách nhau dấu phẩy (mặc định: tất cả). Có: " + ", ".join(WIKIDATA_TEMPLATES))
    parser.add_argument("--contact", default="", help="Email hoặc trang liên hệ của bạn để ghi vào User-Agent (Wikimedia yêu cầu)")
    args = parser.parse_args()
    if args.contact:
        USER_AGENT = f"KrillionVNDataBuilder/1.1 ({args.contact})"

    if args.fetch_sample:
        keys = [k.strip() for k in args.templates.split(",") if k.strip()] or list(WIKIDATA_TEMPLATES.keys())
        unknown = [k for k in keys if k not in WIKIDATA_TEMPLATES]
        if unknown:
            raise SystemExit(f"Không có chủ đề: {unknown}")
        build_from_wikidata(keys, args.out)
    else:
        # Demo nhanh bộ so khớp tiếng Việt offline
        sample_prompt = {
            "answers": [
                {"canonical": "Bún bò Huế", "aliases": ["bun bo"], "tier": "Plankton", "points": 10},
                {"canonical": "Bún song thằn", "aliases": ["bun song than"], "tier": "One in a Krillion", "points": 100},
            ]
        }
        for test in ["BUN BO HUE", "bún bò", "bun song than", "Bún   Song   Thằn!"]:
            res = match_player_answer(test, sample_prompt)
            print(f"Input: {test!r:20} -> Match: {res}")