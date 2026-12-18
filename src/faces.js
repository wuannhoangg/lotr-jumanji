// Chi tiết 'dữ' dùng chung cho quái giấy (bản 8, agent faces): lông mày giận, mắt hẹp có đồng tử khe, hàng nanh,
// gai, vết nứt, vết cháy. Các hàm vẽ lên cùng `g` và `ink` của papercraft (xem vendor/papercraft, drawnPiece).
// Quy ước: ink(màu) là lớp cắt; ink(màu, 'print') là chi tiết in, không đổi đường cắt viền.
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const D = P2.draw2;

// ống mảnh (vết nứt, gai dài): tròn dọc polyline, tô một lần
export function tube(g, pts, rs) {
  g.beginPath();
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const SEG = Math.max(12, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.04));
    for (let k = 0; k <= SEG; k++) {
      const t = k / SEG, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, r = rs[i] + (rs[i + 1] - rs[i]) * t;
      g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  g.fill();
}

// lông mày giận: đuôi ngoài cao, đuôi trong thấp (chéo vào giữa mặt). cx, cy: tâm mắt; side -1 mắt trái, +1 mắt phải.
export function brow(g, ink, cx, cy, w, side, color = '#1a0c06', t = 0.1) {
  const ox = cx + side * w * 0.55, oy = cy + w * 0.3;      // đuôi ngoài (cao)
  const ix = cx - side * w * 0.5, iy = cy - w * 0.12;      // đuôi trong (thấp)
  g.fillStyle = ink(color, 'print');
  D.poly(g, [[ox, oy + t], [ix, iy + t * 0.6], [ix, iy - t * 0.6], [ox, oy - t]]);
}

// mắt hẹp giận: lòng trắng hình hạnh, mống màu nóng, đồng tử khe đứng, mí dày chéo xuống phía trong.
// side: -1 mắt trái, +1 mắt phải, 0 mắt giữa (mí phẳng).
export function slitEye(g, ink, cx, cy, rx, ry, iris = '#ff3a1a', side = 0, lid = '#1a0c06') {
  g.fillStyle = ink('#fbf5e6'); D.ell(g, cx, cy, rx, ry);
  g.fillStyle = ink(iris, 'print'); D.ell(g, cx, cy, rx * 0.74, ry * 0.92);
  g.fillStyle = ink('#0a0404', 'print'); D.ell(g, cx, cy, rx * 0.17, ry * 0.8);
  g.fillStyle = ink('#ffffff', 'print'); D.ell(g, cx + rx * 0.3, cy + ry * 0.35, rx * 0.12, ry * 0.12);
  // mí dày: dải cong trên mắt, hạ thấp về phía đuôi trong (giận)
  g.fillStyle = ink(lid, 'print');
  const top = [], bot = [], N = 14;
  for (let i = 0; i <= N; i++) {
    const th = Math.PI * i / N, c = Math.cos(th), sn = Math.sin(th), tl = side * c * ry * 0.35;
    top.push([cx + rx * 1.08 * c, cy + ry * 1.08 * sn + tl]); bot.push([cx + rx * 0.95 * c, cy + ry * 0.4 * sn + tl]);
  }
  D.poly(g, [...top, ...bot.reverse()]);
}

// một nanh tam giác: đáy tại (x, y) rộng 2w, đỉnh cách h; dir -1 chĩa xuống, +1 chĩa lên
export function fang(g, x, y, w, h, dir = -1) { D.poly(g, [[x - w, y], [x + w, y], [x, y + dir * h]]); }

// hàng nanh đều trên đoạn [x0, x1] mọc từ đường y; color là màu răng, dir -1 (hàm trên) hoặc +1 (hàm dưới)
export function fangRow(g, ink, x0, x1, y, h, n, color = '#fff4dc', dir = -1) {
  g.fillStyle = ink(color);
  const step = (x1 - x0) / n;
  for (let i = 0; i < n; i++) fang(g, x0 + step * (i + 0.5), y, step * 0.42, h, dir);
}

// gai nhọn từ đáy (bx0, by0)-(bx1, by1) tới đỉnh (tx, ty)
export function spike(g, bx0, by0, bx1, by1, tx, ty) { D.poly(g, [[bx0, by0], [tx, ty], [bx1, by1]]); }

// vết nứt giấy: đường gấp khúc tối, in phẳng
export function crack(g, ink, pts, r = 0.03, color = '#1a0c06') {
  g.fillStyle = ink(color, 'print');
  tube(g, pts, pts.map(() => r));
}

// vết cháy: quầng tối có mép cam, in phẳng
export function scorch(g, ink, x, y, rx, ry, rim = '#ff7a3a') {
  g.fillStyle = ink(rim, 'print'); D.ell(g, x, y, rx * 1.15, ry * 1.15);
  g.fillStyle = ink('#2a0c06', 'print'); D.ell(g, x, y, rx, ry);
}
