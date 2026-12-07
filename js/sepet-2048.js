/* ==========================================================================
   DUAYERİ FINDIK — FINDIK SEPETİ 2048 MİNİ OYUNU (sepet-2048.html)
   Kütüphane ve görsel dosyası kullanmaz; her şey canvas üzerine çizilir.
   Yayında sepet-2048.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const sahne = $("oyunSahne");
  if (!sahne) return;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  // ---------- Ayarlar ----------
  const BOYUT = 4;
  const KAYMA_SURESI = 0.115; // sn
  const REKOR_ANAHTARI = "duayeri-2048-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const UNVANLAR = [
    [20000, "Duayeri Fındık Efsanesi", "2048'i bile geride bıraktın, efsane hasat!"],
    [8000,  "Altın Sepet Ağası", "Sepetten çuvala, çuvaldan zirveye!"],
    [3000,  "Harman Ustası", "Taşları ustaca birleştirdin, rekor yakın."],
    [1000,  "Sepet Kalfası", "İyi gidiyorsun, köşeyi tutmaya devam!"],
    [0,     "Fındık Çırağı", "İlk sepet böyle dolar, bir daha dene!"],
  ];

  // Her değerin rengi, yazı rengi ve aşama adı
  const TASLAR = {
    2:    { ad: "Filiz",    bg: "#FBF3DF", kenar: "#DFCFAF", yazi: "#5A4429" },
    4:    { ad: "Fındık",   bg: "#F5E2B8", kenar: "#D4B67B", yazi: "#523B20" },
    8:    { ad: "İkili",    bg: "#F0BD74", kenar: "#C98D3E", yazi: "#4A2D0C" },
    16:   { ad: "Çotanak",  bg: "#A8C675", kenar: "#6F9240", yazi: "#243D14" },
    32:   { ad: "Kavrulan", bg: "#E0874B", kenar: "#B25B24", yazi: "#FFFBF0" },
    64:   { ad: "Sepet",    bg: "#C96A32", kenar: "#964416", yazi: "#FFFBF0" },
    128:  { ad: "Harman",   bg: "#E6B33E", kenar: "#B48318", yazi: "#3E2605" },
    256:  { ad: "Çuval",    bg: "#9B6738", kenar: "#6B411C", yazi: "#FFFBF0" },
    512:  { ad: "Kantar",   bg: "#3E7A4B", kenar: "#24522E", yazi: "#FFFBF0" },
    1024: { ad: "Traktör",  bg: "#B5382A", kenar: "#7D2016", yazi: "#FFFBF0" },
    2048: { ad: "Altın",    bg: "#F2C12E", kenar: "#B58308", yazi: "#3D2502" },
  };

  function tasStil(deger) {
    return TASLAR[deger] || { ad: "Efsane", bg: "#2E4028", kenar: "#D4A024", yazi: "#FFE78A" };
  }

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, veri || {});
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Küçük fındık ikon çizimleri ----------
  function findikCiz(k, x, y, r, parlak, orta, koyu, sap) {
    k.save();
    k.translate(x, y);
    k.beginPath();
    k.moveTo(0, r * 1.1);
    k.bezierCurveTo(r * 0.52, r * 0.94, r * 1.02, r * 0.42, r * 0.95, -r * 0.16);
    k.bezierCurveTo(r * 0.88, -r * 0.7, r * 0.44, -r * 0.94, 0, -r * 0.94);
    k.bezierCurveTo(-r * 0.44, -r * 0.94, -r * 0.88, -r * 0.7, -r * 0.95, -r * 0.16);
    k.bezierCurveTo(-r * 1.02, r * 0.42, -r * 0.52, r * 0.94, 0, r * 1.1);
    k.closePath();
    const gr = k.createRadialGradient(-r * 0.28, -r * 0.15, r * 0.1, 0, r * 0.1, r * 1.15);
    gr.addColorStop(0, parlak);
    gr.addColorStop(0.55, orta);
    gr.addColorStop(1, koyu);
    k.fillStyle = gr;
    k.fill();
    k.strokeStyle = koyu;
    k.lineWidth = Math.max(1.1, r * 0.09);
    k.stroke();
    k.beginPath();
    k.ellipse(0, -r * 0.62, r * 0.54, r * 0.24, 0, 0, Math.PI * 2);
    k.fillStyle = sap;
    k.fill();
    k.restore();
  }

  function ikonCiz(k, deger, cx, cy, r) {
    k.save();
    k.translate(cx, cy);
    k.lineCap = k.lineJoin = "round";

    if (deger === 2) {
      // Filiz + minik fındık
      findikCiz(k, 0, r * 0.18, r * 0.56, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      k.beginPath();
      k.moveTo(0, -r * 0.35);
      k.quadraticCurveTo(r * 0.12, -r * 0.85, r * 0.52, -r * 0.75);
      k.quadraticCurveTo(r * 0.25, -r * 0.38, 0, -r * 0.35);
      k.fillStyle = "#5E9440";
      k.fill();
    } else if (deger === 4) {
      // Tek parlak fındık
      findikCiz(k, 0, 0, r * 0.78, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
    } else if (deger === 8) {
      // İkili fındık
      findikCiz(k, -r * 0.38, r * 0.08, r * 0.58, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, r * 0.38, -r * 0.04, r * 0.58, "#EEBA78", "#BA7235", "#693816", "#F2DFB8");
    } else if (deger === 16) {
      // Yeşil çotanak (üçlü)
      k.fillStyle = "#487531";
      for (let i = -1; i <= 1; i++) {
        k.beginPath();
        k.ellipse(i * r * 0.36, -r * 0.25, r * 0.34, r * 0.56, i * 0.35, 0, Math.PI * 2);
        k.fill();
      }
      findikCiz(k, -r * 0.36, r * 0.18, r * 0.44, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, r * 0.36, r * 0.18, r * 0.44, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, 0, r * 0.28, r * 0.48, "#EEBA78", "#BA7235", "#693816", "#F2DFB8");
    } else if (deger === 32) {
      // Kavrulan fındık + sıcak buhar çizgileri
      findikCiz(k, 0, r * 0.14, r * 0.7, "#F5CA82", "#C97A32", "#753E10", "#FBE4B5");
      k.strokeStyle = "rgba(255,248,225,0.85)";
      k.lineWidth = Math.max(1.5, r * 0.11);
      for (const sx of [-r * 0.26, r * 0.24]) {
        k.beginPath();
        k.moveTo(sx, -r * 0.52);
        k.quadraticCurveTo(sx + r * 0.14, -r * 0.72, sx, -r * 0.92);
        k.stroke();
      }
    } else if (deger === 64) {
      // Hasır fındık sepeti
      k.strokeStyle = "#F5DFB0";
      k.lineWidth = Math.max(2, r * 0.14);
      k.beginPath();
      k.arc(0, -r * 0.08, r * 0.56, Math.PI, Math.PI * 2);
      k.stroke();
      findikCiz(k, -r * 0.28, -r * 0.04, r * 0.34, "#EEBA78", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, r * 0.28, -r * 0.04, r * 0.34, "#EEBA78", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, 0, -r * 0.1, r * 0.36, "#F5CA82", "#C27534", "#693816", "#F2DFB8");
      k.fillStyle = "#E5B472";
      k.beginPath();
      k.moveTo(-r * 0.76, -r * 0.02);
      k.lineTo(r * 0.76, -r * 0.02);
      k.lineTo(r * 0.56, r * 0.74);
      k.lineTo(-r * 0.56, r * 0.74);
      k.closePath();
      k.fill();
      k.strokeStyle = "#7D4C1E";
      k.lineWidth = Math.max(1.4, r * 0.09);
      k.stroke();
    } else if (deger === 128) {
      // Harman tepesi (üçgen fındık yığını + güneş)
      k.fillStyle = "#FFF4C2";
      k.beginPath();
      k.arc(r * 0.52, -r * 0.52, r * 0.24, 0, Math.PI * 2);
      k.fill();
      for (const [fx, fy] of [[-r * 0.42, r * 0.34], [0, r * 0.34], [r * 0.42, r * 0.34], [-r * 0.22, -r * 0.06], [r * 0.22, -r * 0.06], [0, -r * 0.42]]) {
        findikCiz(k, fx, fy, r * 0.3, "#F2BA72", "#B06931", "#693816", "#EED6AE");
      }
    } else if (deger === 256) {
      // Duayeri Çuvalı
      k.fillStyle = "#E4C08A";
      k.beginPath();
      k.moveTo(-r * 0.5, -r * 0.65);
      k.lineTo(r * 0.5, -r * 0.65);
      k.lineTo(r * 0.7, r * 0.68);
      k.quadraticCurveTo(0, r * 0.84, -r * 0.7, r * 0.68);
      k.closePath();
      k.fill();
      k.strokeStyle = "#5E3A18";
      k.lineWidth = Math.max(1.5, r * 0.09);
      k.stroke();
      k.strokeStyle = "#A32A1C";
      k.lineWidth = Math.max(2, r * 0.12);
      k.beginPath();
      k.moveTo(-r * 0.46, -r * 0.38);
      k.lineTo(r * 0.46, -r * 0.38);
      k.stroke();
      findikCiz(k, 0, r * 0.16, r * 0.36, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
    } else if (deger === 512) {
      // Kantar / terazi kefesi
      k.strokeStyle = "#F5D77F";
      k.lineWidth = Math.max(2, r * 0.12);
      k.beginPath();
      k.moveTo(-r * 0.65, -r * 0.35);
      k.lineTo(r * 0.65, -r * 0.35);
      k.moveTo(0, -r * 0.72);
      k.lineTo(0, r * 0.65);
      k.moveTo(-r * 0.42, r * 0.65);
      k.lineTo(r * 0.42, r * 0.65);
      k.stroke();
      findikCiz(k, -r * 0.5, r * 0.06, r * 0.32, "#FFF2A6", "#E5B02B", "#8F610C", "#FFF9DA");
      findikCiz(k, r * 0.5, r * 0.06, r * 0.32, "#FFF2A6", "#E5B02B", "#8F610C", "#FFF9DA");
    } else if (deger === 1024) {
      // Yüklü traktör römorku
      k.fillStyle = "#F2C14E";
      k.fillRect(-r * 0.75, -r * 0.2, r * 1.15, r * 0.56);
      k.fillStyle = "#FFF4D6";
      k.fillRect(r * 0.36, -r * 0.45, r * 0.4, r * 0.8);
      for (const fx of [-r * 0.5, -r * 0.18, r * 0.12]) {
        findikCiz(k, fx, -r * 0.34, r * 0.25, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      }
      k.fillStyle = "#2E2B27";
      for (const wx of [-r * 0.42, r * 0.45]) {
        k.beginPath();
        k.arc(wx, r * 0.48, r * 0.26, 0, Math.PI * 2);
        k.fill();
      }
    } else {
      // 2048+ Duayeri Altın Fındık + Taç / Yıldız
      const par = k.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.05);
      par.addColorStop(0, "rgba(255,255,255,0.8)");
      par.addColorStop(1, "rgba(255,255,255,0)");
      k.fillStyle = par;
      k.beginPath();
      k.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      k.fill();
      findikCiz(k, 0, r * 0.14, r * 0.72, "#FFF8C4", "#F2BE2C", "#9C6708", "#FFFCE6");
      // Altın yıldız
      k.fillStyle = "#FFFFFF";
      k.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 0.36 : r * 0.14;
        const px = r * 0.42 + Math.cos(a) * rad;
        const py = -r * 0.44 + Math.sin(a) * rad;
        if (i === 0) k.moveTo(px, py);
        else k.lineTo(px, py);
      }
      k.closePath();
      k.fill();
    }

    k.restore();
  }

  // Giriş kartındaki 4 örnek taşı çiz
  const ORNEKLER = { t2: 2, t16: 16, t64: 64, t2048: 2048 };
  sahne.querySelectorAll(".oyun-aciklama canvas[data-resim]").forEach((c) => {
    const val = ORNEKLER[c.dataset.resim];
    if (!val) return;
    const s = 180;
    c.width = s;
    c.height = s;
    const k = c.getContext("2d");
    const st = tasStil(val);
    k.fillStyle = st.bg;
    k.strokeStyle = st.kenar;
    k.lineWidth = 8;
    k.beginPath();
    k.roundRect(12, 12, s - 24, s - 24, 28);
    k.fill();
    k.stroke();
    ikonCiz(k, val, s / 2, s / 2, 54);
  });

  // ---------- Web Audio (dosyasız ses efektleri) ----------
  let sesAcik = oku(SES_ANAHTARI) !== "0";
  let ac = null;

  function sesHazirla() {
    if (!sesAcik) return null;
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ac = new Ctx();
    }
    if (ac && ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  function ton(f1, f2, sure, tip, kazanc, gecikme) {
    const ctxS = sesHazirla();
    if (!ctxS) return;
    const t0 = ctxS.currentTime + (gecikme || 0);
    const osc = ctxS.createOscillator();
    const g = ctxS.createGain();
    osc.type = tip || "sine";
    osc.frequency.setValueAtTime(f1, t0);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + sure);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(kazanc || 0.13, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    osc.connect(g);
    g.connect(ctxS.destination);
    osc.start(t0);
    osc.stop(t0 + sure + 0.02);
  }

  const sesler = {
    kaydir() {
      ton(190, 240, 0.06, "sine", 0.06);
    },
    birlestir(deger) {
      const adim = Math.min(11, Math.round(Math.log2(deger)));
      const nota = 260 * Math.pow(1.11, adim);
      ton(nota, nota * 1.25, 0.12, "triangle", 0.13);
    },
    kazandi() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => ton(f, f, 0.24, "triangle", 0.14, i * 0.085));
    },
    bitis() {
      [392, 349, 311, 261].forEach((f, i) => ton(f, f, 0.2, "triangle", 0.11, i * 0.09));
    },
  };

  // ---------- DOM referansları ----------
  const elSkor = $("oyunSkor");
  const elRekor = $("oyunRekor");
  const elGeri = $("oyunGeri");
  const elSes = $("oyunSes");
  const elDuraklat = $("oyunDuraklat");
  const elGiris = $("oyunGiris");
  const elDurdu = $("oyunDurdu");
  const elKazandi = $("oyunKazandi");
  const elSonuc = $("oyunSonuc");
  const elBasla = $("oyunBasla");
  const elDevam = $("oyunDevam");
  const elYeniden = $("oyunYeniden");
  const elCik = $("oyunCik");
  const elSonsuz = $("oyunSonsuz");
  const elKazandiTekrar = $("kazandiTekrar");
  const elTekrar = $("oyunTekrar");
  const elPaylas = $("oyunPaylas");
  const elKapat = $("sonucKapat");
  const elGirisRekor = $("girisRekor");

  function sesDugmeGuncelle() {
    elSes.classList.toggle("kapali", !sesAcik);
    elSes.setAttribute("aria-pressed", String(sesAcik));
    elSes.setAttribute("aria-label", sesAcik ? "Sesi kapat" : "Sesi aç");
  }
  sesDugmeGuncelle();

  function rekorOku() {
    const n = parseInt(oku(REKOR_ANAHTARI), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function girisRekorGoster() {
    const r = rekorOku();
    if (r > 0) {
      elGirisRekor.textContent = "En yüksek skorun: " + r + " puan";
      elGirisRekor.hidden = false;
    } else {
      elGirisRekor.hidden = true;
    }
  }
  girisRekorGoster();

  // ---------- Boyutlandırma ----------
  let W = 960;
  let H = 540;
  let dpr = 1;
  let tahta = { x: 260, y: 78, b: 440, bosluk: 12, hucre: 95 };

  function olculendir() {
    const rect = sahne.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width));
    H = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let ustPay = W < 580 ? 78 : 84;
    let altPay = W < 580 ? 22 : 24;
    const yanPay = W < 580 ? 16 : 24;
    let maxB = Math.min(W - yanPay * 2, H - ustPay - altPay);
    // Yatay telefon: tahta, göstergelerle düğmelerin arasında ekran boyunca büyür
    const araB = Math.min(H - 24, W - 2 * 200);
    if (tamEkranMi.matches && H < 520 && araB > maxB) {
      maxB = araB;
      ustPay = altPay = 12;
    }
    const b = Math.max(140, Math.floor(maxB));
    const bosluk = Math.max(8, Math.round(b * 0.028));
    const hucre = (b - bosluk * (BOYUT + 1)) / BOYUT;
    tahta = {
      x: Math.round((W - b) / 2),
      y: Math.round(ustPay + (H - ustPay - altPay - b) / 2),
      b,
      bosluk,
      hucre,
    };
  }
  olculendir();
  if ("ResizeObserver" in window) new ResizeObserver(olculendir).observe(sahne);
  else window.addEventListener("resize", olculendir);

  // ---------- Oyun durumu ----------
  let durum = "giris"; // giris | oynuyor | durdu | kazandi | sonuc
  let izgara = [];
  let skor = 0;
  let rekor = rekorOku();
  let hamle = 0;
  let enBuyukTas = 2;
  let kazandiGosterildi = false;
  let oncekiDurum = null; // 1 adım geri alma için

  // Animasyonlar
  let animSuresi = 0;
  let kayanlar = [];   // { deger, r1, c1, r2, c2 }
  let yeniTaslar = []; // { r, c, t }
  let birlesenler = [];// { r, c, t }
  let parcaciklar = [];
  let yazilar = [];
  let sonKare = 0;

  function bosIzgara() {
    return Array.from({ length: BOYUT }, () => Array(BOYUT).fill(0));
  }

  function klonla(g) {
    return g.map((satir) => satir.slice());
  }

  function hucreMerkez(r, c) {
    return {
      x: tahta.x + tahta.bosluk + c * (tahta.hucre + tahta.bosluk) + tahta.hucre / 2,
      y: tahta.y + tahta.bosluk + r * (tahta.hucre + tahta.bosluk) + tahta.hucre / 2,
    };
  }

  function hudGuncelle() {
    if (skor > rekor) {
      rekor = skor;
      yaz(REKOR_ANAHTARI, String(rekor));
    }
    elSkor.textContent = String(skor);
    elRekor.textContent = String(rekor);
    elGeri.disabled = !oncekiDurum || durum !== "oynuyor";
  }

  function rastgeleTasEkle() {
    const boslar = [];
    for (let r = 0; r < BOYUT; r++) {
      for (let c = 0; c < BOYUT; c++) {
        if (izgara[r][c] === 0) boslar.push([r, c]);
      }
    }
    if (!boslar.length) return false;
    const [r, c] = boslar[Math.floor(Math.random() * boslar.length)];
    izgara[r][c] = Math.random() < 0.9 ? 2 : 4;
    yeniTaslar.push({ r, c, t: 0 });
    return true;
  }

  function hamleKaldiMi() {
    for (let r = 0; r < BOYUT; r++) {
      for (let c = 0; c < BOYUT; c++) {
        const v = izgara[r][c];
        if (v === 0) return true;
        if (r + 1 < BOYUT && izgara[r + 1][c] === v) return true;
        if (c + 1 < BOYUT && izgara[r][c + 1] === v) return true;
      }
    }
    return false;
  }

  function parcacikSac(x, y, renk, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = 45 + Math.random() * 130;
      parcaciklar.push({
        x, y,
        vx: Math.cos(a) * h,
        vy: Math.sin(a) * h - 20,
        r: 2.5 + Math.random() * 3.5,
        renk,
        omur: 0.36 + Math.random() * 0.24,
        max: 0.6,
      });
    }
  }

  function hamleYap(yon) {
    // yon: 'sol' | 'sag' | 'yukari' | 'asagi'
    if (durum !== "oynuyor") return;

    const yedekIzgara = klonla(izgara);
    const yedekSkor = skor;
    const yedekHamle = hamle;
    const yedekEnBuyuk = enBuyukTas;

    const yeni = bosIzgara();
    const yeniKayan = [];
    const yeniBirlesen = [];
    let hareketVar = false;
    let enYuksekBirlesme = 0;
    let kazanilan = 0;

    function cizgiIsle(koordinatlar) {
      const dolu = [];
      for (const [r, c] of koordinatlar) {
        if (izgara[r][c] !== 0) dolu.push({ r, c, v: izgara[r][c] });
      }
      let hedef = 0;
      let i = 0;
      while (i < dolu.length) {
        const [tr, tc] = koordinatlar[hedef];
        if (i + 1 < dolu.length && dolu[i].v === dolu[i + 1].v) {
          const nv = dolu[i].v * 2;
          yeni[tr][tc] = nv;
          kazanilan += nv;
          if (nv > enYuksekBirlesme) enYuksekBirlesme = nv;
          if (nv > enBuyukTas) enBuyukTas = nv;
          yeniKayan.push({ deger: dolu[i].v, r1: dolu[i].r, c1: dolu[i].c, r2: tr, c2: tc });
          yeniKayan.push({ deger: dolu[i + 1].v, r1: dolu[i + 1].r, c1: dolu[i + 1].c, r2: tr, c2: tc });
          yeniBirlesen.push({ r: tr, c: tc, t: 0, deger: nv });
          hareketVar = true;
          i += 2;
        } else {
          yeni[tr][tc] = dolu[i].v;
          if (dolu[i].r !== tr || dolu[i].c !== tc) hareketVar = true;
          yeniKayan.push({ deger: dolu[i].v, r1: dolu[i].r, c1: dolu[i].c, r2: tr, c2: tc });
          i += 1;
        }
        hedef++;
      }
    }

    for (let k = 0; k < BOYUT; k++) {
      const dizi = [];
      for (let j = 0; j < BOYUT; j++) {
        if (yon === "sol")    dizi.push([k, j]);
        if (yon === "sag")    dizi.push([k, BOYUT - 1 - j]);
        if (yon === "yukari") dizi.push([j, k]);
        if (yon === "asagi")  dizi.push([BOYUT - 1 - j, k]);
      }
      cizgiIsle(dizi);
    }

    if (!hareketVar) return;

    oncekiDurum = { izgara: yedekIzgara, skor: yedekSkor, hamle: yedekHamle, enBuyukTas: yedekEnBuyuk };
    izgara = yeni;
    skor += kazanilan;
    hamle++;
    kayanlar = azHareket ? [] : yeniKayan;
    animSuresi = azHareket ? 0 : KAYMA_SURESI;
    birlesenler = yeniBirlesen;

    rastgeleTasEkle();

    if (enYuksekBirlesme > 0) {
      sesler.birlestir(enYuksekBirlesme);
      for (const b of yeniBirlesen) {
        const m = hucreMerkez(b.r, b.c);
        const st = tasStil(b.deger);
        parcacikSac(m.x, m.y, st.bg, b.deger >= 64 ? 10 : 6);
        yazilar.push({ x: m.x, y: m.y - tahta.hucre * 0.25, metin: "+" + b.deger, renk: "#3E2605", omur: 0.72, max: 0.72 });
      }
    } else {
      sesler.kaydir();
    }

    hudGuncelle();

    if (enBuyukTas >= 2048 && !kazandiGosterildi) {
      kazandiGosterildi = true;
      durum = "kazandi";
      sesler.kazandi();
      elKazandi.hidden = false;
      $("kazandiBaslik").focus({ preventScroll: true });
      olay("2048_kazandi", { skor, hamle });
      return;
    }

    if (!hamleKaldiMi()) {
      setTimeout(() => {
        if (durum === "oynuyor" && !hamleKaldiMi()) oyunuBitir();
      }, 240);
    }
  }

  function geriAl() {
    if (!oncekiDurum || durum !== "oynuyor") return;
    izgara = oncekiDurum.izgara;
    skor = oncekiDurum.skor;
    hamle = oncekiDurum.hamle;
    enBuyukTas = oncekiDurum.enBuyukTas;
    oncekiDurum = null;
    kayanlar = [];
    birlesenler = [];
    yeniTaslar = [];
    animSuresi = 0;
    sesler.kaydir();
    hudGuncelle();
  }

  // ---------- Çizim ----------
  function tasCiz(x, y, boyut, deger, olcek) {
    const st = tasStil(deger);
    const s = boyut * (olcek || 1);
    const rx = x - s / 2;
    const ry = y - s / 2;
    const rad = Math.max(8, s * 0.14);

    ctx.save();
    // Hafif gölge
    ctx.fillStyle = "rgba(58, 38, 14, 0.16)";
    ctx.beginPath();
    ctx.roundRect(rx, ry + 3, s, s, rad);
    ctx.fill();

    // Taş yüzeyi
    ctx.fillStyle = st.bg;
    ctx.strokeStyle = st.kenar;
    ctx.lineWidth = Math.max(2, s * 0.032);
    ctx.beginPath();
    ctx.roundRect(rx, ry, s, s, rad);
    ctx.fill();
    ctx.stroke();

    // Üst sol hafif parlaklık
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.beginPath();
    ctx.roundRect(rx + 4, ry + 3, s - 8, s * 0.22, rad * 0.6);
    ctx.fill();

    // Fındık ikonu (üst orta)
    ikonCiz(ctx, deger, x, y - s * 0.13, s * 0.24);

    // Sayı (alt orta)
    const basamak = String(deger).length;
    const yaziBoy = Math.round(s * (basamak >= 4 ? 0.22 : basamak === 3 ? 0.25 : 0.28));
    ctx.fillStyle = st.yazi;
    ctx.font = "800 " + yaziBoy + "px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(deger), x, y + s * 0.26);

    // Küçük aşama etiketi (tahta yeterince büyükse)
    if (s >= 74) {
      ctx.globalAlpha = 0.78;
      ctx.font = "700 " + Math.max(9, Math.round(s * 0.115)) + "px Inter, sans-serif";
      ctx.fillText(st.ad, x, y + s * 0.42);
    }
    ctx.restore();
  }

  function ciz() {
    ctx.clearRect(0, 0, W, H);

    // 1. Arka plan: Sıcak Duayeri bahçe & hasır tonları
    const arka = ctx.createLinearGradient(0, 0, 0, H);
    arka.addColorStop(0, "#CFE3DC");
    arka.addColorStop(0.45, "#F2EAD0");
    arka.addColorStop(1, "#E5D4AA");
    ctx.fillStyle = arka;
    ctx.fillRect(0, 0, W, H);

    // İnce dekoratif hasır çizgileri
    ctx.strokeStyle = "rgba(130, 96, 48, 0.07)";
    ctx.lineWidth = 1;
    for (let y = 20; y < H; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 2. 4x4 Hasır Fındık Sepeti Çerçevesi
    ctx.save();
    ctx.fillStyle = "rgba(62, 39, 14, 0.18)";
    ctx.beginPath();
    ctx.roundRect(tahta.x - 4, tahta.y + 4, tahta.b + 8, tahta.b + 8, 22);
    ctx.fill();

    const tahtaGr = ctx.createLinearGradient(tahta.x, tahta.y, tahta.x, tahta.y + tahta.b);
    tahtaGr.addColorStop(0, "#A9743B");
    tahtaGr.addColorStop(1, "#8A5928");
    ctx.fillStyle = tahtaGr;
    ctx.strokeStyle = "#693F18";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tahta.x, tahta.y, tahta.b, tahta.b, 20);
    ctx.fill();
    ctx.stroke();

    // Boş hücre yuvaları
    ctx.fillStyle = "rgba(255, 244, 219, 0.24)";
    for (let r = 0; r < BOYUT; r++) {
      for (let c = 0; c < BOYUT; c++) {
        const hx = tahta.x + tahta.bosluk + c * (tahta.hucre + tahta.bosluk);
        const hy = tahta.y + tahta.bosluk + r * (tahta.hucre + tahta.bosluk);
        ctx.beginPath();
        ctx.roundRect(hx, hy, tahta.hucre, tahta.hucre, Math.max(8, tahta.hucre * 0.14));
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Taşlar (kayan animasyon varsa onları, yoksa güncel ızgarayı çiz)
    if (animSuresi > 0 && kayanlar.length) {
      const p = 1 - animSuresi / KAYMA_SURESI;
      const ease = 1 - Math.pow(1 - p, 3);
      for (const k of kayanlar) {
        const m1 = hucreMerkez(k.r1, k.c1);
        const m2 = hucreMerkez(k.r2, k.c2);
        const x = m1.x + (m2.x - m1.x) * ease;
        const y = m1.y + (m2.y - m1.y) * ease;
        tasCiz(x, y, tahta.hucre, k.deger, 1);
      }
    } else {
      for (let r = 0; r < BOYUT; r++) {
        for (let c = 0; c < BOYUT; c++) {
          const v = izgara[r][c];
          if (!v) continue;
          let olcek = 1;
          const yeni = yeniTaslar.find((y) => y.r === r && y.c === c);
          if (yeni && !azHareket) {
            const t = sinirla(yeni.t / 0.14, 0, 1);
            olcek = 0.25 + 0.75 * (1 - Math.pow(1 - t, 3));
          }
          const bir = birlesenler.find((b) => b.r === r && b.c === c);
          if (bir && !azHareket) {
            const t = sinirla(bir.t / 0.18, 0, 1);
            olcek = 1 + Math.sin(t * Math.PI) * 0.16;
          }
          const m = hucreMerkez(r, c);
          tasCiz(m.x, m.y, tahta.hucre, v, olcek);
        }
      }
    }

    // 4. Parçacıklar
    for (const p of parcaciklar) {
      ctx.globalAlpha = sinirla(p.omur / p.max, 0, 1);
      ctx.fillStyle = p.renk;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 5. Uçan puan yazıları
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const yz of yazilar) {
      ctx.save();
      ctx.globalAlpha = sinirla(yz.omur / yz.max, 0, 1);
      ctx.font = "800 18px Inter, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 251, 239, 0.94)";
      ctx.strokeText(yz.metin, yz.x, yz.y);
      ctx.fillStyle = yz.renk;
      ctx.fillText(yz.metin, yz.x, yz.y);
      ctx.restore();
    }
  }

  function guncelle(dt) {
    if (animSuresi > 0) {
      animSuresi = Math.max(0, animSuresi - dt);
      if (animSuresi === 0) kayanlar = [];
    } else {
      for (let i = yeniTaslar.length - 1; i >= 0; i--) {
        yeniTaslar[i].t += dt;
        if (yeniTaslar[i].t >= 0.16) yeniTaslar.splice(i, 1);
      }
      for (let i = birlesenler.length - 1; i >= 0; i--) {
        birlesenler[i].t += dt;
        if (birlesenler[i].t >= 0.2) birlesenler.splice(i, 1);
      }
    }

    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 280 * dt;
      p.omur -= dt;
      if (p.omur <= 0) parcaciklar.splice(i, 1);
    }

    for (let i = yazilar.length - 1; i >= 0; i--) {
      const yz = yazilar[i];
      yz.y -= 36 * dt;
      yz.omur -= dt;
      if (yz.omur <= 0) yazilar.splice(i, 1);
    }
  }

  function dongu(simdi) {
    const dt = sonKare ? Math.min(0.05, (simdi - sonKare) / 1000) : 0.016;
    sonKare = simdi;
    guncelle(dt);
    ciz();
    requestAnimationFrame(dongu);
  }

  // ---------- Ekran geçişleri ----------
  function tamEkranAyarla(acik) {
    document.documentElement.classList.toggle("oyun-tam-ekran", acik && tamEkranMi.matches);
    olculendir();
  }

  function baslat() {
    sesHazirla();
    durum = "oynuyor";
    izgara = bosIzgara();
    skor = 0;
    hamle = 0;
    enBuyukTas = 2;
    kazandiGosterildi = false;
    oncekiDurum = null;
    kayanlar = [];
    yeniTaslar = [];
    birlesenler = [];
    parcaciklar = [];
    yazilar = [];
    animSuresi = 0;

    rastgeleTasEkle();
    rastgeleTasEkle();
    for (let r = 0; r < BOYUT; r++) {
      for (let c = 0; c < BOYUT; c++) {
        if (izgara[r][c] > enBuyukTas) enBuyukTas = izgara[r][c];
      }
    }

    elGiris.hidden = true;
    elDurdu.hidden = true;
    elKazandi.hidden = true;
    elSonuc.hidden = true;
    sahne.classList.add("oynaniyor");
    tamEkranAyarla(true);
    hudGuncelle();
    sahne.focus({ preventScroll: true });
    olay("2048_basla");
  }

  function duraklat() {
    if (durum !== "oynuyor") return;
    durum = "durdu";
    elDurdu.hidden = false;
    elDevam.focus({ preventScroll: true });
  }

  function devamEt() {
    if (durum !== "durdu" && durum !== "kazandi") return;
    durum = "oynuyor";
    elDurdu.hidden = true;
    elKazandi.hidden = true;
    sahne.focus({ preventScroll: true });
    hudGuncelle();
  }

  function cikis() {
    durum = "giris";
    sahne.classList.remove("oynaniyor");
    tamEkranAyarla(false);
    elDurdu.hidden = true;
    elKazandi.hidden = true;
    elSonuc.hidden = true;
    elGiris.hidden = false;
    girisRekorGoster();
  }

  function oyunuBitir() {
    durum = "sonuc";
    sahne.classList.remove("oynaniyor");
    tamEkranAyarla(false);
    sesler.bitis();

    const eskiRekor = rekorOku();
    const yeniRekor = skor >= eskiRekor && skor > 0;
    if (skor > eskiRekor) {
      rekor = skor;
      yaz(REKOR_ANAHTARI, String(skor));
    }

    const [, unvan, not] = UNVANLAR.find(([esik]) => skor >= esik) || UNVANLAR[UNVANLAR.length - 1];
    $("sonucUnvan").textContent = unvan;
    $("sonucNot").textContent = not;
    $("sonucSkor").textContent = String(skor);
    $("sonucYeniRekor").hidden = !yeniRekor;
    $("sonucTas").textContent = String(enBuyukTas);
    $("sonucHamle").textContent = String(hamle);
    $("sonucRekor").textContent = String(rekor);

    elSonuc.hidden = false;
    $("sonucUnvan").focus({ preventScroll: true });
    olay("2048_bitis", { skor, enBuyukTas, hamle });
  }

  // ---------- Girdi (Klavye + Dokunmatik / Fare kaydırma) ----------
  let basX = 0;
  let basY = 0;
  let surukleniyor = false;

  canvas.addEventListener("pointerdown", (ev) => {
    if (durum !== "oynuyor") return;
    ev.preventDefault();
    basX = ev.clientX;
    basY = ev.clientY;
    surukleniyor = true;
  });

  window.addEventListener("pointerup", (ev) => {
    if (!surukleniyor || durum !== "oynuyor") { surukleniyor = false; return; }
    surukleniyor = false;
    const dx = ev.clientX - basX;
    const dy = ev.clientY - basY;
    const esik = 26;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < esik) return;
    if (Math.abs(dx) > Math.abs(dy)) hamleYap(dx > 0 ? "sag" : "sol");
    else hamleYap(dy > 0 ? "asagi" : "yukari");
  });

  window.addEventListener("pointercancel", () => { surukleniyor = false; });

  window.addEventListener("keydown", (ev) => {
    if (durum === "oynuyor") {
      if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") { ev.preventDefault(); hamleYap("sol"); }
      else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") { ev.preventDefault(); hamleYap("sag"); }
      else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") { ev.preventDefault(); hamleYap("yukari"); }
      else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") { ev.preventDefault(); hamleYap("asagi"); }
      else if (ev.key === "z" || ev.key === "Z" || ev.key === "Backspace") { ev.preventDefault(); geriAl(); }
      else if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); duraklat(); }
      else if (ev.key === "m" || ev.key === "M") { elSes.click(); }
    } else if (durum === "durdu" && (ev.key === "Escape" || ev.key === "p" || ev.key === "P")) {
      ev.preventDefault();
      devamEt();
    }
  });

  elSes.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesDugmeGuncelle();
    if (sesAcik) sesHazirla();
  });

  elGeri.addEventListener("click", geriAl);
  elDuraklat.addEventListener("click", duraklat);
  const elUstCik = $("oyunKapat");
  if (elUstCik) elUstCik.addEventListener("click", cikis);
  elBasla.addEventListener("click", baslat);
  elDevam.addEventListener("click", devamEt);
  elYeniden.addEventListener("click", baslat);
  elCik.addEventListener("click", cikis);
  elSonsuz.addEventListener("click", devamEt);
  elKazandiTekrar.addEventListener("click", baslat);
  elTekrar.addEventListener("click", baslat);
  elKapat.addEventListener("click", cikis);

  elPaylas.addEventListener("click", async () => {
    const metin = "Duayeri Fındık Sepeti 2048 oyununda " + skor + " puan yaptım (en büyük taş: " + enBuyukTas + ")! Sen 2048'e ulaşabilir misin?";
    const url = location.origin + location.pathname;
    olay("2048_paylas", { skor, enBuyukTas });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Duayeri Fındık — Fındık Sepeti 2048", text: metin, url });
        return;
      } catch (e) { /* iptal */ }
    }
    try {
      await navigator.clipboard.writeText(metin + " " + url);
      const eski = elPaylas.textContent;
      elPaylas.textContent = "Bağlantı Kopyalandı!";
      setTimeout(() => { elPaylas.textContent = eski; }, 2200);
    } catch (e) { /* pano kapalı */ }
  });

  // Giriş ekranında arka planda örnek dolu bir sepet görünsün
  izgara = [
    [2, 4, 8, 16],
    [0, 32, 64, 128],
    [4, 2, 256, 512],
    [0, 0, 1024, 2048],
  ];
  elBasla.disabled = false;
  requestAnimationFrame(dongu);
})();
