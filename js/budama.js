/* ==========================================================================
   DUAYERİ FINDIK — IŞKIN VE DAL KESME MİNİ OYUNU (budama.html)
   Kütüphane ve görsel dosyası kullanmaz; her şey canvas üzerine çizilir.
   Yayında budama.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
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
  const PUAN = { iskin: 3, kuru: 2, kurdele: -5, findikli: -5 };
  const OCAK_PUANI = 10;
  const DIP = 54;
  const ocakSuresi = (no) => Math.max(1, 4 - Math.floor(no / 2));
  const UNVANLAR = [
    [900, "Ocakların Efendisi", "Dahra senin elinde kuş gibi!"],
    [450, "Budama Ustası", "Bu ocaklar seneye dal kırar."],
    [180, "Bahçe Kalfası", "Elin dahraya alışmış."],
    [0, "Dahra Çırağı", "Işkını dipten kes, bir daha dene!"],
  ];
  const REKOR_ANAHTARI = "duayeri-budama-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, Object.assign({ oyun: "budama" }, veri));
  const rast = (a, b) => a + Math.random() * (b - a);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Çizim yardımcıları ----------
  function daire(k, x, y, r, renk) {
    k.fillStyle = renk;
    k.beginPath();
    k.arc(x, y, r, 0, 7);
    k.fill();
  }

  function yaprak(k, x, y, a, r, dolgu, damar) {
    k.save();
    k.translate(x, y);
    k.rotate(a);
    k.beginPath();
    k.moveTo(0, 0);
    k.bezierCurveTo(r * 0.3, -r * 0.95, r * 1.5, -r * 0.85, r * 2.1, 0);
    k.bezierCurveTo(r * 1.5, r * 0.85, r * 0.3, r * 0.95, 0, 0);
    k.fillStyle = dolgu;
    k.fill();
    k.strokeStyle = damar;
    k.lineWidth = Math.max(1, r * 0.11);
    k.beginPath();
    k.moveTo(0, 0);
    k.lineTo(r * 1.9, 0);
    k.moveTo(r * 0.6, 0);
    k.lineTo(r * 1.05, -r * 0.45);
    k.moveTo(r * 0.6, 0);
    k.lineTo(r * 1.05, r * 0.45);
    k.stroke();
    k.restore();
  }

  function cotanak(k, x, y, b) {
    [[-8, 4], [8, 4], [0, 11]].forEach(([dx, dy]) => {
      daire(k, x + dx * b, y + dy * b, 8 * b, "#693816");
      daire(k, x + dx * b, y + dy * b, 6.6 * b, "#BB763B");
      daire(k, x + (dx - 2) * b, y + (dy - 1) * b, 2 * b, "#EBD3AA");
    });
    k.fillStyle = "#86B048";
    k.strokeStyle = "#456B2A";
    k.lineWidth = 1.6 * b;
    k.beginPath();
    k.moveTo(x - 15 * b, y + 4 * b);
    k.quadraticCurveTo(x - 12 * b, y - 11 * b, x, y - 11 * b);
    k.quadraticCurveTo(x + 12 * b, y - 11 * b, x + 15 * b, y + 4 * b);
    [[9, -1], [4, 6], [0, -1], [-4, 6], [-9, -1]].forEach(([dx, dy]) => k.lineTo(x + dx * b, y + dy * b));
    k.closePath();
    k.fill();
    k.stroke();
  }

  // Dalın u noktası (0 dip, 1 uç), dibi (0,0) olan ve +x yönüne uzanan yerel düzlemde
  const yerel = (d, u) => ({ x: d.boy * u, y: d.egri * d.boy * u * u });

  // Bir dalı u0'dan ucuna kadar çizer; kesilen parçalar da aynı çizimi kullanır
  function dalCiz(k, d, u0) {
    const TUR = {
      iskin: ["#4D7A25", "#9CCB4A", 7.5, 4.5],
      kurdele: ["#4D7A25", "#9CCB4A", 7.5, 4.5],
      kuru: ["#4E473D", "#A79D8C", 11, 7],
      findikli: ["#4A2F18", "#94653A", 11, 7],
    }[d.tip];
    const cizgi = (renk, kal) => {
      k.strokeStyle = renk;
      k.lineWidth = kal;
      k.beginPath();
      for (let i = 0; i <= 8; i++) {
        const p = yerel(d, u0 + ((1 - u0) * i) / 8);
        if (i) k.lineTo(p.x, p.y); else k.moveTo(p.x, p.y);
      }
      k.stroke();
    };
    k.lineCap = k.lineJoin = "round";
    cizgi(TUR[0], TUR[2]);
    cizgi(TUR[1], TUR[3]);
    const buyuk = d.boy / d.tamBoy;

    if (d.tip === "kuru") {
      [[0.42, -0.8, 26], [0.62, 0.75, 24], [0.8, -0.6, 18]].forEach(([u, a, b]) => {
        if (u < u0) return;
        const p = yerel(d, u), x = p.x + Math.cos(a) * b * buyuk, y = p.y + Math.sin(a) * b * buyuk;
        [["#4E473D", 6], ["#A79D8C", 3]].forEach(([renk, kal]) => {
          k.strokeStyle = renk;
          k.lineWidth = kal;
          k.beginPath();
          k.moveTo(p.x, p.y);
          k.lineTo(x, y);
          k.stroke();
        });
      });
      const p = yerel(d, 0.22);
      if (u0 < 0.2) daire(k, p.x, p.y, 2.2, "#4E473D");
      return;
    }
    const taze = d.tip !== "findikli";
    const r = (taze ? 8.5 : 12) * (0.45 + 0.55 * buyuk);
    (taze ? [0.36, 0.52, 0.68, 0.84] : [0.3, 0.55, 0.8]).forEach((u, i) => {
      if (u < u0) return;
      const p = yerel(d, u), yan = i % 2 ? 1 : -1;
      yaprak(k, p.x, p.y, yan * 0.85, r, taze ? "#B5DC62" : "#4F8140", taze ? "#6C9A30" : "#31592A");
      if (taze) yaprak(k, p.x, p.y, -yan * 0.95, r * 0.8, "#9CCB4A", "#6C9A30");
    });
    const uc = yerel(d, 1);
    yaprak(k, uc.x - 2, uc.y, 0.1, r, taze ? "#C9EA7C" : "#6A9C4C", taze ? "#6C9A30" : "#31592A");

    if (d.tip === "findikli") {
      [0.5, 0.88].forEach((u) => {
        if (u < u0) return;
        const p = yerel(d, u);
        k.save();
        k.translate(p.x, p.y);
        // Çotanak, dal nereye bakarsa baksın aşağı sarkar
        k.rotate(-d.ciziliAci);
        cotanak(k, 0, 15, 0.95);
        k.restore();
      });
    }
    if (d.tip === "kurdele" && u0 < 0.45) {
      const p = yerel(d, 0.46);
      k.save();
      k.translate(p.x, p.y);
      k.rotate(-d.ciziliAci);
      k.fillStyle = "#D12D1C";
      k.strokeStyle = "#FFF8E8";
      k.lineWidth = 2;
      [[-1, 1], [1, 1]].forEach(([s]) => {
        k.beginPath();
        k.moveTo(0, 0);
        k.lineTo(s * 19, -11);
        k.lineTo(s * 19, 9);
        k.closePath();
        k.stroke();
        k.fill();
        k.beginPath();
        k.moveTo(0, 2);
        k.lineTo(s * 13, 24);
        k.lineTo(s * 4, 22);
        k.closePath();
        k.stroke();
        k.fill();
      });
      daire(k, 0, 0, 5.5, "#8F190D");
      k.restore();
    }
  }

  // Sayfadaki açıklama simgeleri
  document.querySelectorAll("canvas[data-resim]").forEach((c) => {
    c.width = c.height = 132;
    const k = c.getContext("2d");
    const tip = c.dataset.resim;
    const d = { tip, boy: 112, tamBoy: 112, egri: 0.06, ciziliAci: -1.45 };
    k.translate(60, 128);
    k.rotate(d.ciziliAci);
    dalCiz(k, d, 0);
  });

  // ---------- Ekran ölçüsü ----------
  let W = 1067, H = 600, olcek = 1, kayX = 0, kayY = 0, dikey = false, zemin = 500;
  let arka = null, cimen = null;

  function sigdir() {
    const k = sahne.getBoundingClientRect();
    if (!k.width || !k.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const g = Math.round(k.width * dpr), y = Math.round(k.height * dpr);
    if (canvas.width !== g || canvas.height !== y) {
      canvas.width = g;
      canvas.height = y;
    }
    olcek = Math.min(g / W, y / H);
    kayX = (g - W * olcek) / 2;
    kayY = (y - H * olcek) / 2;
  }

  // Dünya ölçüsü yalnızca yeni oyunda değişir; oyun sürerken ekran değişirse sahne sığdırılır
  function dunyaKur() {
    const k = sahne.getBoundingClientRect();
    if (!k.width || !k.height) return;
    const oran = k.width / k.height;
    dikey = oran < 1;
    if (dikey) { W = 440; H = W / oran; } else { H = 600; W = H * oran; }
    zemin = H - (dikey ? Math.min(190, H * 0.2) : 88);
    sigdir();
    arkaCiz();
  }

  function boyutla() {
    if (durum === "hazir") {
      dunyaKur();
      ocak = ocakKur(2);
      if (azHareket) ocak.dallar.forEach((d) => { d.boy = d.tamBoy; });
      eskiOcak = null;
    } else sigdir();
    ciz();
  }

  function katman() {
    const c = document.createElement("canvas");
    const o = sinirla(olcek, 0.6, 2);
    c.width = Math.ceil(W * o);
    c.height = Math.ceil(H * o);
    const k = c.getContext("2d");
    k.scale(o, o);
    k.lineCap = k.lineJoin = "round";
    return [c, k];
  }

  function arkaCiz() {
    let k;
    [arka, k] = katman();
    let g = k.createLinearGradient(0, 0, 0, zemin);
    g.addColorStop(0, "#A9CBDD");
    g.addColorStop(0.6, "#E4EBDD");
    g.addColorStop(1, "#F8E3C4");
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    g = k.createRadialGradient(W * 0.2, zemin - 300, 10, W * 0.2, zemin - 300, 170);
    g.addColorStop(0, "rgba(255,250,226,1)");
    g.addColorStop(0.2, "rgba(255,243,204,.8)");
    g.addColorStop(1, "rgba(255,243,204,0)");
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    [[150, 38, 1.1, "#C3D6D3"], [100, 28, 3.2, "#AFCBB6"], [52, 18, 5, "#9CBF97"]].forEach(([u, y, f, renk]) => {
      k.fillStyle = renk;
      k.beginPath();
      k.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) k.lineTo(x, zemin - u - Math.sin(x / 160 + f) * y - Math.sin(x / 67 + f * 2) * y * 0.35);
      k.lineTo(W + 10, H);
      k.fill();
    });
    // Uzaktaki ocak sırası: öndeki dallar belli olsun diye soluk
    for (let x = -10; x < W + 40; x += 74) {
      [["#86AE80", 0, 0, 25], ["#93B98A", -15, -9, 18], ["#9FC394", 13, -13, 16]].forEach(([r, a, b, c]) => daire(k, x + a, zemin - 14 + b, c, r));
    }
    g = k.createLinearGradient(0, zemin, 0, H);
    g.addColorStop(0, "#92B662");
    g.addColorStop(1, "#5B8340");
    k.fillStyle = g;
    k.fillRect(0, zemin - 4, W, H - zemin + 4);
    // Ocağın dibindeki çapalanmış toprak
    k.fillStyle = "#8A6540";
    k.beginPath();
    k.ellipse(W / 2, zemin + 13, genislik() + 46, 25, 0, 0, 7);
    k.fill();
    k.fillStyle = "#A37C52";
    k.beginPath();
    k.ellipse(W / 2, zemin + 9, genislik() + 32, 16, 0, 0, 7);
    k.fill();
    for (let i = 0; i < W / 7; i++) {
      const x = rast(0, W), y = rast(zemin + 42, H), b = rast(4, 10);
      k.strokeStyle = i % 2 ? "rgba(60,96,38,.5)" : "rgba(196,218,126,.55)";
      k.lineWidth = 2;
      k.beginPath();
      k.moveTo(x - 3, y - b * 0.8);
      k.lineTo(x, y);
      k.lineTo(x + 3, y - b);
      k.stroke();
    }
    // Dalların dibini örten kısa çimen
    [cimen, k] = katman();
    for (let i = 0; i < genislik() / 2.6; i++) {
      const x = W / 2 + rast(-1, 1) * (genislik() + 40), y = zemin + rast(13, 22), b = rast(6, 12);
      k.strokeStyle = ["#6E9A48", "#89B15A", "#587F3A"][i % 3];
      k.lineWidth = 2.6;
      k.beginPath();
      k.moveTo(x, y);
      k.quadraticCurveTo(x, y - b * 0.6, x + rast(-4, 4), y - b);
      k.stroke();
    }
  }

  // ---------- Ocak ----------
  // Işkınların çıktığı alanın yarı genişliği
  const genislik = () => (dikey ? 178 : 300);

  function ocakKur(no) {
    const ust = dikey ? 120 : 86;
    const yuk = Math.min(zemin - ust - 24, dikey ? 560 : 420);
    const acilar = dikey ? [-0.3, -0.1, 0.12, 0.31] : [-0.72, -0.25, 0.23, 0.7];
    const govdeler = acilar.map((a, i) => {
      const aci = a + rast(-0.04, 0.04), boy = (yuk / Math.cos(aci)) * rast(0.84, 0.92);
      const x0 = W / 2 + (i - 1.5) * 25, y0 = zemin + 10;
      return { x0, y0, x1: x0 + Math.sin(aci) * boy * 0.3, y1: y0 - boy * 0.55, x2: x0 + Math.sin(aci) * boy, y2: y0 - Math.cos(aci) * boy, aci };
    });
    const [resim, k] = katman();
    const nokta = (g, t) => ({
      x: (1 - t) * (1 - t) * g.x0 + 2 * t * (1 - t) * g.x1 + t * t * g.x2,
      y: (1 - t) * (1 - t) * g.y0 + 2 * t * (1 - t) * g.y1 + t * t * g.y2,
    });
    govdeler.forEach((g) => {
      [["#3F2917", 4], ["#7A5433", 0], ["#A07748", -11]].forEach(([renk, ek], s) => {
        k.strokeStyle = renk;
        for (let i = 0; i < 16; i++) {
          const a = nokta(g, i / 16), b = nokta(g, (i + 1) / 16), kal = 22 - i * 0.85 + ek;
          if (kal < 1) continue;
          const kx = s === 2 ? -3 : 0;
          k.lineWidth = kal;
          k.beginPath();
          k.moveTo(a.x + kx, a.y);
          k.lineTo(b.x + kx, b.y);
          k.stroke();
        }
      });
      for (let i = 1; i < 9; i++) {
        const p = nokta(g, i / 10);
        k.strokeStyle = "rgba(63,41,23,.55)";
        k.lineWidth = 1.8;
        k.beginPath();
        k.moveTo(p.x - 5, p.y);
        k.lineTo(p.x + 4, p.y - 2);
        k.stroke();
      }
    });
    // Tepe yaprakları
    const renkler = [["#31502A", "#213C1B"], ["#44703A", "#2F5529"], ["#5E8F45", "#42702F"], ["#7BA650", "#587F37"]];
    for (let s = 0; s < 4; s++) {
      govdeler.forEach((g) => {
        for (let i = 0; i < 13; i++) {
          const p = nokta(g, rast(0.9, 1)), a = rast(0, 6.28), m = rast(0, 1) * (dikey ? 62 : 74);
          yaprak(k, p.x + Math.cos(a) * m * 1.15, p.y + Math.sin(a) * m * 0.55 - s * 5, rast(0, 6.28), rast(10, 14), renkler[s][0], renkler[s][1]);
        }
      });
    }

    // Kesilecek ve korunacak dallar
    const dallar = [];
    const ornekler = (d) => [0.3, 0.65, 1].map((u) => {
      const p = yerel({ boy: d.tamBoy, egri: d.egri }, u);
      return { x: d.x + p.x * Math.cos(d.aci) - p.y * Math.sin(d.aci), y: d.y + p.x * Math.sin(d.aci) + p.y * Math.cos(d.aci) };
    });
    const yeni = (tip, x, y, aci, tamBoy) => ({
      tip, x, y, aci, ciziliAci: aci, tamBoy, boy: tamBoy, egri: rast(-0.1, 0.1), faz: rast(0, 6.28), gecik: 0, hiz: 0,
    });
    const ust2 = (tip, adet) => {
      for (let n = 0; n < adet; n++) {
        for (let dene = 0; dene < 60; dene++) {
          const g = govdeler[Math.floor(rast(0, 4))], p = nokta(g, rast(0.42, 0.74));
          const yan = g.aci < -0.4 ? (Math.random() < 0.6 ? -1 : 1) : g.aci > 0.4 ? (Math.random() < 0.6 ? 1 : -1) : Math.random() < 0.5 ? -1 : 1;
          const d = yeni(tip, p.x, p.y, -Math.PI / 2 + g.aci * 0.5 + yan * rast(0.75, 1.1), rast(78, 104) * (dikey ? 0.9 : 1));
          const o = ornekler(d);
          if (o.some((q) => q.x < 20 || q.x > W - 20 || q.y < ust + 46 || q.y > zemin - 178)) continue;
          if (dallar.some((e) => ornekler(e).some((a) => o.some((b) => Math.hypot(a.x - b.x, a.y - b.y) < 44)))) continue;
          dallar.push(d);
          break;
        }
      }
    };
    ust2("findikli", Math.min(1 + Math.floor(no / 2), 4));
    ust2("kuru", Math.min(1 + Math.ceil(no / 2), 4));

    const iskin = Math.min(4 + no, dikey ? 7 : 11), kurdele = Math.min(1 + Math.floor(no / 3), dikey ? 2 : 3);
    const toplam = iskin + kurdele, ara = (genislik() * 2) / toplam;
    const sira = Array.from({ length: toplam }, (_, i) => i);
    for (let i = toplam - 1; i > 0; i--) {
      const j = Math.floor(rast(0, i + 1));
      [sira[i], sira[j]] = [sira[j], sira[i]];
    }
    sira.forEach((yer, i) => {
      const x = W / 2 - genislik() + (yer + 0.5) * ara + rast(-0.18, 0.18) * ara;
      const d = yeni(i < kurdele ? "kurdele" : "iskin", x, zemin + 12, -Math.PI / 2 + ((x - W / 2) / genislik()) * 0.2 + rast(-0.05, 0.05), rast(112, 160));
      d.boy = 0;
      d.hiz = d.tamBoy * rast(0.9, 1.6);
      d.gecik = i < kurdele ? 0 : rast(0, 1);
      dallar.push(d);
    });
    return { resim, dallar };
  }

  const kalanVar = () => ocak.dallar.some((d) => d.tip === "iskin" || d.tip === "kuru");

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
  // Kesme sesi: kısa, tiz bir hışırtı
  function hisirti(frekans, sure, guc) {
    if (!sesAcik || !ses) return;
    const n = Math.floor(ses.sampleRate * sure), b = ses.createBuffer(1, n, ses.sampleRate), v = b.getChannelData(0);
    for (let i = 0; i < n; i++) v[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ses.createBufferSource(), f = ses.createBiquadFilter(), g = ses.createGain();
    s.buffer = b;
    f.type = "bandpass";
    f.frequency.value = frekans;
    g.gain.value = guc;
    s.connect(f).connect(g).connect(ses.destination);
    s.start();
  }
  const SES = {
    iskin: () => { hisirti(3200, 0.09, 0.4); nota(520 + Math.min(oyun.seri, 20) * 18, 300, 0.07, "triangle", 0.14); },
    kuru: () => { hisirti(1500, 0.11, 0.5); nota(240, 110, 0.09, "square", 0.07); },
    yukari: () => hisirti(2400, 0.07, 0.25),
    hata: () => nota(190, 70, 0.3, "sawtooth", 0.1),
    sayim: () => nota(523, 523, 0.12, "sine", 0.14),
    basla: () => nota(784, 784, 0.3, "sine", 0.16),
    ocak: () => [659, 784, 1047].forEach((f, i) => nota(f, f, 0.2, "triangle", 0.14, i * 0.08)),
    bitis: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f, 0.26, "triangle", 0.15, i * 0.12)),
  };

  // ---------- Oyun durumu ----------
  // hazir: giriş ekranı (arkada kendi kendine budar) | sayim | oyun | gecis | durdu | bitti
  let durum = "hazir";
  let duranDurum = "oyun";
  let oyun = yeniOyun();
  let ocak = null, eskiOcak = null;
  let dusenler = [], parcalar = [], yazilar = [], iz = [];
  let saat = 0, sarsinti = 0, donguId = 0, sonZaman = 0, otoBekle = 1;
  let el0 = null;
  let secili = null;

  function yeniOyun() {
    return { kalan: SURE, skor: 0, ocak: 1, biten: 0, kesilen: 0, seri: 0, sayim: 3, gecis: 0, uyari: 0 };
  }
  const carpan = () => (oyun.seri >= 20 ? 3 : oyun.seri >= 10 ? 2 : 1);

  function dunya(d, u) {
    const p = yerel(d, u), c = Math.cos(d.ciziliAci), s = Math.sin(d.ciziliAci);
    return { x: d.x + p.x * c - p.y * s, y: d.y + p.x * s + p.y * c };
  }

  function yaziEkle(x, y, metin, renk, boy) {
    boy = boy || 27;
    ctx.font = "700 " + boy + "px 'Playfair Display', Georgia, serif";
    const yari = Math.min(W / 2, ctx.measureText(metin).width / 2 + 14);
    yazilar.push({ x: sinirla(x, yari, W - yari), y, metin, renk, boy, t: 0 });
  }
  function parcaSac(x, y, renkler, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      parcalar.push({ x, y, vx: rast(-190, 190), vy: rast(-260, -30), omur: rast(0.35, 0.7), t: 0, b: rast(2, 5), renk: renkler[i % renkler.length] });
    }
  }

  function kes(d, u) {
    const p = dunya(d, u);
    dusenler.push({ d: Object.assign({}, d), u, x: p.x, y: p.y, a: 0, vx: rast(-50, 50) + (d.x - W / 2) * 0.25, vy: rast(-120, -50), va: rast(-2.4, 2.4), t: 0 });
    const oynaniyor = durum === "oyun";

    // Yukarıdan kesilen ışkın yeniden uzar
    if (d.tip === "iskin" && d.boy * u > DIP) {
      d.boy *= u;
      d.hiz = d.tamBoy * 0.3;
      parcaSac(p.x, p.y, ["#9CCB4A", "#B5DC62"], 5);
      if (oynaniyor) {
        yaziEkle(p.x, p.y - 24, "Dipten kes!", "#8A4B12", 25);
        SES.yukari();
      }
      return;
    }
    ocak.dallar = ocak.dallar.filter((e) => e !== d);
    if (secili === d) secili = null;
    const iyi = PUAN[d.tip] > 0;
    parcaSac(p.x, p.y, iyi ? (d.tip === "kuru" ? ["#A79D8C", "#E5C592"] : ["#9CCB4A", "#B5DC62", "#E9F5C4"]) : ["#D12D1C", "#4F8140"], 9);
    if (!oynaniyor) return;
    if (iyi) {
      oyun.seri++;
      oyun.kesilen++;
      const puan = PUAN[d.tip] * carpan();
      oyun.skor += puan;
      yaziEkle(p.x, p.y - 26, "+" + puan, "#2F4D26", 28);
      if (oyun.seri === 10 || oyun.seri === 20) yaziEkle(W / 2, H * 0.36, "Seri! Puanlar ×" + carpan(), "#8A4B12", dikey ? 34 : 40);
      SES[d.tip]();
    } else {
      oyun.seri = 0;
      oyun.skor = Math.max(0, oyun.skor + PUAN[d.tip]);
      yaziEkle(p.x, p.y - 30, (d.tip === "kurdele" ? "O kalacaktı! −" : "Fındıklı dal! −") + Math.abs(PUAN[d.tip]), "#A32A1C", 27);
      sarsinti = azHareket ? 0 : 0.32;
      if (navigator.vibrate) navigator.vibrate(60);
      SES.hata();
    }
    gosterge();
  }

  // Dahranın geçtiği çizgi hangi dalları kesiyor?
  function savur(a, b) {
    [...ocak.dallar].forEach((d) => {
      if (d.boy < 14) return;
      let p = dunya(d, 0);
      for (let i = 1; i <= 6; i++) {
        const q = dunya(d, i / 6);
        const rx = b.x - a.x, ry = b.y - a.y, sx = q.x - p.x, sy = q.y - p.y, m = rx * sy - ry * sx;
        if (Math.abs(m) > 1e-6) {
          const t = ((p.x - a.x) * sy - (p.y - a.y) * sx) / m, v = ((p.x - a.x) * ry - (p.y - a.y) * rx) / m;
          if (t >= 0 && t <= 1 && v >= 0 && v <= 1) {
            kes(d, sinirla((i - 1 + v) / 6, 0.04, 0.97));
            return;
          }
        }
        p = q;
      }
    });
  }

  // Kaydırmadan tek dokunuş: en yakın dalı, dokunulan yerden keser
  function dokun(n) {
    let en = null, enU = 20, yer = 0;
    ocak.dallar.forEach((d) => {
      if (d.boy < 14) return;
      for (let i = 1; i <= 20; i++) {
        const p = dunya(d, i / 20), u = Math.hypot(p.x - n.x, p.y - n.y);
        if (u < enU) { enU = u; en = d; yer = i / 20; }
      }
    });
    if (en) kes(en, sinirla(yer, 0.04, 0.97));
  }

  function otomatik(dt) {
    otoBekle -= dt;
    if (otoBekle > 0) return;
    otoBekle = 0.75;
    const d = ocak.dallar.find((e) => (e.tip === "iskin" || e.tip === "kuru") && e.boy > e.tamBoy * 0.8);
    if (!d) {
      if (!kalanVar()) { ocak = ocakKur(2); otoBekle = 1.4; }
      return;
    }
    const u = Math.min(0.5, 34 / d.boy), p = dunya(d, u);
    for (let i = 0; i <= 8; i++) iz.push({ x: p.x - 46 + i * 11.5, y: p.y + 12 - i * 3, t: -i * 0.012 });
    kes(d, u);
  }

  function guncelle(dt) {
    saat += dt;
    sarsinti = Math.max(0, sarsinti - dt);

    if (durum === "sayim") {
      const once = Math.ceil(oyun.sayim);
      oyun.sayim -= dt * 1.35;
      if (oyun.sayim <= 0) {
        durum = "oyun";
        SES.basla();
        yaziEkle(W / 2, H * 0.4, "Kes!", "#2F4D26", 56);
      } else if (Math.ceil(oyun.sayim) !== once) SES.sayim();
    } else if (durum === "oyun") {
      oyun.kalan -= dt;
      const k = Math.ceil(oyun.kalan);
      if (k <= 5 && k > 0 && k !== oyun.uyari) SES.sayim();
      oyun.uyari = k;
      gosterge();
      if (oyun.kalan <= 0) { bitir(); return; }
      if (!kalanVar()) {
        const ek = ocakSuresi(oyun.ocak);
        durum = "gecis";
        oyun.gecis = 0;
        oyun.biten++;
        oyun.skor += OCAK_PUANI;
        oyun.kalan += ek;
        yaziEkle(W / 2, H * 0.38, "Ocak tertemiz!", "#2F4D26", dikey ? 40 : 46);
        yaziEkle(W / 2, H * 0.38 + 50, "+" + OCAK_PUANI + " puan, +" + ek + " sn", "#8A4B12", 28);
        SES.ocak();
        gosterge();
      }
    } else if (durum === "gecis") {
      const once = oyun.gecis;
      oyun.gecis += dt;
      if (once < 0.55 && oyun.gecis >= 0.55) {
        oyun.ocak++;
        eskiOcak = ocak;
        ocak = ocakKur(oyun.ocak);
        secili = null;
      }
      if (oyun.gecis >= 1.15) {
        eskiOcak = null;
        durum = "oyun";
      }
    } else if (durum === "hazir" && !azHareket) otomatik(dt);

    ocak.dallar.forEach((d) => {
      if (d.gecik > 0) d.gecik -= dt;
      else if (d.boy < d.tamBoy) d.boy = azHareket && durum === "hazir" ? d.tamBoy : Math.min(d.tamBoy, d.boy + d.hiz * dt);
      d.ciziliAci = d.aci + (azHareket ? 0 : Math.sin(saat * 1.7 + d.faz) * 0.022);
    });

    dusenler = dusenler.filter((p) => {
      p.t += dt;
      p.vy += 1150 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
      if (p.y > zemin + 22) {
        p.y = zemin + 22;
        p.vy = p.vx = p.va = 0;
      }
      return p.t < 1.3;
    });
    parcalar = parcalar.filter((p) => {
      p.t += dt;
      p.vy += 720 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.t < p.omur;
    });
    iz = iz.filter((p) => (p.t += dt) < 0.16);
    yazilar = yazilar.filter((y) => (y.t += dt) < 1.15);
  }

  // ---------- Çizim ----------
  function ocakCiz(o) {
    ctx.drawImage(o.resim, 0, 0, W, H);
    // Önce üst dallar, sonra öndeki ışkınlar
    [...o.dallar].sort((a, b) => a.y - b.y).forEach((d) => {
      if (d.boy < 3) return;
      if (d === secili && durum === "oyun") {
        const p = dunya(d, Math.min(0.5, 34 / d.boy));
        ctx.strokeStyle = "#FFFBEF";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 25, 0, 7);
        ctx.stroke();
        ctx.strokeStyle = "#8A4B12";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.ciziliAci);
      dalCiz(ctx, d, 0);
      ctx.restore();
    });
    ctx.drawImage(cimen, 0, 0, W, H);
  }

  // Dahra: ucu kıvrık budama bıçağı
  function dahraCiz(x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = "#4A2F18";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(4, 46);
    ctx.lineTo(5, 84);
    ctx.stroke();
    ctx.strokeStyle = "#C08A4F";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = "#D7DEDD";
    ctx.strokeStyle = "#4B5455";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-1, 46);
    ctx.lineTo(-3, 10);
    ctx.quadraticCurveTo(-5, -3, -20, -3);
    ctx.quadraticCurveTo(2, -20, 13, 4);
    ctx.lineTo(11, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, 42);
    ctx.lineTo(1, 10);
    ctx.stroke();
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
    if (!arka || !ocak) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#5B8340";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = sarsinti > 0 ? Math.sin(sarsinti * 70) * sarsinti * 16 : 0;
    const taban = (dx) => ctx.setTransform(olcek, 0, 0, olcek, kayX + (dx + s) * olcek, kayY);
    taban(0);
    ctx.drawImage(arka, 0, 0, W, H);

    // Yeni ocağa geçerken eskisi sola kayar
    if (eskiOcak) {
      const t = sinirla((oyun.gecis - 0.55) / 0.6, 0, 1), y = 1 - Math.pow(1 - t, 3);
      if (azHareket) {
        ctx.globalAlpha = t;
        ocakCiz(ocak);
        ctx.globalAlpha = 1;
      } else {
        taban(-y * W);
        ocakCiz(eskiOcak);
        taban((1 - y) * W);
        ocakCiz(ocak);
        taban(0);
      }
    } else ocakCiz(ocak);

    dusenler.forEach((p) => {
      const c = yerel(p.d, p.u);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1.3 - p.t) * 3);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.d.ciziliAci + p.a);
      ctx.translate(-c.x, -c.y);
      dalCiz(ctx, p.d, p.u);
      ctx.restore();
    });
    parcalar.forEach((p) => {
      ctx.globalAlpha = Math.min(1, (1 - p.t / p.omur) * 2);
      daire(ctx, p.x, p.y, p.b, p.renk);
    });
    ctx.globalAlpha = 1;

    // Dahranın havada bıraktığı iz
    ctx.lineCap = "round";
    for (let i = 1; i < iz.length; i++) {
      if (iz[i].yeni) continue;
      const g = sinirla(1 - iz[i].t / 0.16, 0, 1);
      ctx.strokeStyle = "rgba(255,255,255," + g * 0.9 + ")";
      ctx.lineWidth = 2 + g * 8;
      ctx.beginPath();
      ctx.moveTo(iz[i - 1].x, iz[i - 1].y);
      ctx.lineTo(iz[i].x, iz[i].y);
      ctx.stroke();
    }
    if (el0 && (durum === "oyun" || durum === "gecis")) dahraCiz(el0.x, el0.y);

    yazilar.forEach((y) => {
      const giris = Math.min(1, y.t / 0.12);
      const boy = azHareket ? y.boy : y.boy * (0.6 + 0.4 * giris);
      kabartmaYazi(y.metin, y.x, y.y - (azHareket ? 0 : y.t * 40), boy, y.renk, Math.min(1, (1.15 - y.t) * 3));
    });
    if (durum === "sayim") {
      const n = Math.max(1, Math.ceil(oyun.sayim)), kesir = oyun.sayim - Math.floor(oyun.sayim);
      kabartmaYazi(String(n), W / 2, H * 0.4, azHareket ? 110 : 92 + kesir * 44, "#8A4B12", 1);
    }
  }

  function dongu(z) {
    const dt = Math.min(0.04, (z - sonZaman) / 1000 || 0);
    sonZaman = z;
    guncelle(dt);
    ciz();
    const surer = aktifMi() || (durum === "hazir" && !azHareket && gorunur) ||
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
  const el = { skor: $("oyunSkor"), sure: $("oyunSure"), carpan: $("oyunCarpan"), cubuk: $("oyunCubuk"), ses: $("oyunSes") };
  const ekranlar = { hazir: $("oyunGiris"), durdu: $("oyunDurdu"), bitti: $("oyunSonuc") };
  const sonYazilan = {};
  function metin(ad, v) {
    if (sonYazilan[ad] === v) return;
    sonYazilan[ad] = v;
    el[ad].textContent = v;
  }
  const aktifMi = () => durum === "oyun" || durum === "sayim" || durum === "gecis";

  function gosterge() {
    metin("skor", String(oyun.skor));
    metin("sure", String(Math.max(0, Math.ceil(oyun.kalan))));
    metin("carpan", "×" + carpan());
    el.carpan.classList.toggle("acik", carpan() > 1);
    el.cubuk.style.transform = "scaleX(" + sinirla(oyun.kalan / SURE, 0, 1) + ")";
    sahne.classList.toggle("son-saniyeler", oyun.kalan <= 5);
  }

  function ekranGoster(ad) {
    Object.keys(ekranlar).forEach((k) => { ekranlar[k].hidden = k !== ad; });
    sahne.classList.toggle("oynaniyor", !ad);
  }

  function tamEkran(ac) {
    document.documentElement.classList.toggle("oyun-tam-ekran", ac && tamEkranMi.matches);
  }

  function basla() {
    sesHazirla();
    oyun = yeniOyun();
    dusenler = [];
    parcalar = [];
    yazilar = [];
    iz = [];
    el0 = secili = eskiOcak = null;
    durum = "sayim";
    ekranGoster(null);
    tamEkran(true);
    dunyaKur();
    ocak = ocakKur(1);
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
    if (!aktifMi()) return;
    duranDurum = durum;
    durum = "durdu";
    el0 = null;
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
    otoBekle = 1;
    ekranGoster("hazir");
    tamEkran(false);
    boyutla();
    rekorYaz();
    donguBaslat();
    $("oyunBasla").focus({ preventScroll: true });
  }

  function bitir() {
    durum = "bitti";
    el0 = null;
    const eski = Number(oku(REKOR_ANAHTARI)) || 0;
    const skor = oyun.skor, rekor = skor > eski;
    if (rekor) yaz(REKOR_ANAHTARI, String(skor));
    const unvan = UNVANLAR.find((u) => skor >= u[0]);
    $("sonucUnvan").textContent = unvan[1];
    $("sonucNot").textContent = unvan[2];
    $("sonucSkor").textContent = skor;
    $("sonucOcak").textContent = oyun.biten;
    $("sonucKesilen").textContent = oyun.kesilen;
    $("sonucRekor").textContent = Math.max(eski, skor);
    $("sonucYeniRekor").hidden = !rekor;
    ekranGoster("bitti");
    SES.bitis();
    $("sonucUnvan").focus({ preventScroll: true });
    olay("oyun_bitti", { skor, ocak: oyun.biten });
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
    const yazi = "Duayeri Fındık bahçesinde " + oyun.biten + " ocak budadım, " + oyun.skor + " puan topladım! Beni geçebilir misin?";
    olay("oyun_paylas", { skor: oyun.skor });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Işkın ve Dal Kesme Oyunu", text: yazi, url: adres });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(yazi + " " + adres), "_blank", "noopener");
  }

  // ---------- Kumanda: basılı tutup dalın üstünden kaydır ya da dala dokun ----------
  function konum(e) {
    const k = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - k.left) / k.width) * canvas.width - kayX) / olcek,
      y: (((e.clientY - k.top) / k.height) * canvas.height - kayY) / olcek,
    };
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!aktifMi() || el0 || e.button > 0) return;
    const p = konum(e);
    el0 = { no: e.pointerId, x: p.x, y: p.y, yol: 0 };
    secili = null;
    iz.push({ x: p.x, y: p.y, t: 0, yeni: true });
  });
  window.addEventListener("pointermove", (e) => {
    if (!el0 || el0.no !== e.pointerId) return;
    const p = konum(e), u = Math.hypot(p.x - el0.x, p.y - el0.y);
    if (u < 2) return;
    if (durum === "oyun") savur({ x: el0.x, y: el0.y }, p);
    if (!el0) return;
    el0.yol += u;
    el0.x = p.x;
    el0.y = p.y;
    iz.push({ x: p.x, y: p.y, t: 0 });
  }, { passive: true });
  window.addEventListener("pointerup", (e) => {
    if (!el0 || el0.no !== e.pointerId) return;
    const p = el0;
    el0 = null;
    if (p.yol < 8 && durum === "oyun") dokun(p);
  });
  window.addEventListener("pointercancel", (e) => { if (el0 && el0.no === e.pointerId) el0 = null; });

  // Klavye: oklarla dal seç, boşlukla dipten kes
  function sec(yon) {
    const l = ocak.dallar.filter((d) => d.boy > 14).sort((a, b) => dunya(a, 0.3).x - dunya(b, 0.3).x);
    if (!l.length) return;
    const i = l.indexOf(secili);
    secili = i < 0 ? l[yon > 0 ? 0 : l.length - 1] : l[(i + yon + l.length) % l.length];
  }
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const oynaniyor = durum === "oyun" && !(e.target.closest && e.target.closest("button, a"));
    if (oynaniyor && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      sec(e.key === "ArrowRight" ? 1 : -1);
      e.preventDefault();
    } else if (oynaniyor && e.key === " ") {
      e.preventDefault();
      if (secili && !e.repeat) {
        const d = secili;
        const l = ocak.dallar.filter((x) => x.boy > 14).sort((a, b) => dunya(a, 0.3).x - dunya(b, 0.3).x);
        const sonraki = l[(l.indexOf(d) + 1) % l.length];
        kes(d, Math.min(0.5, 34 / d.boy));
        secili = sonraki === d ? null : sonraki;
      }
    } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (aktifMi()) duraklat();
      else if (durum === "durdu") devam();
    }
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
  $("oyunDuraklat").addEventListener("click", duraklat);
  el.ses.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesHazirla();
    sesYaz();
    if (aktifMi()) sahne.focus({ preventScroll: true });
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

  sesYaz();
  rekorYaz();
  boyutla();
  let sonOlcu = sahne.clientWidth + "x" + sahne.clientHeight;
  const olcuDegisti = () => {
    const o = sahne.clientWidth + "x" + sahne.clientHeight;
    if (o === sonOlcu) return;
    sonOlcu = o;
    boyutla();
  };
  if ("ResizeObserver" in window) new ResizeObserver(olcuDegisti).observe(sahne);
  else window.addEventListener("resize", olcuDegisti);
  $("oyunBasla").disabled = false;
  donguBaslat();
})();
