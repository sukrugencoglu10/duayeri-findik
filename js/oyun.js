/* ==========================================================================
   DUAYERİ FINDIK — FINDIK TOPLAMA MİNİ OYUNU (oyun.html)
   Kütüphane ve görsel dosyası kullanmaz; her şey canvas üzerine çizilir.
   Yayında oyun.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const sahne = $("oyunSahne");
  if (!sahne) return;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  // ---------- Ayarlar (oyunun zorluğu buradan değişir) ----------
  const SURE = 45;
  const PUAN = { findik: 1, cotanak: 3, altin: 5, kurtlu: -3 };
  const RUZGARLAR = [15, 32];
  const RUZGAR_SURESI = 4;
  const UNVANLAR = [
    [180, "Duayeri Fındık Ağası", "Bahçede tek fındık bırakmadın!"],
    [100, "Harman Ustası", "Köyde adın konuşulur artık."],
    [40, "Usta Toplayıcı", "Elin dala iyi yakışıyor."],
    [0, "Çırak Toplayıcı", "Her usta bir zamanlar çıraktı, bir daha dene!"],
  ];
  const REKOR_ANAHTARI = "duayeri-oyun-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, veri || {});
  const rast = (a, b) => a + Math.random() * (b - a);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Çizimler ----------
  const KAT = 3;
  function resimYap(g, y, ciz) {
    const c = document.createElement("canvas");
    c.width = g * KAT;
    c.height = y * KAT;
    const k = c.getContext("2d");
    k.scale(KAT, KAT);
    k.translate(g / 2, y / 2);
    k.lineCap = k.lineJoin = "round";
    ciz(k);
    return { c, g, y };
  }

  const RENK = {
    findik: ["#E0A566", "#AD6831", "#693816", "#EBD3AA"],
    altin: ["#FFF3B0", "#EDBB34", "#A06D12", "#FFF9DF"],
    kurtlu: ["#8F8A7C", "#5D574B", "#322E27", "#A19B8B"],
  };

  function findikYolu(k, r) {
    k.beginPath();
    k.moveTo(0, r * 1.14);
    k.bezierCurveTo(r * 0.5, r * 0.98, r * 1.04, r * 0.42, r * 0.96, -r * 0.18);
    k.bezierCurveTo(r * 0.88, -r * 0.78, r * 0.42, -r * 0.96, 0, -r * 0.96);
    k.bezierCurveTo(-r * 0.42, -r * 0.96, -r * 0.88, -r * 0.78, -r * 0.96, -r * 0.18);
    k.bezierCurveTo(-r * 1.04, r * 0.42, -r * 0.5, r * 0.98, 0, r * 1.14);
    k.closePath();
  }

  function findikCiz(k, r, renk) {
    const g = k.createRadialGradient(-r * 0.35, -r * 0.25, r * 0.1, 0, 0, r * 1.25);
    g.addColorStop(0, renk[0]);
    g.addColorStop(0.5, renk[1]);
    g.addColorStop(1, renk[2]);
    k.save();
    findikYolu(k, r);
    k.fillStyle = g;
    k.fill();
    k.clip();
    k.strokeStyle = renk[2];
    k.globalAlpha = 0.28;
    k.lineWidth = r * 0.06;
    for (let i = -2; i <= 2; i++) {
      k.beginPath();
      k.moveTo(i * r * 0.24, -r * 0.7);
      k.quadraticCurveTo(i * r * 0.5, r * 0.2, i * r * 0.08, r * 1.05);
      k.stroke();
    }
    k.globalAlpha = 1;
    k.fillStyle = renk[3];
    k.beginPath();
    k.ellipse(0, -r * 0.84, r * 0.68, r * 0.3, 0, 0, 7);
    k.fill();
    k.fillStyle = "rgba(255,255,255,.42)";
    k.beginPath();
    k.ellipse(-r * 0.42, -r * 0.12, r * 0.12, r * 0.28, 0.35, 0, 7);
    k.fill();
    k.restore();
    findikYolu(k, r);
    k.strokeStyle = renk[2];
    k.lineWidth = r * 0.08;
    k.stroke();
  }

  function yaprakYolu(k, r) {
    k.beginPath();
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const dis = i % 2 ? 0.9 : 1.04;
      const uc = Math.max(0, Math.sin(a));
      const x = Math.cos(a) * r * 0.78 * dis * (1 - uc * 0.22);
      const y = Math.sin(a) * r * dis * (1 + Math.pow(uc, 6) * 0.22);
      if (i) k.lineTo(x, y); else k.moveTo(x, y);
    }
    k.closePath();
  }

  function yaprakCiz(k, r, dolgu, damar) {
    k.strokeStyle = damar;
    k.lineWidth = r * 0.09;
    k.beginPath();
    k.moveTo(0, -r * 1.35);
    k.lineTo(0, -r * 0.9);
    k.stroke();
    yaprakYolu(k, r);
    k.fillStyle = dolgu;
    k.fill();
    k.lineWidth = r * 0.05;
    k.beginPath();
    k.moveTo(0, -r);
    k.lineTo(0, r * 1.05);
    for (let i = 0; i < 4; i++) {
      const y = -r * 0.6 + i * r * 0.38;
      k.moveTo(0, y);
      k.lineTo(r * 0.5, y + r * 0.3);
      k.moveTo(0, y);
      k.lineTo(-r * 0.5, y + r * 0.3);
    }
    k.stroke();
  }

  // Çotanağın yeşil, püsküllü zurufu
  function zurufCiz(k, r) {
    k.beginPath();
    k.moveTo(-r * 0.25, -r * 1.2);
    k.quadraticCurveTo(-r * 1.25, -r * 0.9, -r * 1.2, r * 0.1);
    const uc = [[-1.28, 0.62], [-0.86, 0.22], [-0.62, 0.74], [-0.3, 0.26], [0, 0.82], [0.3, 0.26], [0.62, 0.74], [0.86, 0.22], [1.28, 0.62]];
    uc.forEach((p) => k.lineTo(p[0] * r, p[1] * r));
    k.lineTo(r * 1.2, r * 0.1);
    k.quadraticCurveTo(r * 1.25, -r * 0.9, r * 0.25, -r * 1.2);
    k.closePath();
    const g = k.createLinearGradient(0, -r * 1.2, 0, r * 0.8);
    g.addColorStop(0, "#5F8F3A");
    g.addColorStop(1, "#A5C763");
    k.fillStyle = g;
    k.fill();
    k.strokeStyle = "#456B2A";
    k.lineWidth = r * 0.07;
    k.stroke();
  }

  const resim = {
    findik: resimYap(52, 56, (k) => findikCiz(k, 21, RENK.findik)),
    altin: resimYap(84, 84, (k) => {
      const g = k.createRadialGradient(0, 0, 12, 0, 0, 42);
      g.addColorStop(0, "rgba(255,226,120,.95)");
      g.addColorStop(1, "rgba(255,226,120,0)");
      k.fillStyle = g;
      k.fillRect(-42, -42, 84, 84);
      findikCiz(k, 22, RENK.altin);
      k.fillStyle = "#FFFFFF";
      [[17, -17, 8], [-20, 10, 5]].forEach(([x, y, b]) => {
        k.beginPath();
        k.moveTo(x, y - b);
        k.quadraticCurveTo(x, y, x + b, y);
        k.quadraticCurveTo(x, y, x, y + b);
        k.quadraticCurveTo(x, y, x - b, y);
        k.quadraticCurveTo(x, y, x, y - b);
        k.fill();
      });
    }),
    kurtlu: resimYap(64, 60, (k) => {
      findikCiz(k, 21, RENK.kurtlu);
      k.fillStyle = "#17140F";
      k.beginPath();
      k.ellipse(5, 3, 7.5, 6.5, 0, 0, 7);
      k.fill();
      [[7, 1, 5.5], [13, -4, 5.5], [20, -5, 5.5], [25, -11, 6.2]].forEach(([x, y, r]) => {
        k.fillStyle = "#C6E36B";
        k.strokeStyle = "#54701F";
        k.lineWidth = 1.4;
        k.beginPath();
        k.arc(x, y, r, 0, 7);
        k.fill();
        k.stroke();
      });
      k.fillStyle = "#23300C";
      k.beginPath();
      k.arc(24, -13, 1.2, 0, 7);
      k.arc(28, -12, 1.2, 0, 7);
      k.fill();
    }),
    cotanak: resimYap(84, 84, (k) => {
      [[-17, 8, 0.45], [17, 8, -0.45], [0, 15, 0]].forEach(([x, y, a]) => {
        k.save();
        k.translate(x, y);
        k.rotate(a);
        findikCiz(k, 15, RENK.findik);
        k.translate(0, -8);
        zurufCiz(k, 14);
        k.restore();
      });
      k.strokeStyle = "#456B2A";
      k.lineWidth = 4;
      k.beginPath();
      k.moveTo(0, -12);
      k.lineTo(1, -32);
      k.stroke();
    }),
  };

  const yapraklar = [
    ["#31502A", "#24401F"],
    ["#44703A", "#2F5529"],
    ["#5E8F45", "#42702F"],
    ["#86AE55", "#5F8A3A"],
    ["#C79F3B", "#97731F"],
  ].map((r) => resimYap(76, 88, (k) => yaprakCiz(k, 30, r[0], r[1])));

  // Sepet: ön yüz tek resim, içindeki fındıklar her karede çizilir
  const SG = 120;
  const SY = 66;
  const sepetOn = resimYap(SG + 16, SY + 24, (k) => {
    k.translate(0, -SY / 2 + 4);
    k.beginPath();
    k.moveTo(-SG / 2, 0);
    k.quadraticCurveTo(0, 18, SG / 2, 0);
    k.lineTo(SG / 2 - 13, SY - 8);
    k.quadraticCurveTo(SG / 2 - 16, SY, SG / 2 - 26, SY + 2);
    k.quadraticCurveTo(0, SY + 10, -SG / 2 + 26, SY + 2);
    k.quadraticCurveTo(-SG / 2 + 16, SY, -SG / 2 + 13, SY - 8);
    k.closePath();
    k.save();
    k.fillStyle = "#7A4A22";
    k.fill();
    k.clip();
    for (let s = 0; s < 8; s++) {
      for (let i = -6; i <= 6; i++) {
        const x = i * 11 + (s % 2 ? 5.5 : 0);
        const y = s * 10 + 14 - (x * x) / 260;
        k.fillStyle = (i + s) % 2 ? "#C8935A" : "#B57D43";
        k.beginPath();
        k.ellipse(x, y, 6.4, 4.4, 0, 0, 7);
        k.fill();
      }
    }
    const g = k.createLinearGradient(-SG / 2, 0, SG / 2, 0);
    g.addColorStop(0, "rgba(60,30,8,.45)");
    g.addColorStop(0.35, "rgba(255,230,180,.16)");
    g.addColorStop(1, "rgba(60,30,8,.5)");
    k.fillStyle = g;
    k.fillRect(-SG, -10, SG * 2, SY + 30);
    k.restore();
    k.beginPath();
    k.moveTo(-SG / 2 - 1, 0);
    k.quadraticCurveTo(0, 19, SG / 2 + 1, 0);
    k.strokeStyle = "#6B3D18";
    k.lineWidth = 11;
    k.stroke();
    k.strokeStyle = "#D6A468";
    k.lineWidth = 6.5;
    k.stroke();
    k.setLineDash([2, 8]);
    k.strokeStyle = "#8F5C2C";
    k.lineWidth = 6.5;
    k.stroke();
  });
  const YIGIN = [
    [-30, 3], [28, 4], [-2, 7], [-15, -3], [14, -3], [-42, -2], [42, -2], [0, -9],
    [-27, -12], [27, -12], [-12, -18], [13, -19], [0, -28],
  ];

  // Sayfadaki açıklama simgeleri de aynı çizimlerden gelir
  document.querySelectorAll("canvas[data-resim]").forEach((c) => {
    const r = resim[c.dataset.resim];
    if (!r) return;
    c.width = c.height = 132;
    const o = Math.min(132 / r.g, 132 / r.y);
    c.getContext("2d").drawImage(r.c, 66 - (r.g * o) / 2, 66 - (r.y * o) / 2, r.g * o, r.y * o);
  });

  // ---------- Sahne ölçüsü ve arka plan ----------
  let W = 1000, H = 600, olcek = 1, dikey = false, dpr = 1;
  let arka = null, dallar = [], yaprakListesi = [];

  // Her açılışta aynı manzara çıksın diye sabit tohumlu rastgele
  function tohumlu(t) {
    return () => {
      t = (t * 16807) % 2147483647;
      return t / 2147483647;
    };
  }

  function tepe(k, taban, yuk, faz, renk) {
    k.beginPath();
    k.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) {
      k.lineTo(x, taban - Math.sin(x / 170 + faz) * yuk - Math.sin(x / 71 + faz * 2.3) * yuk * 0.35);
    }
    k.lineTo(W + 10, H);
    k.closePath();
    k.fillStyle = renk;
    k.fill();
  }

  function arkaCiz() {
    arka = document.createElement("canvas");
    arka.width = canvas.width;
    arka.height = canvas.height;
    const k = arka.getContext("2d");
    k.scale(olcek, olcek);
    const r = tohumlu(5252);
    const zemin = H - (dikey ? 150 : 96);

    let g = k.createLinearGradient(0, 0, 0, zemin);
    g.addColorStop(0, "#BFDDE0");
    g.addColorStop(0.55, "#F3EBCB");
    g.addColorStop(1, "#FBDFA6");
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);

    const gx = W * 0.76, gy = zemin - H * 0.36;
    g = k.createRadialGradient(gx, gy, 20, gx, gy, 190);
    g.addColorStop(0, "rgba(255,244,200,1)");
    g.addColorStop(0.22, "rgba(255,232,160,.85)");
    g.addColorStop(1, "rgba(255,232,160,0)");
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);

    tepe(k, zemin - 118, 34, 0.6, "#B4CDB9");
    tepe(k, zemin - 74, 26, 2.4, "#92B68F");

    // Yamaçtaki köy evleri
    [[0.16, 66, 1], [0.24, 58, 0.75], [0.6, 60, 0.85]].forEach(([ox, oy, b]) => {
      k.save();
      k.translate(W * ox, zemin - oy);
      k.scale(b, b);
      k.fillStyle = "#FBF5E6";
      k.fillRect(-17, -20, 34, 24);
      k.fillStyle = "#B4532F";
      k.beginPath();
      k.moveTo(-22, -19);
      k.lineTo(0, -35);
      k.lineTo(22, -19);
      k.fill();
      k.fillStyle = "#6C4A2E";
      k.fillRect(-4, -9, 8, 13);
      k.fillStyle = "#8FB0B5";
      k.fillRect(-13, -14, 6, 6);
      k.fillRect(7, -14, 6, 6);
      k.restore();
    });

    tepe(k, zemin - 30, 15, 4.1, "#6F9C5C");

    // Fındık ocakları (yuvarlak çalı kümeleri)
    for (let i = 0; i < W / 62; i++) {
      const x = i * 62 + r() * 30, y = zemin - 6 - r() * 10, b = 17 + r() * 11;
      [["#3F6B37", 0, 0, 1.15], ["#4F7F41", -0.6, -0.35, 0.85], ["#64964D", 0.45, -0.55, 0.7]].forEach(([renk, ax, ay, c]) => {
        k.fillStyle = renk;
        k.beginPath();
        k.arc(x + ax * b, y + ay * b, b * c, 0, 7);
        k.fill();
      });
    }

    g = k.createLinearGradient(0, zemin, 0, H);
    g.addColorStop(0, "#8DB35B");
    g.addColorStop(1, "#567F3B");
    k.fillStyle = g;
    k.fillRect(0, zemin, W, H - zemin);
    k.lineWidth = 2;
    k.lineCap = "round";
    for (let i = 0; i < W / 9; i++) {
      const x = r() * W, y = zemin + 8 + r() * (H - zemin - 8), b = 4 + r() * 7;
      k.strokeStyle = r() > 0.5 ? "rgba(60,96,38,.5)" : "rgba(190,214,120,.55)";
      k.beginPath();
      k.moveTo(x - 3, y - b * 0.8);
      k.lineTo(x, y);
      k.lineTo(x + 3, y - b);
      k.stroke();
    }
  }

  function dallariKur() {
    const r = tohumlu(1907);
    dallar = [];
    yaprakListesi = [];
    const adet = Math.max(2, Math.round(W / 300));
    for (let i = 0; i < adet; i++) {
      const sol = i % 2 === 0;
      const x = ((i + 0.5) / adet) * W;
      dallar.push([x + (sol ? -190 : 190), -16, x, 26, x + (sol ? 150 : -150), 40]);
    }
    const n = Math.round(W / 11);
    for (let i = 0; i < n; i++) {
      const on = i > n * 0.45;
      yaprakListesi.push({
        x: (r() * 1.06 - 0.03) * W,
        y: on ? 6 + r() * 44 : r() * 56,
        a: (r() - 0.5) * 1.5,
        b: 0.62 + r() * 0.42,
        faz: r() * 6.28,
        tur: r() > 0.95 ? 4 : on ? 1 + Math.floor(r() * 3) : Math.floor(r() * 2),
      });
    }
  }

  function boyutla() {
    const k = sahne.getBoundingClientRect();
    if (!k.width || !k.height) return;
    const eskiW = W;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const oran = k.width / k.height;
    dikey = oran < 1;
    if (dikey) { W = 420; H = W / oran; } else { H = 600; W = H * oran; }
    canvas.width = Math.round(k.width * dpr);
    canvas.height = Math.round(k.height * dpr);
    olcek = canvas.width / W;
    const c = W / eskiW;
    sepet.x *= c;
    sepet.hedef *= c;
    dusenler.forEach((d) => { d.x *= c; });
    arkaCiz();
    dallariKur();
    ciz();
  }

  // ---------- Ses (dosyasız, tarayıcıda üretilir) ----------
  let sesAcik = oku(SES_ANAHTARI) !== "0";
  let ses = null;
  function sesHazirla() {
    if (!sesAcik) return;
    try {
      ses = ses || new (window.AudioContext || window.webkitAudioContext)();
      if (ses.state === "suspended") ses.resume();
    } catch (e) { ses = null; }
  }
  function nota(f1, f2, sure, tur, guc, gecikme) {
    if (!sesAcik || !ses) return;
    const t = ses.currentTime + (gecikme || 0);
    const o = ses.createOscillator(), g = ses.createGain();
    o.type = tur;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(g).connect(ses.destination);
    o.start(t);
    o.stop(t + sure + 0.02);
  }
  function ruzgarSesi() {
    if (!sesAcik || !ses) return;
    const n = ses.sampleRate * 2.4, b = ses.createBuffer(1, n, ses.sampleRate), v = b.getChannelData(0);
    for (let i = 0; i < n; i++) v[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI);
    const s = ses.createBufferSource(), f = ses.createBiquadFilter(), g = ses.createGain();
    s.buffer = b;
    f.type = "bandpass";
    f.frequency.value = 520;
    g.gain.value = 0.14;
    s.connect(f).connect(g).connect(ses.destination);
    s.start();
  }
  const SES = {
    findik: () => { const p = 1 + Math.min(oyun.seri, 20) * 0.035; nota(420 * p, 210 * p, 0.09, "triangle", 0.22); },
    cotanak: () => [0, 1, 2].forEach((i) => nota(380 + i * 70, 220, 0.09, "triangle", 0.2, i * 0.055)),
    altin: () => [784, 988, 1319].forEach((f, i) => nota(f, f, 0.16, "sine", 0.13, i * 0.07)),
    kurtlu: () => nota(190, 70, 0.28, "sawtooth", 0.1),
    sayim: () => nota(523, 523, 0.12, "sine", 0.14),
    basla: () => nota(784, 784, 0.3, "sine", 0.16),
    bitis: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f, 0.26, "triangle", 0.15, i * 0.12)),
  };

  // ---------- Oyun durumu ----------
  // hazir: giriş ekranı (arkada kendi kendine oynar) | sayim | oyun | durdu | bitti
  let durum = "hazir";
  let duranDurum = "oyun";
  let oyun = yeniOyun();
  const sepet = { x: W / 2, hedef: W / 2, hiz: 0, ez: 0 };
  let dusenler = [], parcalar = [], yazilar = [];
  let saat = 0, sarsinti = 0, donguId = 0, sonZaman = 0;
  const tus = { sol: false, sag: false };

  function yeniOyun() {
    return { gecen: 0, skor: 0, toplanan: 0, seri: 0, enSeri: 0, sonraki: 0.2, ruzgar: 0, ruzgarNo: 0, ruzgarYon: 1, sayim: 3, sonX: null, uyari: 0 };
  }
  const carpan = () => (oyun.seri >= 20 ? 3 : oyun.seri >= 10 ? 2 : 1);
  const agiz = () => H - (dikey ? 176 : 112);

  function dusenEkle() {
    const ilerleme = sinirla(oyun.gecen / SURE, 0, 1);
    const z = Math.random();
    let tur = "findik";
    if (z < 0.1 + ilerleme * 0.12) tur = "kurtlu";
    else if (z > 0.95) tur = "altin";
    else if (z > 0.83) tur = "cotanak";
    // Arka arkaya düşenler yetişilemeyecek kadar uzağa düşmesin
    const kenar = 40, menzil = Math.min(W - kenar * 2, 430);
    const orta = oyun.sonX === null ? W / 2 : oyun.sonX;
    const x = rast(Math.max(kenar, orta - menzil), Math.min(W - kenar, orta + menzil));
    oyun.sonX = x;
    const dususSuresi = (2.15 - ilerleme * 0.75) * rast(0.92, 1.08) * (tur === "altin" ? 0.85 : 1);
    dusenler.push({
      tur, x, y: 62, bekle: 0.45, a: rast(-0.25, 0.25), donus: rast(-2.2, 2.2),
      // y = 1/2·g·t² ile tam dususSuresi içinde sepet hizasına iner
      v: 0, g: (2 * (agiz() - 62)) / (dususSuresi * dususSuresi),
    });
  }

  function parcaSac(x, y, renkler, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      parcalar.push({ x, y, vx: rast(-170, 170), vy: rast(-280, -60), g: 720, omur: rast(0.35, 0.7), t: 0, b: rast(2, 5), renk: renkler[i % renkler.length] });
    }
  }

  function yaziEkle(x, y, metin, renk, boy) {
    yazilar.push({ x: sinirla(x, 46, W - 46), y, metin, renk, boy: boy || 28, t: 0 });
  }

  function yakala(d) {
    sepet.ez = 1;
    const y = agiz();
    if (durum !== "oyun") {
      parcaSac(d.x, y, ["#AD6831", "#EBD3AA"], 5);
      return;
    }
    if (d.tur === "kurtlu") {
      oyun.seri = 0;
      oyun.skor = Math.max(0, oyun.skor + PUAN.kurtlu);
      yaziEkle(d.x, y - 34, "Kurtlu! −3", "#A32A1C", 27);
      parcaSac(d.x, y, ["#5D574B", "#C6E36B"], 10);
      sarsinti = azHareket ? 0 : 0.35;
      if (navigator.vibrate) navigator.vibrate(60);
    } else {
      const once = carpan();
      oyun.seri++;
      oyun.toplanan += d.tur === "cotanak" ? 3 : 1;
      oyun.enSeri = Math.max(oyun.enSeri, oyun.seri);
      const p = PUAN[d.tur] * carpan();
      oyun.skor += p;
      yaziEkle(d.x, y - 34, "+" + p, d.tur === "altin" ? "#A06D12" : "#2F4D26", d.tur === "findik" ? 27 : 36);
      parcaSac(d.x, y, d.tur === "altin" ? ["#FFE27A", "#FFFFFF", "#EDBB34"] : ["#AD6831", "#EBD3AA", "#86AE55"], d.tur === "altin" ? 18 : 7);
      if (carpan() > once) yaziEkle(W / 2, H * 0.42, "Seri! Puanlar ×" + carpan(), "#8A4B12", 40);
    }
    SES[d.tur]();
    gosterge();
  }

  function guncelle(dt) {
    saat += dt;
    const oynaniyor = durum === "oyun";

    if (durum === "sayim") {
      const once = Math.ceil(oyun.sayim);
      oyun.sayim -= dt * 1.35;
      if (oyun.sayim <= 0) {
        durum = "oyun";
        SES.basla();
        yaziEkle(W / 2, H * 0.42, "Topla!", "#2F4D26", 54);
      } else if (Math.ceil(oyun.sayim) !== once) SES.sayim();
    }

    if (oynaniyor) {
      oyun.gecen += dt;
      if (oyun.ruzgarNo < RUZGARLAR.length && oyun.gecen >= RUZGARLAR[oyun.ruzgarNo]) {
        oyun.ruzgarYon = oyun.ruzgarNo % 2 ? -1 : 1;
        oyun.ruzgarNo++;
        oyun.ruzgar = RUZGAR_SURESI;
        ruzgarSesi();
        yaziEkle(W / 2, H * 0.34, "Rüzgâr çıktı!", "#2F4D26", 42);
      }
      const kalan = SURE - oyun.gecen;
      if (kalan <= 5 && Math.ceil(kalan) !== oyun.uyari && kalan > 0) {
        oyun.uyari = Math.ceil(kalan);
        SES.sayim();
      }
      gosterge();
      if (kalan <= 0) { bitir(); return; }
    }
    oyun.ruzgar = Math.max(0, oyun.ruzgar - dt);

    // Yeni fındıklar (son saniyede düşmeye başlayan olmasın)
    if ((oynaniyor && oyun.gecen < SURE - 1.6) || (durum === "hazir" && !azHareket)) {
      oyun.sonraki -= dt;
      if (oyun.sonraki <= 0) {
        dusenEkle();
        const hiz = durum === "hazir" ? 1.1 : 0.85 - (oyun.gecen / SURE) * 0.42;
        oyun.sonraki = hiz * (oyun.ruzgar > 0 ? 0.48 : 1) * rast(0.8, 1.2);
      }
    }

    // Sepet
    if (durum === "hazir") {
      const h = dusenler.filter((d) => d.tur !== "kurtlu" && d.y < agiz()).sort((a, b) => b.y - a.y)[0];
      if (h) sepet.hedef = h.x;
    } else if (tus.sol !== tus.sag) {
      sepet.hedef = sepet.x + (tus.sag ? 1 : -1) * 95;
    }
    sepet.hedef = sinirla(sepet.hedef, SG * 0.42, W - SG * 0.42);
    const eskiX = sepet.x;
    sepet.x += (sepet.hedef - sepet.x) * (1 - Math.exp(-dt * (durum === "hazir" ? 5 : tus.sol || tus.sag ? 10 : 24)));
    sepet.hiz += ((sepet.x - eskiX) / Math.max(dt, 0.001) - sepet.hiz) * Math.min(1, dt * 12);
    sepet.ez = Math.max(0, sepet.ez - dt * 6);
    sarsinti = Math.max(0, sarsinti - dt);

    // Düşenler
    const ay = agiz();
    dusenler = dusenler.filter((d) => {
      if (d.bekle > 0) { d.bekle -= dt; return true; }
      const once = d.y;
      d.y += d.v * dt + 0.5 * d.g * dt * dt;
      d.v += d.g * dt;
      d.a += d.donus * dt;
      if (oyun.ruzgar > 0) d.x = sinirla(d.x + oyun.ruzgarYon * 62 * dt, 26, W - 26);
      if (once <= ay + 20 && d.y >= ay - 6 && Math.abs(d.x - sepet.x) < SG * 0.5 + 8) {
        yakala(d);
        return false;
      }
      if (d.y > H - (dikey ? 92 : 34)) {
        if (d.tur !== "kurtlu" && oynaniyor) oyun.seri = 0;
        parcaSac(d.x, d.y, ["#86AE55", "#567F3B"], 4);
        return false;
      }
      return true;
    });

    // Uçuşan yapraklar
    if (!azHareket && Math.random() < dt * (oyun.ruzgar > 0 ? 22 : 0.7)) {
      const y = oyun.ruzgar > 0 ? oyun.ruzgarYon : 0.3;
      parcalar.push({
        yaprak: 1 + Math.floor(Math.random() * 4), x: oyun.ruzgar > 0 ? (y > 0 ? -20 : W + 20) : rast(0, W), y: rast(40, oyun.ruzgar > 0 ? H * 0.75 : 60),
        vx: y * (oyun.ruzgar > 0 ? rast(380, 640) : 60), vy: rast(30, 90), g: 0, omur: oyun.ruzgar > 0 ? 3 : 7, t: 0, b: rast(0.22, 0.4), a: rast(0, 6), d: rast(-5, 5),
      });
    }
    parcalar = parcalar.filter((p) => {
      p.t += dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.t < p.omur;
    });
    yazilar = yazilar.filter((y) => (y.t += dt) < 1.15);
  }

  function koy(r, x, y, a, b) {
    ctx.save();
    ctx.translate(x, y);
    if (a) ctx.rotate(a);
    if (b !== undefined) ctx.scale(b, b);
    ctx.drawImage(r.c, -r.g / 2, -r.y / 2, r.g, r.y);
    ctx.restore();
  }

  function sepetCiz() {
    const y = agiz();
    ctx.fillStyle = "rgba(34,54,22,.28)";
    ctx.beginPath();
    ctx.ellipse(sepet.x, y + SY + 8, SG * 0.46, 9, 0, 0, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(sepet.x, y + SY);
    if (!azHareket) {
      ctx.rotate(sinirla(sepet.hiz / 5200, -0.16, 0.16));
      ctx.scale(1 + sepet.ez * 0.07, 1 - sepet.ez * 0.1);
    }
    ctx.translate(0, -SY);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.ellipse(0, 0, SG / 2 - 8, 64, 0, Math.PI, 0);
    ctx.strokeStyle = "#6B3D18";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = "#C08A4F";
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.fillStyle = "#4A2A10";
    ctx.beginPath();
    ctx.ellipse(0, 1, SG / 2, 12, 0, 0, 7);
    ctx.fill();
    const dolu = durum === "hazir" ? 7 : Math.min(YIGIN.length, Math.ceil(oyun.toplanan / 5));
    for (let i = dolu - 1; i >= 0; i--) {
      const f = resim.findik;
      ctx.save();
      ctx.translate(YIGIN[i][0], YIGIN[i][1]);
      ctx.rotate(((i * 47) % 10) / 4 - 1.2);
      ctx.scale(0.66, 0.66);
      ctx.drawImage(f.c, -f.g / 2, -f.y / 2, f.g, f.y);
      ctx.restore();
    }
    ctx.drawImage(sepetOn.c, -sepetOn.g / 2, -16, sepetOn.g, sepetOn.y);
    ctx.restore();
  }

  function kabartmaYazi(metin, x, y, boy, renk, saydam) {
    ctx.globalAlpha = saydam;
    ctx.font = "700 " + boy + "px 'Playfair Display', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = boy * 0.24;
    ctx.strokeStyle = "#FFFBEF";
    ctx.strokeText(metin, x, y);
    ctx.fillStyle = renk;
    ctx.fillText(metin, x, y);
    ctx.globalAlpha = 1;
  }

  function ciz() {
    if (!arka) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(arka, 0, 0);
    ctx.setTransform(olcek, 0, 0, olcek, 0, 0);
    if (sarsinti > 0) ctx.translate(Math.sin(sarsinti * 70) * sarsinti * 16, 0);

    const gust = oyun.ruzgar > 0 ? 1 : 0;
    const salla = (faz) => (azHareket ? 0 : Math.sin(saat * (gust ? 7 : 1.4) + faz) * (gust ? 0.2 : 0.06) - gust * oyun.ruzgarYon * 0.25);
    const n = yaprakListesi.length, ara = Math.floor(n * 0.45);
    const yaprakKoy = (i) => {
      const y = yaprakListesi[i];
      koy(yapraklar[y.tur], y.x, y.y, y.a + salla(y.faz), y.b);
    };

    ctx.lineCap = "round";
    dallar.forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(d[0], d[1]);
      ctx.quadraticCurveTo(d[2], d[3], d[4], d[5]);
      ctx.strokeStyle = "#5A3B22";
      ctx.lineWidth = 11;
      ctx.stroke();
    });
    for (let i = 0; i < ara; i++) yaprakKoy(i);

    // Önce dalda titreyenler (yaprakların arkasında), sonra düşenler
    dusenler.forEach((d) => {
      if (d.bekle > 0) koy(resim[d.tur], d.x, d.y, azHareket ? d.a : d.a + Math.sin(d.bekle * 46) * 0.2, 1 - d.bekle * 0.8);
    });
    for (let i = ara; i < n; i++) yaprakKoy(i);

    sepetCiz();
    dusenler.forEach((d) => { if (d.bekle <= 0) koy(resim[d.tur], d.x, d.y, d.a); });

    parcalar.forEach((p) => {
      ctx.globalAlpha = Math.min(1, (1 - p.t / p.omur) * 2);
      if (p.yaprak) koy(yapraklar[p.yaprak], p.x, p.y + Math.sin(p.t * 4) * 12, p.a + p.d * p.t, p.b);
      else {
        ctx.fillStyle = p.renk;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.b, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });

    yazilar.forEach((y) => {
      const giris = Math.min(1, y.t / 0.12);
      const boy = azHareket ? y.boy : y.boy * (0.6 + 0.4 * giris);
      kabartmaYazi(y.metin, y.x, y.y - (azHareket ? 0 : y.t * 46), boy, y.renk, Math.min(1, (1.15 - y.t) * 3));
    });
    if (durum === "sayim") {
      const s = Math.max(1, Math.ceil(oyun.sayim)), kesir = oyun.sayim - Math.floor(oyun.sayim);
      kabartmaYazi(String(s), W / 2, H * 0.42, azHareket ? 110 : 92 + kesir * 44, "#8A4B12", 1);
    }
  }

  function dongu(z) {
    const dt = Math.min(0.04, (z - sonZaman) / 1000 || 0);
    sonZaman = z;
    guncelle(dt);
    ciz();
    const surer = durum === "sayim" || durum === "oyun" || (durum === "hazir" && !azHareket && gorunur) ||
      (durum === "bitti" && (parcalar.length || yazilar.length || dusenler.length));
    donguId = surer ? requestAnimationFrame(dongu) : 0;
  }
  function donguBaslat() {
    if (donguId) return;
    sonZaman = performance.now();
    donguId = requestAnimationFrame(dongu);
  }
  function donguDurdur() {
    cancelAnimationFrame(donguId);
    donguId = 0;
  }

  // ---------- Göstergeler ve ekranlar ----------
  const el = {
    skor: $("oyunSkor"), sure: $("oyunSure"), cubuk: $("oyunCubuk"), carpan: $("oyunCarpan"),
    ses: $("oyunSes"), duraklat: $("oyunDuraklat"),
  };
  const ekranlar = { hazir: $("oyunGiris"), durdu: $("oyunDurdu"), bitti: $("oyunSonuc") };
  const sonYazilan = {};
  function metin(ad, v) {
    if (sonYazilan[ad] === v) return;
    sonYazilan[ad] = v;
    el[ad].textContent = v;
  }

  function gosterge() {
    const kalan = Math.max(0, SURE - oyun.gecen);
    metin("skor", String(oyun.skor));
    metin("sure", String(Math.ceil(kalan)));
    metin("carpan", "×" + carpan());
    el.carpan.classList.toggle("acik", carpan() > 1);
    el.cubuk.style.transform = "scaleX(" + kalan / SURE + ")";
    sahne.classList.toggle("son-saniyeler", kalan <= 5);
  }

  function ekranGoster(ad) {
    Object.keys(ekranlar).forEach((k) => { ekranlar[k].hidden = k !== ad; });
    sahne.classList.toggle("oynaniyor", !ad);
  }

  function tamEkran(ac) {
    const acik = ac && tamEkranMi.matches;
    document.documentElement.classList.toggle("oyun-tam-ekran", acik);
    boyutla();
  }

  function basla() {
    sesHazirla();
    oyun = yeniOyun();
    dusenler = [];
    parcalar = [];
    yazilar = [];
    tus.sol = tus.sag = false;
    durum = "sayim";
    ekranGoster(null);
    tamEkran(true);
    sepet.x = sepet.hedef = W / 2;
    gosterge();
    SES.sayim();
    sahne.focus({ preventScroll: true });
    if (!document.documentElement.classList.contains("oyun-tam-ekran")) {
      sahne.scrollIntoView({ block: "center", behavior: azHareket ? "auto" : "smooth" });
    }
    donguBaslat();
    olay("oyun_basladi");
  }

  function duraklat() {
    if (durum !== "oyun" && durum !== "sayim") return;
    duranDurum = durum;
    durum = "durdu";
    tus.sol = tus.sag = false;
    donguDurdur();
    ekranGoster("durdu");
    $("oyunDevam").focus({ preventScroll: true });
  }

  function devam() {
    if (durum !== "durdu") return;
    sesHazirla();
    durum = duranDurum;
    ekranGoster(null);
    sahne.focus({ preventScroll: true });
    donguBaslat();
  }

  function cik() {
    durum = "hazir";
    oyun = yeniOyun();
    dusenler = [];
    yazilar = [];
    ekranGoster("hazir");
    tamEkran(false);
    rekorYaz();
    donguBaslat();
    $("oyunBasla").focus({ preventScroll: true });
  }

  function bitir() {
    durum = "bitti";
    const eski = Number(oku(REKOR_ANAHTARI)) || 0;
    const rekor = oyun.skor > eski;
    if (rekor) yaz(REKOR_ANAHTARI, String(oyun.skor));
    const unvan = UNVANLAR.find((u) => oyun.skor >= u[0]);
    $("sonucUnvan").textContent = unvan[1];
    $("sonucNot").textContent = unvan[2];
    $("sonucSkor").textContent = oyun.skor;
    $("sonucToplanan").textContent = oyun.toplanan;
    $("sonucSeri").textContent = oyun.enSeri;
    $("sonucRekor").textContent = Math.max(eski, oyun.skor);
    $("sonucYeniRekor").hidden = !rekor;
    ekranGoster("bitti");
    SES.bitis();
    for (let i = 0; i < 5; i++) parcaSac(rast(W * 0.15, W * 0.85), H * 0.4, ["#EDBB34", "#86AE55", "#AD6831", "#FFF3B0"], 14);
    $("sonucUnvan").focus({ preventScroll: true });
    olay("oyun_bitti", { skor: oyun.skor, toplanan: oyun.toplanan });
  }

  function rekorYaz() {
    const r = Number(oku(REKOR_ANAHTARI)) || 0;
    $("girisRekor").hidden = !r;
    $("girisRekor").textContent = "Rekorun: " + r;
  }

  function sesYaz() {
    el.ses.setAttribute("aria-pressed", String(sesAcik));
    el.ses.setAttribute("aria-label", sesAcik ? "Sesi kapat" : "Sesi aç");
    el.ses.classList.toggle("kapali", !sesAcik);
  }

  async function paylas() {
    const adres = location.origin + location.pathname;
    const yazi = "Duayeri Fındık bahçesinde " + oyun.skor + " puan topladım! Beni geçebilir misin?";
    olay("oyun_paylas", { skor: oyun.skor });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Fındık Toplama Oyunu", text: yazi, url: adres });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(yazi + " " + adres), "_blank", "noopener");
  }

  // ---------- Kumanda ----------
  function isaretci(e) {
    if (durum !== "oyun" && durum !== "sayim") return;
    const k = canvas.getBoundingClientRect();
    tus.sol = tus.sag = false;
    sepet.hedef = ((e.clientX - k.left) / k.width) * W;
  }
  // Fare sahnenin dışına taşsa da sepet takip etsin
  window.addEventListener("pointermove", isaretci, { passive: true });
  canvas.addEventListener("pointerdown", isaretci);

  const TUSLAR = { ArrowLeft: "sol", a: "sol", A: "sol", ArrowRight: "sag", d: "sag", D: "sag" };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const aktif = durum === "oyun" || durum === "sayim";
    if (aktif && TUSLAR[e.key]) {
      tus[TUSLAR[e.key]] = true;
      e.preventDefault();
    } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (aktif) duraklat();
      else if (durum === "durdu") devam();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!TUSLAR[e.key]) return;
    tus[TUSLAR[e.key]] = false;
    if (!tus.sol && !tus.sag) sepet.hedef = sepet.x;
  });
  window.addEventListener("blur", duraklat);
  document.addEventListener("visibilitychange", () => { if (document.hidden) duraklat(); });

  $("oyunBasla").addEventListener("click", basla);
  $("oyunTekrar").addEventListener("click", basla);
  $("oyunDevam").addEventListener("click", devam);
  $("oyunCik").addEventListener("click", cik);
  $("sonucKapat").addEventListener("click", cik);
  $("oyunPaylas").addEventListener("click", paylas);
  $("oyunPaketler").addEventListener("click", () => olay("oyun_paket_tikla", { skor: oyun.skor }));
  el.duraklat.addEventListener("click", duraklat);
  el.ses.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesHazirla();
    sesYaz();
    if (durum === "oyun" || durum === "sayim") sahne.focus({ preventScroll: true });
  });

  // ---------- Başlangıç ----------
  let gorunur = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((g) => {
      gorunur = g[0].isIntersecting;
      if (gorunur && durum === "hazir") donguBaslat();
      if (!gorunur) duraklat();
    }).observe(sahne);
  }
  if ("ResizeObserver" in window) new ResizeObserver(boyutla).observe(sahne);
  else window.addEventListener("resize", boyutla);

  sesYaz();
  rekorYaz();
  boyutla();
  sepet.x = sepet.hedef = W / 2;
  $("oyunBasla").disabled = false;
  donguBaslat();
})();
