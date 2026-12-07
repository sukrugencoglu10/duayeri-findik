/* ==========================================================================
   DUAYERİ FINDIK — FINDIK HAFIZA KARTLARI MİNİ OYUNU (hafiza.html)
   Kütüphane ve görsel dosyası kullanmaz; her şey canvas üzerine çizilir.
   Yayında hafiza.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const sahne = $("oyunSahne");
  if (!sahne) return;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  // ---------- Ayarlar ----------
  const SEVIYELER = {
    kolay:  { cift: 6,  yatay: [4, 3], dikey: [3, 4], bonus: 300 },
    klasik: { cift: 8,  yatay: [4, 4], dikey: [4, 4], bonus: 500 },
    usta:   { cift: 10, yatay: [5, 4], dikey: [4, 5], bonus: 750 },
  };
  const ONIZLEME_SURESI = 1.1; // sn: başlangıçta kartları kısa göster
  const REKOR_ANAHTARI = "duayeri-hafiza-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const UNVANLAR = [
    [2200, "Duayeri Hafıza Şampiyonu", "Tek bir fındığı bile unutmadın!"],
    [1400, "Harman Dehası", "Keskin hafıza, tertemiz seri!"],
    [850,  "Keskin Göz", "Çok iyi gidiyorsun, bir turda rekor gelir."],
    [0,    "Bahçe Çırağı", "Isındın artık, bir daha dene!"],
  ];

  const SEMBOLLER = [
    { id: "findik",  ad: "Fındık",   renk: "#F7E9CF" },
    { id: "cotanak", ad: "Çotanak",  renk: "#E1EED6" },
    { id: "altin",   ad: "Altın",    renk: "#FCF1C4" },
    { id: "sepet",   ad: "Sepet",    renk: "#F5DFC6" },
    { id: "cuval",   ad: "Çuval",    renk: "#EDE0CC" },
    { id: "patoz",   ad: "Patoz",    renk: "#F7DCD6" },
    { id: "tirpan",  ad: "Tırpan",   renk: "#DCEEE2" },
    { id: "makas",   ad: "Budama",   renk: "#E6E4F2" },
    { id: "gunes",   ad: "Güneş",    renk: "#FDEEC8" },
    { id: "yaprak",  ad: "Yaprak",   renk: "#DDF0D8" },
  ];

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, veri || {});
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- İkon Çizimleri ----------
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
    k.lineWidth = Math.max(1.2, r * 0.08);
    k.stroke();
    k.beginPath();
    k.ellipse(0, -r * 0.62, r * 0.54, r * 0.24, 0, 0, Math.PI * 2);
    k.fillStyle = sap;
    k.fill();
    k.restore();
  }

  function sembolCiz(k, id, cx, cy, r) {
    k.save();
    k.translate(cx, cy);
    k.lineCap = k.lineJoin = "round";

    if (id === "findik") {
      findikCiz(k, 0, 0, r * 0.84, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
    } else if (id === "cotanak") {
      k.fillStyle = "#4A7A32";
      for (let i = -1; i <= 1; i++) {
        k.beginPath();
        k.ellipse(i * r * 0.36, -r * 0.22, r * 0.35, r * 0.58, i * 0.34, 0, Math.PI * 2);
        k.fill();
      }
      findikCiz(k, -r * 0.36, r * 0.22, r * 0.44, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, r * 0.36, r * 0.22, r * 0.44, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, 0, r * 0.32, r * 0.48, "#EEBA78", "#BA7235", "#693816", "#F2DFB8");
    } else if (id === "altin") {
      const par = k.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.05);
      par.addColorStop(0, "rgba(255, 220, 90, 0.7)");
      par.addColorStop(1, "rgba(255, 220, 90, 0)");
      k.fillStyle = par;
      k.beginPath();
      k.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      k.fill();
      findikCiz(k, 0, r * 0.08, r * 0.78, "#FFF8C4", "#F2BE2C", "#9C6708", "#FFFCE6");
      k.fillStyle = "#FFFFFF";
      k.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 0.34 : r * 0.12;
        const px = r * 0.46 + Math.cos(a) * rad;
        const py = -r * 0.46 + Math.sin(a) * rad;
        if (i === 0) k.moveTo(px, py);
        else k.lineTo(px, py);
      }
      k.closePath();
      k.fill();
    } else if (id === "sepet") {
      k.strokeStyle = "#8F5C2C";
      k.lineWidth = Math.max(2.2, r * 0.14);
      k.beginPath();
      k.arc(0, -r * 0.08, r * 0.56, Math.PI, Math.PI * 2);
      k.stroke();
      findikCiz(k, -r * 0.28, -r * 0.06, r * 0.34, "#EEBA78", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, r * 0.28, -r * 0.06, r * 0.34, "#EEBA78", "#B06931", "#693816", "#EED6AE");
      findikCiz(k, 0, -r * 0.12, r * 0.36, "#F5CA82", "#C27534", "#693816", "#F2DFB8");
      k.fillStyle = "#C68B4C";
      k.beginPath();
      k.moveTo(-r * 0.78, 0);
      k.lineTo(r * 0.78, 0);
      k.lineTo(r * 0.58, r * 0.76);
      k.lineTo(-r * 0.58, r * 0.76);
      k.closePath();
      k.fill();
      k.strokeStyle = "#7D4C1E";
      k.lineWidth = Math.max(1.5, r * 0.09);
      k.stroke();
    } else if (id === "cuval") {
      k.fillStyle = "#D4A86E";
      k.beginPath();
      k.moveTo(-r * 0.52, -r * 0.68);
      k.lineTo(r * 0.52, -r * 0.68);
      k.lineTo(r * 0.72, r * 0.7);
      k.quadraticCurveTo(0, r * 0.86, -r * 0.72, r * 0.7);
      k.closePath();
      k.fill();
      k.strokeStyle = "#6B421B";
      k.lineWidth = Math.max(1.6, r * 0.09);
      k.stroke();
      k.strokeStyle = "#B83B28";
      k.lineWidth = Math.max(2.2, r * 0.12);
      k.beginPath();
      k.moveTo(-r * 0.48, -r * 0.36);
      k.lineTo(r * 0.48, -r * 0.36);
      k.stroke();
      findikCiz(k, 0, r * 0.18, r * 0.38, "#E5AB6B", "#B06931", "#693816", "#EED6AE");
    } else if (id === "patoz") {
      // Kırmızı patoz gövdesi + kasnak + egzoz
      k.fillStyle = "#525954";
      k.fillRect(r * 0.4, -r * 0.62, r * 0.36, r * 0.22);
      k.fillStyle = "#B83B28";
      k.strokeStyle = "#691E13";
      k.lineWidth = Math.max(1.6, r * 0.09);
      k.beginPath();
      k.roundRect(-r * 0.78, -r * 0.42, r * 1.46, r * 0.86, r * 0.16);
      k.fill();
      k.stroke();
      k.fillStyle = "#3A403C";
      k.beginPath();
      k.arc(-r * 0.35, r * 0.12, r * 0.3, 0, Math.PI * 2);
      k.fill();
      k.fillStyle = "#F2C14E";
      k.beginPath();
      k.arc(-r * 0.35, r * 0.12, r * 0.11, 0, Math.PI * 2);
      k.fill();
      k.fillStyle = "#F5E2B8";
      k.fillRect(r * 0.08, -r * 0.14, r * 0.44, r * 0.24);
    } else if (id === "tirpan") {
      // Tırpan şaftı + dönen bıçak + yeşil otlar
      k.strokeStyle = "#5B8E3E";
      k.lineWidth = Math.max(2.2, r * 0.13);
      for (const ox of [-r * 0.45, -r * 0.15, r * 0.18]) {
        k.beginPath();
        k.moveTo(ox, r * 0.75);
        k.quadraticCurveTo(ox - r * 0.15, r * 0.3, ox + r * 0.05, r * 0.15);
        k.stroke();
      }
      k.strokeStyle = "#5A605C";
      k.lineWidth = Math.max(3, r * 0.16);
      k.beginPath();
      k.moveTo(r * 0.65, -r * 0.72);
      k.lineTo(-r * 0.25, r * 0.32);
      k.stroke();
      k.fillStyle = "#D95D24";
      k.beginPath();
      k.roundRect(r * 0.28, -r * 0.78, r * 0.48, r * 0.34, r * 0.1);
      k.fill();
      k.fillStyle = "#B8C0C4";
      k.strokeStyle = "#485054";
      k.lineWidth = 1.6;
      k.beginPath();
      k.ellipse(-r * 0.28, r * 0.38, r * 0.44, r * 0.16, -0.2, 0, Math.PI * 2);
      k.fill();
      k.stroke();
    } else if (id === "makas") {
      // Budama makası
      k.strokeStyle = "#6C7478";
      k.lineWidth = Math.max(3, r * 0.18);
      k.beginPath();
      k.moveTo(-r * 0.1, 0);
      k.quadraticCurveTo(-r * 0.35, -r * 0.55, r * 0.05, -r * 0.78);
      k.moveTo(r * 0.1, 0);
      k.quadraticCurveTo(r * 0.35, -r * 0.55, -r * 0.05, -r * 0.78);
      k.stroke();
      k.strokeStyle = "#C94A29";
      k.lineWidth = Math.max(3.5, r * 0.22);
      k.beginPath();
      k.moveTo(-r * 0.06, r * 0.06);
      k.quadraticCurveTo(-r * 0.45, r * 0.42, -r * 0.32, r * 0.76);
      k.moveTo(r * 0.06, r * 0.06);
      k.quadraticCurveTo(r * 0.45, r * 0.42, r * 0.32, r * 0.76);
      k.stroke();
      k.fillStyle = "#2E3336";
      k.beginPath();
      k.arc(0, 0, r * 0.12, 0, Math.PI * 2);
      k.fill();
    } else if (id === "gunes") {
      // Karadeniz tepeleri + altın güneş
      k.fillStyle = "#F5BA2E";
      k.beginPath();
      k.arc(0, -r * 0.24, r * 0.42, 0, Math.PI * 2);
      k.fill();
      k.strokeStyle = "#E59D12";
      k.lineWidth = Math.max(2, r * 0.11);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        k.beginPath();
        k.moveTo(Math.cos(a) * r * 0.54, -r * 0.24 + Math.sin(a) * r * 0.54);
        k.lineTo(Math.cos(a) * r * 0.72, -r * 0.24 + Math.sin(a) * r * 0.72);
        k.stroke();
      }
      k.fillStyle = "#5F8A42";
      k.beginPath();
      k.moveTo(-r * 0.85, r * 0.65);
      k.quadraticCurveTo(-r * 0.25, r * 0.05, r * 0.2, r * 0.48);
      k.quadraticCurveTo(r * 0.55, r * 0.18, r * 0.85, r * 0.65);
      k.closePath();
      k.fill();
    } else {
      // Fındık yaprağı
      k.fillStyle = "#5D9240";
      k.strokeStyle = "#2F5420";
      k.lineWidth = Math.max(1.8, r * 0.1);
      k.beginPath();
      k.moveTo(0, -r * 0.82);
      k.bezierCurveTo(r * 0.72, -r * 0.55, r * 0.78, r * 0.35, 0, r * 0.74);
      k.bezierCurveTo(-r * 0.78, r * 0.35, -r * 0.72, -r * 0.55, 0, -r * 0.82);
      k.fill();
      k.stroke();
      k.strokeStyle = "#9AC873";
      k.lineWidth = Math.max(1.6, r * 0.09);
      k.beginPath();
      k.moveTo(0, -r * 0.62);
      k.lineTo(0, r * 0.82);
      k.moveTo(0, -r * 0.2);
      k.lineTo(r * 0.34, -r * 0.42);
      k.moveTo(0, -r * 0.1);
      k.lineTo(-r * 0.34, -r * 0.32);
      k.moveTo(0, r * 0.2);
      k.lineTo(r * 0.36, 0);
      k.moveTo(0, r * 0.28);
      k.lineTo(-r * 0.36, r * 0.08);
      k.stroke();
    }

    k.restore();
  }

  // Giriş kartındaki 4 örnek ikonu çiz
  sahne.querySelectorAll(".oyun-aciklama canvas[data-resim]").forEach((c) => {
    const id = c.dataset.resim;
    const s = 180;
    c.width = s;
    c.height = s;
    const k = c.getContext("2d");
    const sembol = SEMBOLLER.find((x) => x.id === id) || SEMBOLLER[0];
    k.fillStyle = sembol.renk;
    k.strokeStyle = "#C8B38A";
    k.lineWidth = 8;
    k.beginPath();
    k.roundRect(12, 12, s - 24, s - 24, 28);
    k.fill();
    k.stroke();
    sembolCiz(k, id, s / 2, s / 2, 54);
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
    cevir() {
      ton(310, 440, 0.06, "sine", 0.08);
    },
    eslesti(seri) {
      const baz = 440 * Math.pow(1.08, Math.min(seri, 8));
      ton(baz, baz, 0.11, "triangle", 0.13, 0);
      ton(baz * 1.25, baz * 1.25, 0.16, "triangle", 0.14, 0.07);
    },
    yanlis() {
      ton(210, 165, 0.14, "sine", 0.1);
    },
    bitis() {
      [523, 659, 784, 1046].forEach((f, i) => ton(f, f, 0.22, "triangle", 0.13, i * 0.09));
    },
  };

  // ---------- DOM referansları ----------
  const elSkor = $("oyunSkor");
  const elHamle = $("oyunHamle");
  const elSure = $("oyunSure");
  const elCarpan = $("oyunCarpan");
  const elSes = $("oyunSes");
  const elDuraklat = $("oyunDuraklat");
  const elGiris = $("oyunGiris");
  const elDurdu = $("oyunDurdu");
  const elSonuc = $("oyunSonuc");
  const elBasla = $("oyunBasla");
  const elDevam = $("oyunDevam");
  const elYeniden = $("oyunYeniden");
  const elCik = $("oyunCik");
  const elTekrar = $("oyunTekrar");
  const elPaylas = $("oyunPaylas");
  const elKapat = $("sonucKapat");
  const elGirisRekor = $("girisRekor");
  const seviyeButonlari = sahne.querySelectorAll(".oyun-seviye button");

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

  function sureBicimle(sn) {
    const t = Math.floor(sn);
    const dk = Math.floor(t / 60);
    const s = t % 60;
    return dk + ":" + (s < 10 ? "0" : "") + s;
  }

  // ---------- Oyun durumu ----------
  let seciliSeviye = "klasik";
  let durum = "giris"; // giris | onizleme | oynuyor | durdu | sonuc
  let kartlar = [];
  let aciklar = [];
  let kilitKalan = 0;
  let onizlemeKalan = 0;
  let skor = 0;
  let hamle = 0;
  let seri = 0;
  let gecenSure = 0;
  let odakIndeks = -1;
  let parcaciklar = [];
  let yazilar = [];
  let sonKare = 0;

  let W = 960;
  let H = 540;
  let dpr = 1;
  let sutun = 4;
  let satir = 4;
  let kisaYatay = false;
  let kartKutu = { x: 0, y: 0, g: 100, yk: 100, bosluk: 12 };

  function duzenHesapla() {
    const sev = SEVIYELER[seciliSeviye];
    const dikeyMi = H > W * 1.05;
    // Yatay telefonda yükseklik az: kartlar iki uzun sıraya dizilir, yoksa çok küçülür
    kisaYatay = tamEkranMi.matches && !dikeyMi && H < 520 && W > H * 1.5;
    [sutun, satir] = dikeyMi ? sev.dikey : kisaYatay ? [sev.cift, 2] : sev.yatay;

    const ustPay = kisaYatay ? 64 : W < 580 ? 78 : 84;
    const altPay = kisaYatay ? 14 : W < 580 ? 20 : 24;
    const yanPay = W < 580 ? 16 : 32;
    const alanG = W - yanPay * 2;
    const alanY = H - ustPay - altPay;
    const bosluk = Math.max(8, Math.round(Math.min(alanG, alanY) * 0.028));

    const maxKartG = (alanG - bosluk * (sutun - 1)) / sutun;
    const maxKartY = (alanY - bosluk * (satir - 1)) / satir;
    // Kart oranı ~0.88 (hafif dikey/kare)
    let g = Math.min(maxKartG, maxKartY * 0.92);
    let yk = Math.min(maxKartY, g / 0.88);
    g = Math.floor(g);
    yk = Math.floor(yk);

    const toplamG = sutun * g + (sutun - 1) * bosluk;
    const toplamY = satir * yk + (satir - 1) * bosluk;
    kartKutu = {
      x: Math.round((W - toplamG) / 2),
      y: Math.round(ustPay + (alanY - toplamY) / 2),
      g,
      yk,
      bosluk,
    };
  }

  function olculendir() {
    const rect = sahne.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width));
    H = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    duzenHesapla();
  }
  olculendir();
  if ("ResizeObserver" in window) new ResizeObserver(olculendir).observe(sahne);
  else window.addEventListener("resize", olculendir);

  function kartKonumu(i) {
    const r = Math.floor(i / sutun);
    const c = i % sutun;
    return {
      x: kartKutu.x + c * (kartKutu.g + kartKutu.bosluk),
      y: kartKutu.y + r * (kartKutu.yk + kartKutu.bosluk),
    };
  }

  function karistir(dizi) {
    for (let i = dizi.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = dizi[i];
      dizi[i] = dizi[j];
      dizi[j] = tmp;
    }
    return dizi;
  }

  function desteHazirla() {
    const sev = SEVIYELER[seciliSeviye];
    const secilen = karistir(SEMBOLLER.slice()).slice(0, sev.cift);
    const ciftler = [];
    for (const s of secilen) {
      ciftler.push({ sembol: s, acik: false, eslesti: false, aciklik: 1, hedef: 1, zipla: 0 });
      ciftler.push({ sembol: s, acik: false, eslesti: false, aciklik: 1, hedef: 1, zipla: 0 });
    }
    kartlar = karistir(ciftler);
    duzenHesapla();
  }

  function hudGuncelle() {
    elSkor.textContent = String(skor);
    elHamle.textContent = String(hamle);
    elSure.textContent = sureBicimle(gecenSure);
    elCarpan.textContent = "×" + Math.max(1, seri);
    elCarpan.classList.toggle("acik", seri > 1);
  }

  function parcacikSac(x, y, renk, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = 45 + Math.random() * 140;
      parcaciklar.push({
        x, y,
        vx: Math.cos(a) * h,
        vy: Math.sin(a) * h - 25,
        r: 2.5 + Math.random() * 3.5,
        renk,
        omur: 0.38 + Math.random() * 0.25,
        max: 0.63,
      });
    }
  }

  function kartSec(idx) {
    if (durum !== "oynuyor" || kilitKalan > 0) return;
    const k = kartlar[idx];
    if (!k || k.acik || k.eslesti) return;

    k.acik = true;
    k.hedef = 1;
    aciklar.push(idx);
    sesler.cevir();

    if (aciklar.length === 2) {
      hamle++;
      const [i1, i2] = aciklar;
      const k1 = kartlar[i1];
      const k2 = kartlar[i2];

      if (k1.sembol.id === k2.sembol.id) {
        k1.eslesti = true;
        k2.eslesti = true;
        k1.zipla = 1;
        k2.zipla = 1;
        seri++;
        const kazanc = 100 * seri;
        skor += kazanc;
        sesler.eslesti(seri);

        const p1 = kartKonumu(i1);
        const p2 = kartKonumu(i2);
        parcacikSac(p1.x + kartKutu.g / 2, p1.y + kartKutu.yk / 2, "#F2C12E", 8);
        parcacikSac(p2.x + kartKutu.g / 2, p2.y + kartKutu.yk / 2, "#F2C12E", 8);
        yazilar.push({
          x: (p1.x + p2.x + kartKutu.g) / 2,
          y: Math.min(p1.y, p2.y) + kartKutu.yk * 0.3,
          metin: "+" + kazanc + (seri > 1 ? " ×" + seri : ""),
          renk: "#2B6B2E",
          omur: 0.9,
          max: 0.9,
        });

        aciklar = [];
        hudGuncelle();

        if (kartlar.every((x) => x.eslesti)) {
          setTimeout(() => {
            if (durum === "oynuyor") oyunuBitir();
          }, 420);
        }
      } else {
        seri = 0;
        kilitKalan = 0.68;
        sesler.yanlis();
        hudGuncelle();
      }
    }
  }

  // ---------- Güncelleme ----------
  function guncelle(dt) {
    if (durum === "onizleme") {
      onizlemeKalan -= dt;
      if (onizlemeKalan <= 0) {
        durum = "oynuyor";
        for (const k of kartlar) k.hedef = 0;
      }
    } else if (durum === "oynuyor") {
      gecenSure += dt;
      if (kilitKalan > 0) {
        kilitKalan -= dt;
        if (kilitKalan <= 0 && aciklar.length === 2) {
          for (const i of aciklar) {
            kartlar[i].acik = false;
            kartlar[i].hedef = 0;
          }
          aciklar = [];
        }
      }
      hudGuncelle();
    }

    // Kart çevirme ve zıplama animasyonları
    const hiz = azHareket ? 30 : 7.5;
    for (const k of kartlar) {
      if (k.aciklik < k.hedef) k.aciklik = Math.min(k.hedef, k.aciklik + dt * hiz);
      else if (k.aciklik > k.hedef) k.aciklik = Math.max(k.hedef, k.aciklik - dt * hiz);
      if (k.zipla > 0) k.zipla = Math.max(0, k.zipla - dt * 3.8);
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

  // ---------- Çizim ----------
  function kartCiz(i) {
    const k = kartlar[i];
    const p = kartKonumu(i);
    const cx = p.x + kartKutu.g / 2;
    const cy = p.y + kartKutu.yk / 2;
    const rad = Math.max(10, Math.min(kartKutu.g, kartKutu.yk) * 0.14);

    // 3D çevirme genişlik ölçeği
    const sx = Math.max(0.04, Math.abs(Math.cos(k.aciklik * Math.PI)));
    const onYuz = k.aciklik >= 0.5;
    const ziplaOlcek = k.zipla > 0 && !azHareket ? 1 + Math.sin(k.zipla * Math.PI) * 0.1 : 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx * ziplaOlcek, ziplaOlcek);

    // Gölge
    ctx.fillStyle = "rgba(44, 30, 12, 0.16)";
    ctx.beginPath();
    ctx.roundRect(-kartKutu.g / 2, -kartKutu.yk / 2 + 3, kartKutu.g, kartKutu.yk, rad);
    ctx.fill();

    if (!onYuz) {
      // Kart arkası: Duayeri orman yeşili + altın çerçeve + fındık amblemi
      const gr = ctx.createLinearGradient(0, -kartKutu.yk / 2, 0, kartKutu.yk / 2);
      gr.addColorStop(0, "#355E3B");
      gr.addColorStop(1, "#244229");
      ctx.fillStyle = gr;
      ctx.strokeStyle = odakIndeks === i ? "#F2C12E" : "#C59D53";
      ctx.lineWidth = odakIndeks === i ? 4 : 2.5;
      ctx.beginPath();
      ctx.roundRect(-kartKutu.g / 2, -kartKutu.yk / 2, kartKutu.g, kartKutu.yk, rad);
      ctx.fill();
      ctx.stroke();

      // İç altın ince çerçeve
      ctx.strokeStyle = "rgba(242, 206, 130, 0.35)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-kartKutu.g / 2 + 7, -kartKutu.yk / 2 + 7, kartKutu.g - 14, kartKutu.yk - 14, Math.max(6, rad - 4));
      ctx.stroke();

      // Ortada küçük fındık silüeti
      findikCiz(ctx, 0, 0, Math.min(kartKutu.g, kartKutu.yk) * 0.2, "#F2CE82", "#C99642", "#754E14", "#FFF2CF");
    } else {
      // Kart önü: Pastel arka plan + özel çizim + Türkçe etiket
      ctx.fillStyle = k.eslesti ? "#FFFDF2" : k.sembol.renk;
      ctx.strokeStyle = k.eslesti ? "#D4A024" : (odakIndeks === i ? "#2E5233" : "#C7B28B");
      ctx.lineWidth = k.eslesti ? 3.2 : (odakIndeks === i ? 3.5 : 2.2);
      ctx.beginPath();
      ctx.roundRect(-kartKutu.g / 2, -kartKutu.yk / 2, kartKutu.g, kartKutu.yk, rad);
      ctx.fill();
      ctx.stroke();

      const ikonR = Math.min(kartKutu.g, kartKutu.yk) * 0.3;
      sembolCiz(ctx, k.sembol.id, 0, -kartKutu.yk * 0.08, ikonR);

      // Etiket
      if (kartKutu.yk >= 68) {
        ctx.fillStyle = "#3E2C18";
        ctx.font = "700 " + Math.max(10, Math.round(kartKutu.g * 0.145)) + "px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(k.sembol.ad, 0, kartKutu.yk * 0.34);
      }

      // Eşleşti rozeti
      if (k.eslesti) {
        const bx = kartKutu.g / 2 - 14;
        const by = -kartKutu.yk / 2 + 14;
        ctx.fillStyle = "#3E7A4B";
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(bx - 4, by);
        ctx.lineTo(bx - 1, by + 3);
        ctx.lineTo(bx + 4.5, by - 3);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function ciz() {
    ctx.clearRect(0, 0, W, H);

    // Arka plan: Sıcak ahşap/hasır masa
    const arka = ctx.createLinearGradient(0, 0, 0, H);
    arka.addColorStop(0, "#CFE3DC");
    arka.addColorStop(0.45, "#F2EAD0");
    arka.addColorStop(1, "#E3D0A4");
    ctx.fillStyle = arka;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < kartlar.length; i++) kartCiz(i);

    // Önizleme ipucu bandı
    if (durum === "onizleme") {
      ctx.save();
      ctx.fillStyle = "rgba(46, 82, 51, 0.88)";
      ctx.beginPath();
      const bantY = kisaYatay ? 11 : H - 46; // yatay telefonda üst satırın ortası boş
      ctx.roundRect(W / 2 - 120, bantY, 240, 34, 17);
      ctx.fill();
      ctx.fillStyle = "#FFFBEF";
      ctx.font = "700 14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Kartlara göz at! Başlıyor...", W / 2, bantY + 17);
      ctx.restore();
    }

    for (const p of parcaciklar) {
      ctx.globalAlpha = sinirla(p.omur / p.max, 0, 1);
      ctx.fillStyle = p.renk;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const yz of yazilar) {
      ctx.save();
      ctx.globalAlpha = sinirla(yz.omur / yz.max, 0, 1);
      ctx.font = "800 20px Inter, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 251, 239, 0.94)";
      ctx.strokeText(yz.metin, yz.x, yz.y);
      ctx.fillStyle = yz.renk;
      ctx.fillText(yz.metin, yz.x, yz.y);
      ctx.restore();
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
    desteHazirla();
    durum = "onizleme";
    onizlemeKalan = ONIZLEME_SURESI;
    aciklar = [];
    kilitKalan = 0;
    skor = 0;
    hamle = 0;
    seri = 0;
    gecenSure = 0;
    odakIndeks = -1;
    parcaciklar = [];
    yazilar = [];

    elGiris.hidden = true;
    elDurdu.hidden = true;
    elSonuc.hidden = true;
    sahne.classList.add("oynaniyor");
    tamEkranAyarla(true);
    hudGuncelle();
    sahne.focus({ preventScroll: true });
    olay("hafiza_basla", { seviye: seciliSeviye });
  }

  function duraklat() {
    if (durum !== "oynuyor" && durum !== "onizleme") return;
    durum = "durdu";
    elDurdu.hidden = false;
    elDevam.focus({ preventScroll: true });
  }

  function devamEt() {
    if (durum !== "durdu") return;
    durum = onizlemeKalan > 0 ? "onizleme" : "oynuyor";
    elDurdu.hidden = true;
    sonKare = performance.now();
    sahne.focus({ preventScroll: true });
  }

  function cikis() {
    durum = "giris";
    sahne.classList.remove("oynaniyor");
    tamEkranAyarla(false);
    elDurdu.hidden = true;
    elSonuc.hidden = true;
    elGiris.hidden = false;
    girisRekorGoster();
  }

  function oyunuBitir() {
    durum = "sonuc";
    sahne.classList.remove("oynaniyor");
    tamEkranAyarla(false);
    sesler.bitis();

    // Hız & verimlilik bonusu
    const sev = SEVIYELER[seciliSeviye];
    const hizBonusu = Math.max(0, Math.round(sev.bonus - gecenSure * 4));
    skor += hizBonusu;

    const eskiRekor = rekorOku();
    const yeniRekor = skor > eskiRekor;
    const guncelRekor = yeniRekor ? skor : eskiRekor;
    if (yeniRekor) yaz(REKOR_ANAHTARI, String(skor));

    const [, unvan, not] = UNVANLAR.find(([esik]) => skor >= esik) || UNVANLAR[UNVANLAR.length - 1];
    $("sonucUnvan").textContent = unvan;
    $("sonucNot").textContent = not;
    $("sonucSkor").textContent = String(skor);
    $("sonucYeniRekor").hidden = !yeniRekor;
    $("sonucSure").textContent = sureBicimle(gecenSure);
    $("sonucHamle").textContent = String(hamle);
    $("sonucRekor").textContent = String(guncelRekor);

    elSonuc.hidden = false;
    $("sonucUnvan").focus({ preventScroll: true });
    olay("hafiza_bitis", { seviye: seciliSeviye, skor, hamle, sure: Math.round(gecenSure) });
  }

  // ---------- Girdi ----------
  canvas.addEventListener("pointerdown", (ev) => {
    if (durum !== "oynuyor") return;
    ev.preventDefault();
    const r = canvas.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * W;
    const py = ((ev.clientY - r.top) / r.height) * H;
    for (let i = 0; i < kartlar.length; i++) {
      const p = kartKonumu(i);
      if (px >= p.x && px <= p.x + kartKutu.g && py >= p.y && py <= p.y + kartKutu.yk) {
        odakIndeks = i;
        kartSec(i);
        return;
      }
    }
  });

  window.addEventListener("keydown", (ev) => {
    if (durum === "oynuyor") {
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft" || ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        if (odakIndeks < 0) odakIndeks = 0;
        else if (ev.key === "ArrowRight") odakIndeks = (odakIndeks + 1) % kartlar.length;
        else if (ev.key === "ArrowLeft") odakIndeks = (odakIndeks - 1 + kartlar.length) % kartlar.length;
        else if (ev.key === "ArrowDown") odakIndeks = (odakIndeks + sutun) % kartlar.length;
        else if (ev.key === "ArrowUp") odakIndeks = (odakIndeks - sutun + kartlar.length) % kartlar.length;
      } else if (ev.code === "Space" || ev.code === "Enter") {
        ev.preventDefault();
        if (odakIndeks < 0) odakIndeks = 0;
        kartSec(odakIndeks);
      } else if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") {
        ev.preventDefault();
        duraklat();
      } else if (ev.key === "m" || ev.key === "M") {
        elSes.click();
      }
    } else if (durum === "durdu" && (ev.key === "Escape" || ev.key === "p" || ev.key === "P")) {
      ev.preventDefault();
      devamEt();
    }
  });

  seviyeButonlari.forEach((btn) => {
    btn.addEventListener("click", () => {
      seciliSeviye = btn.dataset.seviye;
      seviyeButonlari.forEach((b) => b.classList.toggle("secili", b === btn));
      desteHazirla();
      for (const k of kartlar) { k.aciklik = 0; k.hedef = 0; }
    });
  });

  elSes.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesDugmeGuncelle();
    if (sesAcik) sesHazirla();
  });

  elDuraklat.addEventListener("click", duraklat);
  const elUstCik = $("oyunKapat");
  if (elUstCik) elUstCik.addEventListener("click", cikis);
  elBasla.addEventListener("click", baslat);
  elDevam.addEventListener("click", devamEt);
  elYeniden.addEventListener("click", baslat);
  elCik.addEventListener("click", cikis);
  elTekrar.addEventListener("click", baslat);
  elKapat.addEventListener("click", cikis);

  elPaylas.addEventListener("click", async () => {
    const metin = "Duayeri Fındık Hafıza Kartları oyununda " + skor + " puan yaptım (" + hamle + " hamle, " + sureBicimle(gecenSure) + ")! Sen daha hızlı bulabilir misin?";
    const url = location.origin + location.pathname;
    olay("hafiza_paylas", { skor, hamle });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Duayeri Fındık — Hafıza Kartları", text: metin, url });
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

  // Giriş ekranı arka planında kapalı deste görünsün
  desteHazirla();
  for (const k of kartlar) { k.aciklik = 0; k.hedef = 0; }
  elBasla.disabled = false;
  requestAnimationFrame(dongu);
})();
