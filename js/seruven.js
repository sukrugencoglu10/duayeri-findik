/* ==========================================================================
   DUAYERİ FINDIK — DUAYERİ HASAT SERÜVENİ (seruven.html)
   3 evli köy haritası, her evin 2 bahçesi ve 5 basamaklı fındık sezonu. Tırpan
   ve toplama iki bahçede ayrı ayrı yapılır. Sezon süreyle yarışılır: en kısa sürede bitiren kazanır.
   Tırpan aşamasında tirpan.js'teki oyunun kendisi çalışır.
   Yayında seruven.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const sahne = $("oyunSahne");
  if (!sahne) return;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  const KAYIT_ANAHTARI = "duayeri-seruven-v5";
  const YARIS_ANAHTARI = "duayeri-seruven-yaris";
  const AD_ANAHTARI = "duayeri-seruven-ad";
  const SES_ANAHTARI = "duayeri-oyun-ses";
  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, veri || {});
  const rast = (a, b) => a + Math.random() * (b - a);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  const saatYaz = (sn) => {
    const t = Math.floor(sn);
    return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  };

  // ---------- 8 Basamak Tanımı (7 iş + 8. Satış) ----------
  const ASAMALAR = [
    { ad: "Gübre ve İlaçlama", kisa: "Gübre & İlaç",   tip: 8 },
    { ad: "Tırpan",            kisa: "Tırpan",         tip: 0 },
    { ad: "Işkın Alma",        kisa: "Işkın Alma",     tip: 6 },
    { ad: "Fındık Toplama",    kisa: "Fındık Toplama", tip: 1, ikiBahce: true },
    { ad: "I. Kurutma",        kisa: "I. Kurutma",     tip: 2 },
    { ad: "Patoz",             kisa: "Patoz",          tip: 3 },
    { ad: "II. Kurutma",       kisa: "II. Kurutma",    tip: 4 },
  ];

  // Tırpan ve toplama iki bahçede de yapılır, basamağın oranı ikisinin ortalamasıdır.
  // Tırpan iki bahçeyi tek turda kendi bitirir; toplamada bahçeler burada sırayla açılır (ikiBahce)
  const ADIMLAR = ASAMALAR.map((a, idx) => ({ idx, is: a.tip, ikiBahce: !!a.ikiBahce }));
  const ADIM_SAYISI = ADIMLAR.length; // 7 iş basamağı + 8. Satış
  const isBitti = (evKayit, is) => evKayit.asama > is;
  // Sıradaki bahçe (0 ya da 1); iş harmandaysa -1
  const siradakiBahce = (evKayit) => {
    const adim = ADIMLAR[evKayit.asama];
    return adim && adim.ikiBahce ? (evKayit.bahceOran || []).length : -1;
  };
  const adimYaz = (evId, no) => {
    const b = siradakiBahce(kayit.evler[evId]);
    return (no + 1) + "/8 " + (b >= 0 ? EV_TANIMLARI[evId].bahceler[b] + " " : "") + (ASAMALAR[no].tip === 1 ? "Toplama" : ASAMALAR[no].kisa);
  };

  function satisFiyati(r) {
    if (r >= 50) return 350;
    if (r >= 45) return 300;
    if (r >= 40) return 250;
    return 0; // 40-35: Bu fındık alınmaz
  }

  // ---------- 3 Ev / Parsel (Sağ alttaki ev hariç!) ----------
  // Parsel ayrac yüksekliğinde ikiye bölünür: evin olduğu taraf ilk bahçe (Havli), öbür taraf ikinci bahçe
  const EV_TANIMLARI = [
    {
      id: 0,
      ad: "Sinan'ın Evi",
      bahceler: ["Havli", "Namazglebi"],
      ayrac: 0.25,
      cesit: "Çakıldak Fındık",
      hedefKg: 320,
      fiyat: 155,
      cx: 0.20, cy: 0.34,
      cati: "#B84732", catiKoyu: "#7D2B1D", aci: -0.52,
      parsel: [[0.02, 0.04], [0.34, 0.04], [0.42, 0.56], [0.02, 0.56]],
    },
    {
      id: 1,
      ad: "Şükrü'nün Evi",
      bahceler: ["Havli", "Namazglebi"],
      ayrac: 0.225,
      cesit: "Yağlı Fındık",
      hedefKg: 260,
      fiyat: 175,
      cx: 0.66, cy: 0.30,
      cati: "#8F4A36", catiKoyu: "#5E2E20", aci: 0.14,
      parsel: [[0.38, 0.04], [0.98, 0.04], [0.98, 0.56], [0.46, 0.56]],
    },
    {
      id: 2,
      ad: "Fatih'in Evi",
      bahceler: ["Havli", "Kırık"],
      ayrac: 0.88,
      cesit: "Tombul Fındık",
      hedefKg: 290,
      fiyat: 165,
      cx: 0.25, cy: 0.71,
      cati: "#DFD5B8", catiKoyu: "#A69B7C", aci: 0.56,
      parsel: [[0.02, 0.59], [0.43, 0.59], [0.45, 0.96], [0.02, 0.96]],
    },
  ];

  // Parseli (sol üst, sağ üst, sağ alt, sol alt) yatay çizgiden iki bahçeye ayır
  EV_TANIMLARI.forEach((ev) => {
    const [su, gu, ga, sa] = ev.parsel;
    const kes = (a, b) => [a[0] + ((b[0] - a[0]) * (ev.ayrac - a[1])) / (b[1] - a[1]), ev.ayrac];
    const sol = kes(su, sa), sag = kes(gu, ga);
    const ust = [su, gu, sag, sol], alt = [sol, sag, ga, sa];
    ev.alanlar = ev.cy > ev.ayrac ? [alt, ust] : [ust, alt];
  });

  function yeniKayit() {
    return {
      sure: 0,
      bitti: false,
      para: 0,
      satilanKg: 0,
      odunIstif: 0,
      evler: EV_TANIMLARI.map(() => ({ asama: 0, randiman: 0, sonuclar: [], satildi: false, kalite: 100, sure: 0 })),
    };
  }

  let kayit = (() => {
    try {
      const ham = JSON.parse(oku(KAYIT_ANAHTARI));
      if (ham && Array.isArray(ham.evler) && ham.evler.length === 3) return ham;
    } catch (e) { /* varsayılan */ }
    return yeniKayit();
  })();

  function kaydet() {
    yaz(KAYIT_ANAHTARI, JSON.stringify(kayit));
  }

  // ---------- Süre yarışı ----------
  const adTemizle = (ad) => String(ad || "").replace(/\s+/g, " ").trim().slice(0, 14);
  const hepsiBitti = () => kayit.evler.every((e) => e.satildi);

  // Meydan okuma bağlantısı: seruven.html?rakip=Ad&sure=saniye
  const rakip = (() => {
    const p = new URLSearchParams(location.search);
    const sure = Number(p.get("sure"));
    return sure >= 60 && sure < 36000 ? { ad: adTemizle(p.get("rakip")) || "Rakibin", sure: Math.floor(sure), rakip: true } : null;
  })();

  function yarisOku() {
    try {
      const l = JSON.parse(oku(YARIS_ANAHTARI));
      if (Array.isArray(l)) return l.filter((y) => y && y.sure > 0).map((y) => ({ ad: adTemizle(y.ad) || "Yarışçı", sure: y.sure }));
    } catch (e) { /* boş liste */ }
    return [];
  }
  // Bu cihazdaki süreler ve varsa meydan okuyan, hızlıdan yavaşa
  const siralama = () => yarisOku().concat(rakip || []).sort((a, b) => a.sure - b.sure);

  // ---------- Web Audio ----------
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
    g.gain.linearRampToValueAtTime(kazanc || 0.12, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    osc.connect(g);
    g.connect(ctxS.destination);
    osc.start(t0);
    osc.stop(t0 + sure + 0.02);
  }
  const ses = {
    tik()   { ton(360, 480, 0.07, "triangle", 0.11); },
    kes()   { ton(220, 120, 0.09, "sawtooth", 0.1); },
    balta() { ton(150, 75, 0.11, "square", 0.12); ton(420, 260, 0.06, "triangle", 0.08, 0.02); },
    musamba(){ ton(260, 390, 0.12, "sine", 0.11); },
    uyari() { ton(190, 130, 0.18, "sawtooth", 0.12); },
    para()  { [587, 784, 1046].forEach((f, i) => ton(f, f, 0.18, "triangle", 0.13, i * 0.08)); },
    bitti() { [523, 659, 784, 1046].forEach((f, i) => ton(f, f, 0.22, "triangle", 0.13, i * 0.085)); },
  };

  // ---------- DOM ----------
  const elPara = $("oyunPara");
  const elBilgi = $("oyunBilgi");
  const elHarita = $("oyunHarita");
  const elSes = $("oyunSes");
  const elKapat = $("oyunKapat");
  const elEylem = $("seruvenEylem");
  const elEylemBtn = $("eylemBtn");
  const elGiris = $("oyunGiris");
  const elTakip = $("seruvenTakip");
  const elTakipBaslik = $("takipBaslik");
  const elTakipBasamaklar = $("takipBasamaklar");
  const elTakipRandiman = $("takipRandiman");
  const elTakipKg = $("takipKg");
  const elTakipTl = $("takipTl");
  const elTakipBarem = $("takipBarem");
  const elTakipNot = $("takipNot");
  const elTakipDevam = $("takipDevam");
  const elTakipHarita = $("takipHarita");
  const elSonuc = $("oyunSonuc");
  const elKurallar = $("seruvenKurallar");
  const elKurallarBaslik = $("kurallarBaslik");
  const elKurallarKapat = $("kurallarKapat");
  const elBasla = $("oyunBasla");
  const elSifirla = $("oyunSifirla");
  const elGirisDurum = $("girisDurum");
  const elAd = $("yarisAd");
  const elSure = $("oyunSure");
  const elTirpanSure = $("tirpanSezonSure");
  const elPatozSure = $("patozSezonSure");
  const elUst = sahne.querySelector(".oyun-ust");
  const elTekrar = $("oyunTekrar");
  const elSonucKapat = $("sonucKapat");

  function sesDugmeGuncelle() {
    elSes.classList.toggle("kapali", !sesAcik);
    elSes.setAttribute("aria-pressed", String(sesAcik));
  }
  sesDugmeGuncelle();

  function girisGuncelle() {
    const biten = kayit.evler.filter((e) => e.asama >= ADIM_SAYISI).length;
    const suruyor = kayit.sure > 0 && !kayit.bitti;
    elSifirla.hidden = !suruyor;
    elBasla.textContent = suruyor ? "Sezona Devam Et" : "Yarışa Başla";
    elGirisDurum.hidden = !suruyor;
    elGirisDurum.textContent = "Süren sezon: " + saatYaz(kayit.sure) + ", " + biten + "/3 ev bitti";

    const enIyi = yarisOku().sort((a, b) => a.sure - b.sure)[0];
    const elRekor = $("girisRekor");
    elRekor.hidden = !rakip && !enIyi;
    elRekor.textContent = rakip ? rakip.ad + " sezonu " + saatYaz(rakip.sure) + " sürede bitirdi. Geçebilir misin?"
      : enIyi ? "En iyi süre: " + saatYaz(enIyi.sure) + " (" + enIyi.ad + ")" : "";
  }
  elAd.value = adTemizle(oku(AD_ANAHTARI));
  girisGuncelle();

  // ---------- Boyutlandırma ----------
  let W = 960;
  let H = 540;
  let dpr = 1;
  let ustPay = 76; // Üst göstergelerin altında kalan ilk boş satır
  function olculendir() {
    const rect = sahne.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    W = Math.max(280, Math.round(rect.width));
    H = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ustPay = Math.max(60, elUst.getBoundingClientRect().bottom - rect.top) + 8;
  }
  olculendir();
  if ("ResizeObserver" in window) new ResizeObserver(olculendir).observe(sahne);
  else window.addEventListener("resize", olculendir);

  // ---------- Oyun Durumu ----------
  let ekran = "giris"; // giris | harita | gorev | tirpan | sonuc
  let aktifEv = -1;
  let hoverEv = -1;
  let gorev = null;
  let zaman = 0;
  let sonKare = 0;
  let basili = false;
  let fare = { x: 480, y: 270 };
  let parcaciklar = [];
  let yazilar = [];
  let gecisKalan = 0;

  // Harita ağaçları (sabit tohum)
  const agaclar = [];
  for (let i = 0; i < 110; i++) {
    const ax = ((i * 73 + 19) % 100) / 100;
    const ay = ((i * 41 + 11) % 100) / 100;
    agaclar.push({ x: ax, y: ay, r: 14 + (i % 4) * 5, ton: i % 3 });
  }

  let yazilanSure = "";
  function sureGoster() {
    const s = saatYaz(kayit.sure);
    if (s === yazilanSure) return;
    yazilanSure = s;
    elSure.textContent = s;
    elTirpanSure.textContent = s;
    if (elPatozSure) elPatozSure.textContent = s;
  }

  // Saat yalnızca oynarken işler; mola, sekme değiştirme ve oyundan çıkma süreden yemez
  function saatIsle(gecen) {
    const oynaniyor = ekran === "harita" || ekran === "gorev" ||
      (ekran === "tirpan" && !tirpan.duruyorMu()) ||
      (ekran === "patoz" && patoz && !patoz.duruyorMu());
    if (!oynaniyor || gecen > 0.25 || hepsiBitti()) return;
    kayit.sure += gecen;
    if (aktifEv >= 0) kayit.evler[aktifEv].sure += gecen;
    sureGoster();
  }

  function hudGuncelle() {
    sureGoster();
    elPara.textContent = kayit.para.toLocaleString("tr-TR");
    elHarita.hidden = ekran !== "gorev";
    if (ekran === "harita") {
      const biten = kayit.evler.filter((e) => e.asama >= ADIM_SAYISI).length;
      elBilgi.textContent = "Köy Haritası (" + biten + "/3 Ev)";
      elEylem.hidden = true;
    } else if (ekran === "gorev" && aktifEv >= 0) {
      const ev = EV_TANIMLARI[aktifEv];
      const a = kayit.evler[aktifEv].asama;
      elBilgi.textContent = ev.ad + " • " + (a < ADIM_SAYISI ? adimYaz(aktifEv, a) : "Bitti");
    }
    olculendir();
  }

  function parcacik(x, y, renk, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      const a = rast(0, Math.PI * 2);
      const h = rast(50, 170);
      parcaciklar.push({ x, y, vx: Math.cos(a) * h, vy: Math.sin(a) * h - 30, r: rast(2.5, 5), renk, omur: rast(0.3, 0.55), max: 0.55 });
    }
  }

  function yazi(x, y, metin, renk) {
    yazilar.push({ x, y, metin, renk: renk || "#2B6B2E", omur: 1.0, max: 1.0 });
  }

  // ---------- Görev Başlatıcı (9 Aşama) ----------
  function gorevBaslat(evId) {
    const adim = ADIMLAR[kayit.evler[evId].asama];
    if (!adim) return;
    aktifEv = evId;
    const asama = adim.is;
    ekran = "gorev";
    gecisKalan = 0;
    parcaciklar = [];
    yazilar = [];
    elEylem.hidden = true;
    elEylemBtn.className = "";

    if (asama === 0) {
      // 1. Tırpan: motorlu tırpan oyununun kendisi, kendi sahnesinde açılır
      ekran = "tirpan";
      gorev = null;
      tirpan.basla({ adlar: EV_TANIMLARI[evId].bahceler });
      return;
    }
    if (asama === 1) {
      // 2. Fındık Toplama: 14 fındık yakala (kaçırılanlar oranı etkiler)
      gorev = { tip: 1, sepetX: 0.5, dusen: [], uret: 0.2, toplanan: 0, kacirilan: 0, hedef: 14 };
    } else if (asama === 2 || asama === 4) {
      // 3. I. Kurutma & 5. II. Kurutma (Harmana Serme & Yağmurda Muşamba)
      const deneMi = asama === 4;
      gorev = {
        tip: asama,
        deneMi,
        kuruma: 0,
        musamba: false,
        musambaAnim: 0,
        yagmur: false,
        uyariKalan: 0,
        sonrakiYagmur: 3.2,
        yagmurKalan: 0,
        damlalar: [],
        islanma: 0,
      };
      elEylem.hidden = false;
      eylemButonuGuncelle();
    } else if (asama === 3) {
      // 4. Patoz: traktörlü hortumlu patoz oyununun kendisi, kendi sahnesinde açılır
      if (patoz) {
        ekran = "patoz";
        gorev = null;
        patoz.basla();
        return;
      }
      gorev = { tip: 3, ogeler: [], uret: 0.2, ayiklanan: 0, kacan: 0, hedef: 8 };
    } else if (asama === 5) {
      // 6. Çuvallama & Satış
      gorev = { tip: 5, cuval: 0, hedef: 5, satildi: false };
      elEylem.hidden = false;
      elEylemBtn.textContent = "Çuvala Doldur (0/5)";
      elEylemBtn.className = "";
    } else if (asama === 6) {
      // 7. Işkın & Dal Kesme: 10 ışkın/dal
      const dallar = [];
      for (let i = 0; i < 10; i++) {
        const aci = -Math.PI * 0.88 + (i / 9) * Math.PI * 0.76;
        dallar.push({ x: 0.5 + Math.cos(aci) * rast(0.18, 0.34), y: 0.72 + Math.sin(aci) * rast(0.16, 0.36), kesildi: false });
      }
      gorev = { tip: 6, dallar, kesilen: 0, toplam: dallar.length };
    } else if (asama === 7) {
      // 8. Odun Taşı, Baltayla Kes & Odunluğa Diz
      gorev = { tip: 7, tasindi: false, kesilen: 0, hedef: 8, baltaAnim: 0 };
      elEylem.hidden = false;
      elEylemBtn.textContent = "Odunları Harmana Taşı";
      elEylemBtn.className = "altin";
    } else if (asama === 8) {
      // 9. Gübre & İlaçlama: 8 fındık ocağını gübrele
      const ocaklar = [];
      for (let i = 0; i < 8; i++) {
        const c = i % 4;
        const r = Math.floor(i / 4);
        ocaklar.push({ x: 0.2 + c * 0.2, y: 0.36 + r * 0.36, oran: 0 });
      }
      gorev = { tip: 8, ocaklar, biten: 0 };
    }
    hudGuncelle();
  }

  function eylemButonuGuncelle() {
    if (!gorev || (gorev.tip !== 2 && gorev.tip !== 4)) return;
    if (gorev.musamba) {
      elEylemBtn.textContent = gorev.yagmur ? "Muşamba Örtülü (Yağmur Dinmesini Bekle)" : "☀️ Muşambayı Aç (Kurut!)";
      elEylemBtn.className = gorev.yagmur ? "" : "altin";
    } else {
      elEylemBtn.textContent = (gorev.yagmur || gorev.uyariKalan > 0) ? "🌧️ HEMEN MUŞAMBAYI ÖRT!" : "Muşambayı Ört";
      elEylemBtn.className = (gorev.yagmur || gorev.uyariKalan > 0) ? "uyari" : "";
    }
  }

  function adimOraniHesapla() {
    if (!gorev) return 100;
    if (gorev.tip === 1) return Math.round((gorev.toplanan / Math.max(1, gorev.toplanan + (gorev.kacirilan || 0))) * 100);
    if (gorev.tip === 2 || gorev.tip === 4) return Math.max(20, Math.round(100 - (gorev.islanma || 0) * 18));
    if (gorev.tip === 3) return Math.round((gorev.ayiklanan / Math.max(1, gorev.ayiklanan + (gorev.kacan || 0))) * 100);
    return 100;
  }

  // İlk bahçenin oranını yazar; basamak için ikinci bahçe de gerekiyorsa true döner
  function ilkBahceMi(oran) {
    const evKayit = kayit.evler[aktifEv];
    if (siradakiBahce(evKayit) !== 0) return false;
    evKayit.bahceOran = [oran];
    kaydet();
    return true;
  }

  function adimIlerlet(oran, ozelRandiman) {
    const evKayit = kayit.evler[aktifEv];
    if (ozelRandiman == null && evKayit.bahceOran && evKayit.bahceOran.length) oran = (evKayit.bahceOran[0] + oran) / 2;
    evKayit.bahceOran = [];
    const yuzde = sinirla(Math.round(oran == null ? 100 : oran), 0, 100);
    const ekRandiman = ozelRandiman != null ? ozelRandiman : (yuzde >= 50 ? 11 : 7);
    evKayit.randiman = Math.min(55, (evKayit.randiman || 0) + ekRandiman);
    if (!Array.isArray(evKayit.sonuclar)) evKayit.sonuclar = [];
    evKayit.sonuclar[evKayit.asama] = { oran: yuzde, randiman: ekRandiman };
    evKayit.asama++;
    kaydet();
    olay("seruven_asama", { ev: EV_TANIMLARI[aktifEv].ad, asama: evKayit.asama, oran: yuzde, ekRandiman });
    return { yuzde, ekRandiman };
  }

  function asamaTamamla() {
    if (gecisKalan > 0) return;
    const evKayit = kayit.evler[aktifEv];
    const adim = ADIMLAR[evKayit.asama];
    const oran = adimOraniHesapla();
    if (ilkBahceMi(oran)) {
      ses.bitti();
      const adlar = EV_TANIMLARI[aktifEv].bahceler;
      yazi(W / 2, H * 0.42, "✓ " + adlar[0] + " tamam (%" + oran + "), sıra " + adlar[1] + " bahçesinde!", "#2B6B2E");
      parcacik(W / 2, H * 0.45, "#F2C12E", 16);
      gecisKalan = 1.25;
      hudGuncelle();
      return;
    }
    const { yuzde, ekRandiman } = adimIlerlet(oran);
    ses.bitti();
    yazi(W / 2, H * 0.42, "✓ " + ASAMALAR[adim.idx].ad + " (%" + yuzde + ") → +" + ekRandiman + " Randıman!", ekRandiman === 11 ? "#2B6B2E" : "#9C6708");
    parcacik(W / 2, H * 0.45, "#F2C12E", 16);
    elEylem.hidden = true;
    gecisKalan = 1.25;
    hudGuncelle();
  }

  function takipPaneliAc(evId) {
    aktifEv = evId;
    const ev = EV_TANIMLARI[evId];
    const ek = kayit.evler[evId];
    ekran = "takip";
    gorev = null;
    gecisKalan = 0;
    elEylem.hidden = true;

    const r = ek.randiman || 0;
    const fiyat = satisFiyati(r);
    const kg = ev.hedefKg;
    const tl = ek.asama >= ADIM_SAYISI ? kg * fiyat : 0;

    elTakipBaslik.textContent = ev.ad + " (" + ev.cesit + ") — 8 Basamak";
    const satisCls = ek.satildi ? (fiyat > 0 ? "tamam" : "dusuk") : (ek.asama >= ADIM_SAYISI ? "aktif" : "");
    const satisAlt = ek.satildi ? (fiyat > 0 ? "✓ Satıldı" : "Alınmadı") : (ek.asama >= ADIM_SAYISI ? "Sıradaki" : "Bekliyor");
    elTakipBasamaklar.innerHTML = ASAMALAR.map((a, i) => {
      const s = ek.sonuclar && ek.sonuclar[i];
      let cls = "";
      let alt = "Bekliyor";
      if (s) {
        cls = s.randiman >= 11 ? "tamam" : "dusuk";
        alt = "%" + s.oran + " → +" + s.randiman + " R";
      } else if (i === ek.asama) {
        cls = "aktif";
        alt = "Sıradaki";
      }
      return "<li class=\"" + cls + "\">" + (i + 1) + ". " + a.ad + "<b>" + alt + "</b></li>";
    }).join("") + "<li class=\"" + satisCls + "\">8. Satış<b>" + satisAlt + "</b></li>";

    elTakipRandiman.textContent = r + " / 55";
    elTakipKg.textContent = kg + " kg";
    elTakipTl.textContent = ek.asama < ADIM_SAYISI
      ? "7 basamak bitince"
      : (fiyat > 0 ? tl.toLocaleString("tr-TR") + " ₺ (" + fiyat + " ₺/kg)" : "Bu fındık alınmaz");

    elTakipBarem.querySelectorAll("tr").forEach((tr) => {
      const min = Number(tr.dataset.min);
      const uyuyor = ek.asama >= ADIM_SAYISI && (
        (min === 50 && r >= 50) ||
        (min === 45 && r >= 45 && r < 50) ||
        (min === 40 && r >= 40 && r < 45) ||
        (min === 0 && r < 40)
      );
      tr.classList.toggle("secili", uyuyor);
    });

    if (ek.satildi) {
      elTakipNot.textContent = "✓ Bu evin satışı tamamlandı!";
      elTakipDevam.hidden = true;
    } else if (ek.asama < ADIM_SAYISI) {
      elTakipNot.textContent = "Sıradaki basamak: " + (ek.asama + 1) + ". " + ASAMALAR[ek.asama].ad;
      elTakipDevam.textContent = (ek.asama + 1) + ". Basamağı Başlat: " + ASAMALAR[ek.asama].ad;
      elTakipDevam.hidden = false;
    } else if (fiyat > 0) {
      elTakipNot.textContent = "Hasat tamamlandı! " + r + " randıman ile " + kg + " kg × " + fiyat + " ₺ = " + tl.toLocaleString("tr-TR") + " ₺";
      elTakipDevam.textContent = "💰 Satış Yap (" + tl.toLocaleString("tr-TR") + " ₺)";
      elTakipDevam.hidden = false;
    } else {
      elTakipNot.textContent = "Randıman " + r + " (40'ın altı) — Tüccar: \"Bu fındık alınmaz!\"";
      elTakipDevam.textContent = "Satışı Kapat (0 ₺)";
      elTakipDevam.hidden = false;
    }

    elTakip.hidden = false;
    hudGuncelle();
  }

  // ---------- Tırpan aşaması (tirpan.js) ----------
  function sesiYenile() {
    sesAcik = oku(SES_ANAHTARI) !== "0";
    sesDugmeGuncelle();
  }
  const tirpan = window.DuayeriTirpan("tirpan-", {
    bitti(sonuc) {
      sesiYenile();
      const oran = sonuc && typeof sonuc.oran === "number" ? sonuc.oran : 55;
      const r = sonuc && typeof sonuc.randiman === "number" ? sonuc.randiman : (oran >= 55 ? 11 : 7);
      adimIlerlet(oran, r);
      takipPaneliAc(aktifEv);
    },
    vazgec() {
      sesiYenile();
      haritayaDon();
      sahne.focus({ preventScroll: true });
    },
  });

  // ---------- Patoz aşaması (patoz.js) ----------
  const patoz = window.DuayeriPatoz ? window.DuayeriPatoz("patoz-", {
    bitti(sonuc) {
      sesiYenile();
      const oran = sonuc && typeof sonuc.oran === "number" ? sonuc.oran : 50;
      const r = sonuc && typeof sonuc.randiman === "number" ? sonuc.randiman : (oran >= 50 ? 11 : 7);
      adimIlerlet(oran, r);
      takipPaneliAc(aktifEv);
    },
    vazgec() {
      sesiYenile();
      haritayaDon();
      sahne.focus({ preventScroll: true });
    },
  }) : null;

  function haritayaDon() {
    ekran = "harita";
    aktifEv = -1;
    gorev = null;
    gecisKalan = 0;
    elEylem.hidden = true;
    elTakip.hidden = true;
    hudGuncelle();

    kaydet();
    if (hepsiBitti()) sezonuBitir();
  }

  function sezonuBitir() {
    const sure = Math.max(1, Math.floor(kayit.sure));
    const ad = adTemizle(elAd.value) || "Yarışçı";
    const oncekiler = siralama();
    if (!kayit.bitti) {
      kayit.bitti = true;
      kaydet();
      const liste = yarisOku().concat({ ad, sure }).sort((a, b) => a.sure - b.sure).slice(0, 10);
      yaz(YARIS_ANAHTARI, JSON.stringify(liste));
      olay("seruven_bitti", { sure, kazanc: kayit.para });
    }
    const birinci = !oncekiler.length || sure < oncekiler[0].sure;
    const fark = rakip ? rakip.sure - sure : 0;
    $("sonucUnvan").textContent = birinci ? "Köyün En Hızlısı!" : "Sezon Tamam!";
    $("sonucNot").textContent = !rakip ? "Üç evin altı bahçesini de bitirdin."
      : fark > 0 ? rakip.ad + " " + saatYaz(fark) + " geride kaldı, yarışı sen kazandın!"
      : fark < 0 ? rakip.ad + " " + saatYaz(-fark) + " önde. Bir daha dene!" : rakip.ad + " ile aynı sürede bitirdin!";
    $("sonucSure").textContent = saatYaz(sure);
    $("sonucYeniRekor").hidden = !birinci || !oncekiler.length;
    $("sonucPara").textContent = kayit.para.toLocaleString("tr-TR") + " ₺";
    EV_TANIMLARI.forEach((ev) => { $("sonucEv" + ev.id).textContent = saatYaz(kayit.evler[ev.id].sure); });

    const elSira = $("sonucSira");
    elSira.textContent = "";
    let buldu = false;
    siralama().slice(0, 5).forEach((y) => {
      const li = document.createElement("li");
      const isim = document.createElement("span"), s = document.createElement("b");
      isim.textContent = y.ad;
      s.textContent = saatYaz(y.sure);
      if (!buldu && !y.rakip && y.sure === sure && y.ad === ad) { li.className = "ben"; buldu = true; }
      li.append(isim, s);
      elSira.append(li);
    });

    ekran = "sonuc";
    sahne.classList.remove("oynaniyor");
    tamEkranAyarla(false);
    elSonuc.hidden = false;
    $("sonucUnvan").focus({ preventScroll: true });
  }

  async function paylas() {
    const ad = adTemizle(elAd.value), sure = Math.floor(kayit.sure);
    const adres = location.origin + location.pathname + "?sure=" + sure + (ad ? "&rakip=" + encodeURIComponent(ad) : "");
    const metin = "Duayeri Köyü'nde fındık sezonunu " + saatYaz(sure) + " sürede bitirdim! Beni geçebilir misin?";
    olay("oyun_paylas", { oyun: "seruven", sure });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Duayeri Hasat Serüveni", text: metin, url: adres });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(metin + " " + adres), "_blank", "noopener");
  }

  // ---------- Güncelleme ----------
  function guncelle(dt) {
    zaman += dt;

    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.omur -= dt;
      if (p.omur <= 0) parcaciklar.splice(i, 1);
    }
    for (let i = yazilar.length - 1; i >= 0; i--) {
      const yz = yazilar[i];
      yz.y -= 34 * dt;
      yz.omur -= dt;
      if (yz.omur <= 0) yazilar.splice(i, 1);
    }

    if (ekran !== "gorev" || !gorev) return;

    if (gecisKalan > 0) {
      gecisKalan -= dt;
      if (gecisKalan <= 0) {
        if (siradakiBahce(kayit.evler[aktifEv]) === 1) gorevBaslat(aktifEv);
        else takipPaneliAc(aktifEv);
      }
      return;
    }

    if (gorev.tip === 1) {
      // Fındık Toplama
      gorev.uret -= dt;
      if (gorev.uret <= 0) {
        gorev.dusen.push({ x: rast(0.12, 0.88), y: 0.16, vy: rast(0.28, 0.42), altin: Math.random() < 0.15 });
        gorev.uret = rast(0.42, 0.72);
      }
      const sepPx = gorev.sepetX * W;
      const sepPy = H * 0.82;
      for (let i = gorev.dusen.length - 1; i >= 0; i--) {
        const f = gorev.dusen[i];
        f.y += f.vy * dt;
        const fx = f.x * W;
        const fy = f.y * H;
        if (Math.abs(fx - sepPx) < 58 && Math.abs(fy - sepPy) < 34) {
          gorev.dusen.splice(i, 1);
          gorev.toplanan += f.altin ? 2 : 1;
          ses.tik();
          parcacik(fx, fy, f.altin ? "#F2C12E" : "#D4954E", 6);
          yazi(fx, fy - 14, f.altin ? "+2 Altın!" : "+1", "#2B6B2E");
          if (gorev.toplanan >= gorev.hedef) { asamaTamamla(); return; }
        } else if (f.y > 1.02) {
          gorev.dusen.splice(i, 1);
          gorev.kacirilan = (gorev.kacirilan || 0) + 1;
        }
      }
    } else if (gorev.tip === 2 || gorev.tip === 4) {
      // Harmana Ser & Yağmurda Muşamba
      const hedefAnim = gorev.musamba ? 1 : 0;
      gorev.musambaAnim += (hedefAnim - gorev.musambaAnim) * Math.min(1, dt * 8);

      if (!gorev.yagmur && gorev.uyariKalan <= 0) {
        gorev.sonrakiYagmur -= dt;
        if (gorev.sonrakiYagmur <= 0 && gorev.kuruma < 88) {
          gorev.uyariKalan = 1.6;
          ses.uyari();
          yazi(W / 2, Math.max(H * 0.28, ustPay + 72), "☁️ YAĞMUR GELİYOR! Muşambayı Ört!", "#A32A1C");
          eylemButonuGuncelle();
        }
      } else if (gorev.uyariKalan > 0) {
        gorev.uyariKalan -= dt;
        if (gorev.uyariKalan <= 0) {
          gorev.yagmur = true;
          gorev.yagmurKalan = 3.8;
          eylemButonuGuncelle();
        }
      } else if (gorev.yagmur) {
        gorev.yagmurKalan -= dt;
        if (Math.random() < 0.7) gorev.damlalar.push({ x: rast(0, W), y: -10, vy: rast(360, 520) });
        if (!gorev.musamba) {
          gorev.islanma += dt;
          gorev.kuruma = Math.max(0, gorev.kuruma - dt * 5);
          kayit.evler[aktifEv].kalite = Math.max(60, kayit.evler[aktifEv].kalite - dt * 4);
        }
        if (gorev.yagmurKalan <= 0) {
          gorev.yagmur = false;
          gorev.sonrakiYagmur = 4.6;
          yazi(W / 2, Math.max(H * 0.28, ustPay + 72), "☀️ Yağmur dindi! Muşambayı aç!", "#9C6708");
          eylemButonuGuncelle();
        }
      }

      if (!gorev.yagmur && !gorev.musamba) {
        gorev.kuruma = Math.min(100, gorev.kuruma + dt * 11.5);
        if (gorev.kuruma >= 100) { asamaTamamla(); return; }
      }

      for (let i = gorev.damlalar.length - 1; i >= 0; i--) {
        gorev.damlalar[i].y += gorev.damlalar[i].vy * dt;
        if (gorev.damlalar[i].y > H + 20) gorev.damlalar.splice(i, 1);
      }
    } else if (gorev.tip === 3) {
      // Patoz
      gorev.uret -= dt;
      if (gorev.uret <= 0) {
        const kotu = Math.random() < 0.62;
        gorev.ogeler.push({ x: rast(0.28, 0.72), y: 0.2, vy: rast(0.2, 0.28), kotu, tas: Math.random() < 0.5 });
        gorev.uret = rast(0.55, 0.85);
      }
      for (let i = gorev.ogeler.length - 1; i >= 0; i--) {
        const o = gorev.ogeler[i];
        o.y += o.vy * dt;
        if (o.y > 0.84) {
          gorev.ogeler.splice(i, 1);
          if (!o.kotu) {
            ses.tik();
            parcacik(o.x * W, H * 0.84, "#D4954E", 4);
          } else {
            gorev.kacan = (gorev.kacan || 0) + 1;
            ses.uyari();
            yazi(o.x * W, H * 0.78, "Çöp kaçtı!", "#A32A1C");
          }
        }
      }
    } else if (gorev.tip === 7) {
      // Balta
      if (gorev.baltaAnim > 0) gorev.baltaAnim = Math.max(0, gorev.baltaAnim - dt * 5);
    } else if (gorev.tip === 8) {
      // Gübre & İlaçlama
      if (basili) gubreKontrol(fare.x, fare.y, dt);
    }
  }

  function gubreKontrol(px, py, dt) {
    if (!gorev || gorev.tip !== 8) return;
    for (const oc of gorev.ocaklar) {
      if (oc.oran >= 1) continue;
      if (Math.hypot(oc.x * W - px, oc.y * H - py) < 58) {
        oc.oran = Math.min(1, oc.oran + (dt ? dt * 1.9 : 0.45));
        if (Math.random() < 0.35) parcacik(oc.x * W, oc.y * H, "#7CC6E8", 2);
        if (oc.oran >= 1) {
          gorev.biten++;
          ses.tik();
          parcacik(oc.x * W, oc.y * H, "#5FA842", 10);
          yazi(oc.x * W, oc.y * H - 24, "✓ Gübrelendi!", "#2B6B2E");
          if (gorev.biten >= gorev.ocaklar.length) { asamaTamamla(); return; }
        }
      }
    }
  }

  function eylemTetikle() {
    if (ekran !== "gorev" || !gorev || gecisKalan > 0) return;
    if (gorev.tip === 2 || gorev.tip === 4) {
      gorev.musamba = !gorev.musamba;
      ses.musamba();
      eylemButonuGuncelle();
    } else if (gorev.tip === 5) {
      if (gorev.cuval < gorev.hedef) {
        gorev.cuval++;
        ses.tik();
        parcacik(W * 0.5, H * 0.56, "#D4954E", 8);
        if (gorev.cuval < gorev.hedef) {
          elEylemBtn.textContent = "Çuvala Doldur (" + gorev.cuval + "/" + gorev.hedef + ")";
        } else {
          elEylemBtn.textContent = "💰 Kantarda Tart & Tüccara Sat!";
          elEylemBtn.className = "altin";
        }
      } else if (!gorev.satildi) {
        gorev.satildi = true;
        const ev = EV_TANIMLARI[aktifEv];
        const kaliteCarpan = sinirla(kayit.evler[aktifEv].kalite / 100, 0.7, 1);
        const kazanc = Math.round(ev.hedefKg * ev.fiyat * kaliteCarpan);
        kayit.para += kazanc;
        kayit.satilanKg += ev.hedefKg;
        ses.para();
        parcacik(W * 0.5, H * 0.5, "#F2C12E", 18);
        yazi(W * 0.5, H * 0.36, "+" + kazanc.toLocaleString("tr-TR") + " ₺ Kazandın!", "#8F5A00");
        asamaTamamla();
      }
    } else if (gorev.tip === 7) {
      if (!gorev.tasindi) {
        gorev.tasindi = true;
        ses.tik();
        elEylemBtn.textContent = "🪓 Baltayla Kes (0/" + gorev.hedef + ")";
        elEylemBtn.className = "";
        yazi(W * 0.5, H * 0.35, "Odunlar harmana geldi, balta ile kes!", "#5A3B22");
      } else {
        gorev.kesilen++;
        gorev.baltaAnim = 1;
        ses.balta();
        parcacik(W * 0.45, H * 0.58, "#C99A60", 9);
        elEylemBtn.textContent = "🪓 Baltayla Kes (" + gorev.kesilen + "/" + gorev.hedef + ")";
        if (gorev.kesilen >= gorev.hedef) {
          yazi(W * 0.76, H * 0.42, "Odunluk Doldu!", "#2B6B2E");
          asamaTamamla();
        }
      }
    }
  }

  // ---------- Çizim: Köy Haritası ----------
  function poligonIci(px, py, pts) {
    let icinde = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0] * W, yi = pts[i][1] * H;
      const xj = pts[j][0] * W, yj = pts[j][1] * H;
      if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) icinde = !icinde;
    }
    return icinde;
  }

  function cizHarita() {
    // Yoğun Karadeniz fındık bahçesi yeşili
    ctx.fillStyle = "#2E5730";
    ctx.fillRect(0, 0, W, H);

    // Fındık ağaç kümeleri (sağ alt dahil tüm çevre yemyeşil orman — sağ alttaki ev YOK!)
    for (const a of agaclar) {
      ctx.fillStyle = a.ton === 0 ? "#244727" : a.ton === 1 ? "#356336" : "#3E703C";
      ctx.beginPath();
      ctx.arc(a.x * W, a.y * H, a.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ortadan kıvrılan köy toprak yolu (uydu fotoğrafındaki gibi)
    ctx.strokeStyle = "#8C7D5E";
    ctx.lineWidth = Math.max(14, W * 0.022);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(W * 0.36, H * 0.14);
    ctx.quadraticCurveTo(W * 0.46, H * 0.48, W * 0.48, H * 0.96);
    ctx.stroke();
    ctx.strokeStyle = "#B3A382";
    ctx.lineWidth = 4;
    ctx.stroke();

    // 3 Parsel ve 3 Ev
    for (const ev of EV_TANIMLARI) {
      const durum = kayit.evler[ev.id];
      const bitti = !!durum.satildi;
      const secili = hoverEv === ev.id;
      const siradaki = ADIMLAR[durum.asama];

      // Evin iki bahçesi: otu biçilen bahçe açık yeşile döner
      ev.alanlar.forEach((pts, b) => {
        ctx.save();
        ctx.beginPath();
        pts.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(px * W, py * H);
          else ctx.lineTo(px * W, py * H);
        });
        ctx.closePath();
        ctx.fillStyle = bitti ? "rgba(242, 193, 46, 0.22)" : (isBitti(durum, 0) ? "rgba(190, 214, 124, 0.42)" : "rgba(180, 205, 140, 0.12)");
        ctx.fill();
        if (secili) {
          ctx.fillStyle = "rgba(255, 251, 239, 0.14)";
          ctx.fill();
        }
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = bitti ? "#F2C12E" : (secili ? "#FFF5C0" : "rgba(255, 251, 239, 0.52)");
        ctx.lineWidth = secili ? 3.5 : 2;
        ctx.stroke();
        ctx.restore();
      });

      // Ev ve önündeki harman düzlüğü
      const ex = ev.cx * W;
      const ey = ev.cy * H;
      // Yatay telefonda parseller kısalır: ev ve etiketler de küçülür, üst üste binmez
      const k = sinirla(H / 440, 0.7, 1);
      const punto = Math.max(11, Math.round(13 * k));

      // Harman alanı
      ctx.fillStyle = "#C7B58C";
      ctx.beginPath();
      ctx.ellipse(ex + 52 * k, ey + 14 * k, 34 * k, 22 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      if (siradaki && (siradaki.is === 2 || siradaki.is === 4)) {
        ctx.fillStyle = "#B06931";
        ctx.beginPath();
        ctx.ellipse(ex + 52 * k, ey + 14 * k, 22 * k, 13 * k, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ev çatısı (kuş bakışı)
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ev.aci);
      ctx.scale(k, k);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(-30, -22, 66, 50);
      ctx.fillStyle = ev.cati;
      ctx.strokeStyle = ev.catiKoyu;
      ctx.lineWidth = 3;
      ctx.fillRect(-32, -25, 64, 50);
      ctx.strokeRect(-32, -25, 64, 50);
      // Çatı sırtı
      ctx.strokeStyle = ev.catiKoyu;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
      ctx.restore();

      // Odunluk (odun kesme bitince dolu görünür)
      if (isBitti(durum, 7, -1)) {
        ctx.fillStyle = "#8C5A2B";
        ctx.fillRect(ex - 54, ey + 14, 22, 14);
        ctx.strokeStyle = "#4A2B0F";
        ctx.strokeRect(ex - 54, ey + 14, 22, 14);
      }

      // Ev bilgi etiketi
      const etiket = bitti ? "✓ Satıldı (" + durum.randiman + " R)" : (durum.asama >= ADIM_SAYISI ? "Satışa Hazır →" : adimYaz(ev.id, durum.asama) + " →");
      ctx.save();
      // Dar ekranda etiketler iki kenara yaslanır, üst üste binmez
      const dar = W < 480;
      const yari = dar ? 86 : Math.max(78, 92 * k);
      const bx = dar ? (ev.cx > 0.5 ? W - yari - 6 : yari + 6) : ex;
      const by = ey + 52 * k;
      ctx.fillStyle = bitti ? "#2B6B2E" : (secili ? "#FFFBEF" : "rgba(255, 251, 239, 0.94)");
      ctx.strokeStyle = bitti ? "#F2C12E" : "#693F18";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - yari, by - 22 * k, yari * 2, 46 * k, 12 * k);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = bitti ? "#FFFBEF" : "#2D2116";
      ctx.font = "800 " + punto + "px Inter, sans-serif";
      ctx.fillText(ev.ad + " (" + ev.cesit.split(" ")[0] + ")", bx, by - 6 * k);
      ctx.fillStyle = bitti ? "#FFE58F" : "#8A4B12";
      ctx.font = "700 " + Math.min(12, punto) + "px Inter, sans-serif";
      ctx.fillText(etiket, bx, by + 11 * k);
      ctx.restore();

      // Bahçe adları
      ev.alanlar.forEach((pts, b) => {
        const ys = pts.map((p) => p[1] * H);
        const ust = Math.max(Math.min(...ys), ustPay - 14), alt = Math.max(...ys);
        const sira = durum.asama === 0 || siradakiBahce(durum) === b;
        const ad = (bitti ? "✓ " : "") + ev.bahceler[b];
        ctx.font = "800 " + punto + "px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const g = ctx.measureText(ad).width + 22 * k;
        // Havli'nin adı evin üstünde, ikinci bahçenin adı kendi alanının ortasında durur
        const x = b ? bx : Math.max(pts[0][0] * W, pts[3][0] * W) + g / 2 + 8;
        const y = b ? (ust + alt) / 2 : ust + 20 * k;
        ctx.fillStyle = sira ? "#F2C12E" : "rgba(26, 46, 28, 0.86)";
        ctx.beginPath();
        ctx.roundRect(x - g / 2, y - 12 * k, g, 24 * k, 12 * k);
        ctx.fill();
        ctx.fillStyle = sira ? "#2D2116" : "#FFFBEF";
        ctx.fillText(ad, x, y + 1);
      });
    }

    // Alt sağ ipucu şeridi (ev etiketleriyle çakışmaz)
    const hedef = siralama()[0];
    const ipucu = hedef ? "Geçilecek süre: " + saatYaz(hedef.sure) + " (" + hedef.ad + ")" : "Bir eve tıkla, sıradaki işi başlat!";
    const darIpucu = W <= 640;
    ctx.font = "700 " + (darIpucu ? 12 : 13) + "px Inter, sans-serif";
    const ipucuG = Math.min(W - 16, ctx.measureText(ipucu).width + (darIpucu ? 24 : 32));
    const ipucuX = W - ipucuG - (darIpucu ? 8 : 18);
    ctx.fillStyle = "rgba(26, 46, 28, 0.86)";
    ctx.beginPath();
    ctx.roundRect(ipucuX, H - 42, ipucuG, 30, 15);
    ctx.fill();
    ctx.fillStyle = "#FFFBEF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ipucu, ipucuX + ipucuG / 2, H - 27);
  }

  // ---------- Çizim: 9 Görev Sahnesi ----------
  function ilerlemeCubuguCiz(etiket, oran) {
    ctx.font = "800 13px Inter, sans-serif";
    const metinG = ctx.measureText(etiket).width + 28;
    const kutuG = Math.min(W - 24, Math.max(300, metinG));
    const cubukG = Math.min(kutuG - 24, 340);
    const x = (W - cubukG) / 2;
    const y = ustPay + 8;
    ctx.fillStyle = "rgba(255, 251, 239, 0.94)";
    ctx.beginPath();
    ctx.roundRect((W - kutuG) / 2, y - 8, kutuG, 42, 14);
    ctx.fill();
    ctx.fillStyle = "#3E2C18";
    ctx.textAlign = "center";
    ctx.fillText(etiket, W / 2, y + 6);
    ctx.fillStyle = "#DDD2B8";
    ctx.beginPath();
    ctx.roundRect(x, y + 16, cubukG, 12, 6);
    ctx.fill();
    ctx.fillStyle = "#3E7A4B";
    ctx.beginPath();
    ctx.roundRect(x, y + 16, cubukG * sinirla(oran, 0, 1), 12, 6);
    ctx.fill();
  }

  function cizGorev() {
    if (!gorev) return;

    if (gorev.tip === 1) {
      // 2. Fındık Toplama
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, "#CFE3DC");
      gr.addColorStop(0.75, "#F2EAD0");
      gr.addColorStop(1, "#6C9549");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);

      // Üst dal
      ctx.strokeStyle = "#5A3B22";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, 72); ctx.quadraticCurveTo(W / 2, 100, W, 68);
      ctx.stroke();

      for (const f of gorev.dusen) {
        ctx.fillStyle = f.altin ? "#F2C12E" : "#B06931";
        ctx.strokeStyle = f.altin ? "#9C6708" : "#693816";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(f.x * W, f.y * H, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Sepet
      const sx = gorev.sepetX * W, sy = H * 0.82;
      ctx.fillStyle = "#B57D43";
      ctx.strokeStyle = "#6F4820";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 54, sy - 16);
      ctx.lineTo(sx + 54, sy - 16);
      ctx.lineTo(sx + 40, sy + 28);
      ctx.lineTo(sx - 40, sy + 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ilerlemeCubuguCiz("Sepeti kaydırıp düşen fındıkları yakala (" + gorev.toplanan + "/" + gorev.hedef + ")", gorev.toplanan / gorev.hedef);
    } else if (gorev.tip === 2 || gorev.tip === 4) {
      // 3. & 5. Harmana Ser & Yağmurda Muşamba
      const hava = gorev.yagmur ? "#6B7C88" : (gorev.uyariKalan > 0 ? "#9AA8B0" : "#BCE0E6");
      ctx.fillStyle = hava;
      ctx.fillRect(0, 0, W, H);

      // Güneş veya Bulut
      if (gorev.yagmur || gorev.uyariKalan > 0) {
        ctx.fillStyle = "#48545C";
        for (const cx of [W * 0.3, W * 0.5, W * 0.7]) {
          ctx.beginPath();
          ctx.arc(cx, 120, 38, 0, Math.PI * 2);
          ctx.arc(cx + 34, 126, 30, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = "#FFD95A";
        ctx.beginPath();
        ctx.arc(W * 0.82, 120, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Harman zemini
      ctx.fillStyle = "#C9B484";
      ctx.fillRect(0, H * 0.44, W, H * 0.56);

      // Serili fındık alanı
      const hx = W * 0.14, hy = H * 0.48, hg = W * 0.72, hyk = H * 0.34;
      ctx.fillStyle = "#EFE3C2";
      ctx.strokeStyle = "#8C5A2B";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(hx, hy, hg, hyk, 16);
      ctx.fill();
      ctx.stroke();

      // Fındık taneleri (zuruf yeşil-kahve vs dene parlak kahve)
      for (let i = 0; i < 65; i++) {
        const fx = hx + 22 + ((i * 53) % Math.max(40, Math.floor(hg - 44)));
        const fy = hy + 20 + ((i * 37) % Math.max(40, Math.floor(hyk - 40)));
        ctx.fillStyle = gorev.deneMi ? (i % 2 === 0 ? "#B06931" : "#C97D3B") : (i % 3 === 0 ? "#6C9643" : "#A66A32");
        ctx.beginPath();
        ctx.arc(fx, fy, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mavi Muşamba Örtüsü (animasyonlu kayar!)
      if (gorev.musambaAnim > 0.02) {
        const mg = hg * gorev.musambaAnim;
        ctx.fillStyle = "rgba(38, 108, 178, 0.92)";
        ctx.strokeStyle = "#194C80";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(hx, hy, mg, hyk, 14);
        ctx.fill();
        ctx.stroke();
        if (gorev.musambaAnim > 0.5) {
          ctx.fillStyle = "#EAF4FF";
          ctx.font = "800 18px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("MUŞAMBA ÖRTÜLÜ", hx + mg / 2, hy + hyk / 2);
        }
      }

      // Yağmur damlaları
      ctx.strokeStyle = "rgba(210, 236, 255, 0.85)";
      ctx.lineWidth = 2;
      for (const d of gorev.damlalar) {
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + 16);
        ctx.stroke();
      }

      const baslik = (gorev.deneMi ? "Dene Fındık Kurutma: %" : "Harman Kurutma: %") + Math.round(gorev.kuruma) +
        (gorev.yagmur ? " • 🌧️ YAĞMUR!" : " • ☀️ GÜNEŞLİ");
      ilerlemeCubuguCiz(baslik, gorev.kuruma / 100);
    } else if (gorev.tip === 3) {
      // 4. Patoz
      ctx.fillStyle = "#E9DFC0";
      ctx.fillRect(0, 0, W, H);
      const ex = W * 0.24, eg = W * 0.52;
      ctx.fillStyle = "#F9F3E1";
      ctx.strokeStyle = "#8C5A2B";
      ctx.lineWidth = 6;
      ctx.fillRect(ex, 118, eg, H - 190);
      ctx.strokeRect(ex, 118, eg, H - 190);
      ctx.fillStyle = "#B83B28";
      ctx.fillRect(ex - 16, 62, eg + 32, 58);
      ctx.fillStyle = "#FFF5D6";
      ctx.font = "800 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PATOZ ELEĞİ — TAŞ VE ZURUFA TIKLA!", W / 2, 95);

      for (const o of gorev.ogeler) {
        const ox = o.x * W, oy = o.y * H;
        ctx.fillStyle = o.kotu ? (o.tas ? "#7E7A72" : "#5D8C42") : "#B06931";
        ctx.strokeStyle = "#3E2C18";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, o.kotu ? 18 : 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Çuval
      ctx.fillStyle = "#C99A60";
      ctx.fillRect(ex - 10, H - 72, eg + 20, 72);
      ilerlemeCubuguCiz("Patozdan gelen taş/zuruflara tıkla (" + gorev.ayiklanan + "/" + gorev.hedef + ")", gorev.ayiklanan / gorev.hedef);
    } else if (gorev.tip === 5) {
      // 6. Çuvallama & Satış
      ctx.fillStyle = "#EFE4C8";
      ctx.fillRect(0, 0, W, H);
      const ev = EV_TANIMLARI[aktifEv];
      for (let i = 0; i < gorev.hedef; i++) {
        const cx = W * 0.22 + i * (W * 0.14);
        const dolu = i < gorev.cuval;
        ctx.fillStyle = dolu ? "#C99A60" : "rgba(180,150,110,0.3)";
        ctx.strokeStyle = "#6F4820";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx - 28, H * 0.44, 56, 86, 14);
        ctx.fill();
        ctx.stroke();
        if (dolu) {
          ctx.fillStyle = "#693816";
          ctx.font = "800 12px Inter, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("DUAYERİ", cx, H * 0.54);
        }
      }
      ilerlemeCubuguCiz(ev.cesit + " (" + ev.hedefKg + " kg × " + ev.fiyat + " ₺) — Çuvalla ve Sat!", gorev.cuval / gorev.hedef);
    } else if (gorev.tip === 6) {
      // 7. Işkın & Dal Kesme
      ctx.fillStyle = "#D4E6D6";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#7BA44D";
      ctx.fillRect(0, H * 0.7, W, H * 0.3);
      // Ana gövdeler
      ctx.strokeStyle = "#6B4423";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(W * 0.48, H * 0.78); ctx.lineTo(W * 0.44, H * 0.24);
      ctx.moveTo(W * 0.52, H * 0.78); ctx.lineTo(W * 0.56, H * 0.26);
      ctx.stroke();
      for (const d of gorev.dallar) {
        if (d.kesildi) continue;
        const dx = d.x * W, dy = d.y * H;
        ctx.strokeStyle = "#5B943D";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(W * 0.5, H * 0.75);
        ctx.lineTo(dx, dy);
        ctx.stroke();
        ctx.fillStyle = "#77B552";
        ctx.beginPath();
        ctx.arc(dx, dy, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ilerlemeCubuguCiz("Yeşil ışkın ve dallara tıklayarak buda (" + gorev.kesilen + "/" + gorev.toplam + ")", gorev.kesilen / gorev.toplam);
    } else if (gorev.tip === 7) {
      // 8. Odun Taşı, Baltayla Kes & Odunluğa Diz
      ctx.fillStyle = "#E6D8B5";
      ctx.fillRect(0, 0, W, H);
      // Sol: Odun yığını
      if (!gorev.tasindi) {
        ctx.fillStyle = "#7A4C22";
        for (let i = 0; i < 4; i++) ctx.fillRect(W * 0.14, H * 0.56 + i * 14, 110, 11);
      }
      // Orta: Kesim kütüğü & Balta
      ctx.fillStyle = "#8C5A2B";
      ctx.fillRect(W * 0.41, H * 0.58, 74, 72);
      ctx.fillStyle = "#E5C69B";
      ctx.beginPath();
      ctx.ellipse(W * 0.41 + 37, H * 0.58, 37, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      if (gorev.tasindi && gorev.kesilen < gorev.hedef) {
        ctx.fillStyle = "#6B4423";
        ctx.fillRect(W * 0.41 + 12, H * 0.53, 50, 14);
        // Balta
        ctx.save();
        ctx.translate(W * 0.52, H * 0.46);
        ctx.rotate(-0.6 + gorev.baltaAnim * 1.15);
        ctx.strokeStyle = "#8F5C2C";
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, -34); ctx.stroke();
        ctx.fillStyle = "#9BA4AA";
        ctx.fillRect(-26, -34, 28, 22);
        ctx.restore();
      }
      // Sağ: Odunluk (kesildikçe dolar!)
      ctx.strokeStyle = "#5A3B22";
      ctx.lineWidth = 5;
      ctx.strokeRect(W * 0.68, H * 0.36, 150, 120);
      ctx.fillStyle = "#7A4C22";
      for (let i = 0; i < gorev.kesilen; i++) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        ctx.fillRect(W * 0.68 + 10 + col * 34, H * 0.36 + 86 - row * 28, 28, 22);
      }
      ctx.fillStyle = "#4A2B0F";
      ctx.font = "800 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ODUNLUK", W * 0.68 + 75, H * 0.34);
      ilerlemeCubuguCiz(gorev.tasindi ? "Odunları baltayla kesip odunluğa diz (" + gorev.kesilen + "/" + gorev.hedef + ")" : "Kesilen dalları harmana taşı!", gorev.kesilen / gorev.hedef);
    } else if (gorev.tip === 8) {
      // 9. Gübre & İlaçlama
      ctx.fillStyle = "#84AB56";
      ctx.fillRect(0, 0, W, H);
      for (const oc of gorev.ocaklar) {
        const ox = oc.x * W, oy = oc.y * H;
        ctx.fillStyle = oc.oran >= 1 ? "#2E6E2E" : "#5D7A3C";
        ctx.beginPath();
        ctx.arc(ox, oy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = oc.oran >= 1 ? "#F2C12E" : "#3E5426";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#FFFBEF";
        ctx.font = "800 13px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(oc.oran >= 1 ? "✓" : Math.round(oc.oran * 100) + "%", ox, oy + 4);
      }
      ilerlemeCubuguCiz("Ocakların üstünde gezdirerek gübrele & ilaçla (" + gorev.biten + "/8)", gorev.biten / 8);
    }
  }

  function ciz() {
    ctx.clearRect(0, 0, W, H);
    if (ekran !== "gorev") {
      cizHarita();
    } else {
      cizGorev();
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
      ctx.font = "800 19px Inter, sans-serif";
      const sigar = Math.min(1, (W - 24) / ctx.measureText(yz.metin).width);
      if (sigar < 1) ctx.font = "800 " + 19 * sigar + "px Inter, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 251, 239, 0.94)";
      ctx.strokeText(yz.metin, yz.x, yz.y);
      ctx.fillStyle = yz.renk;
      ctx.fillText(yz.metin, yz.x, yz.y);
      ctx.restore();
    }
  }

  function dongu(simdi) {
    const gecen = sonKare ? (simdi - sonKare) / 1000 : 0.016;
    sonKare = simdi;
    saatIsle(gecen);
    guncelle(Math.min(0.05, gecen));
    if (ekran !== "tirpan" && ekran !== "patoz") ciz();
    requestAnimationFrame(dongu);
  }

  // ---------- Girdi ----------
  function nokta(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
  }

  canvas.addEventListener("pointermove", (ev) => {
    const p = nokta(ev);
    fare = p;
    if (ekran === "harita") {
      hoverEv = -1;
      for (const evT of EV_TANIMLARI) {
        if (poligonIci(p.x, p.y, evT.parsel)) { hoverEv = evT.id; break; }
      }
    } else if (ekran === "gorev" && gorev) {
      if (gorev.tip === 1) gorev.sepetX = sinirla(p.x / W, 0.08, 0.92);
    }
  });

  canvas.addEventListener("pointerdown", (ev) => {
    const p = nokta(ev);
    fare = p;
    basili = true;
    if (ekran === "harita") {
      for (const evT of EV_TANIMLARI) {
        if (poligonIci(p.x, p.y, evT.parsel)) {
          ses.tik();
          takipPaneliAc(evT.id);
          return;
        }
      }
    } else if (ekran === "gorev" && gorev && gecisKalan <= 0) {
      if (gorev.tip === 1) gorev.sepetX = sinirla(p.x / W, 0.08, 0.92);
      else if (gorev.tip === 2 || gorev.tip === 4 || gorev.tip === 5 || gorev.tip === 7) eylemTetikle();
      else if (gorev.tip === 3) {
        for (let i = gorev.ogeler.length - 1; i >= 0; i--) {
          const o = gorev.ogeler[i];
          if (o.kotu && Math.hypot(o.x * W - p.x, o.y * H - p.y) < 34) {
            gorev.ogeler.splice(i, 1);
            gorev.ayiklanan++;
            ses.tik();
            parcacik(o.x * W, o.y * H, "#7E7A72", 7);
            if (gorev.ayiklanan >= gorev.hedef) asamaTamamla();
            return;
          }
        }
      } else if (gorev.tip === 6) {
        for (const d of gorev.dallar) {
          if (!d.kesildi && Math.hypot(d.x * W - p.x, d.y * H - p.y) < 34) {
            d.kesildi = true;
            gorev.kesilen++;
            ses.kes();
            parcacik(d.x * W, d.y * H, "#77B552", 7);
            if (gorev.kesilen >= gorev.toplam) asamaTamamla();
            return;
          }
        }
      } else if (gorev.tip === 8) {
        gubreKontrol(p.x, p.y, 0);
      }
    }
  });

  window.addEventListener("pointerup", () => { basili = false; });

  window.addEventListener("keydown", (ev) => {
    if (ekran !== "gorev" || !gorev) return;
    if (gorev.tip === 1) {
      if (ev.key === "ArrowLeft") { ev.preventDefault(); gorev.sepetX = sinirla(gorev.sepetX - 0.07, 0.08, 0.92); }
      if (ev.key === "ArrowRight") { ev.preventDefault(); gorev.sepetX = sinirla(gorev.sepetX + 0.07, 0.08, 0.92); }
    } else if (ev.code === "Space" || ev.code === "Enter") {
      if (gorev.tip === 2 || gorev.tip === 4 || gorev.tip === 5 || gorev.tip === 7) {
        ev.preventDefault();
        eylemTetikle();
      } else if (gorev.tip === 3) {
        ev.preventDefault();
        const idx = gorev.ogeler.findIndex((o) => o.kotu);
        if (idx >= 0) {
          const o = gorev.ogeler.splice(idx, 1)[0];
          gorev.ayiklanan++;
          ses.tik();
          parcacik(o.x * W, o.y * H, "#7E7A72", 7);
          if (gorev.ayiklanan >= gorev.hedef) asamaTamamla();
        }
      }
    } else if (ev.key === "Escape") {
      haritayaDon();
    }
  });

  function tamEkranAyarla(acik) {
    document.documentElement.classList.toggle("oyun-tam-ekran", acik && tamEkranMi.matches);
    olculendir();
  }

  function haritayiAc() {
    sesHazirla();
    const ad = adTemizle(elAd.value);
    elAd.value = ad;
    yaz(AD_ANAHTARI, ad);
    if (kayit.bitti) kayit = yeniKayit();
    ekran = "harita";
    elGiris.hidden = true;
    elSonuc.hidden = true;
    sahne.classList.add("oynaniyor");
    tamEkranAyarla(true);
    hudGuncelle();
    sahne.focus({ preventScroll: true });
    // Son iş bitmiş ama sonuç görülmeden sayfa kapanmışsa
    if (hepsiBitti()) sezonuBitir();
  }

  function cikis() {
    kaydet();
    ekran = "giris";
    aktifEv = -1;
    gorev = null;
    elEylem.hidden = true;
    elTakip.hidden = true;
    sahne.classList.remove("oynaniyor");
    tamEkranAyarla(false);
    elSonuc.hidden = true;
    elGiris.hidden = false;
    girisGuncelle();
  }

  function sifirlaVeBasla() {
    kayit = yeniKayit();
    kaydet();
    haritayiAc();
  }

  elTakipDevam.addEventListener("click", () => {
    if (aktifEv < 0) return;
    const ek = kayit.evler[aktifEv];
    const ev = EV_TANIMLARI[aktifEv];
    if (ek.asama < ADIM_SAYISI) {
      elTakip.hidden = true;
      gorevBaslat(aktifEv);
    } else if (!ek.satildi) {
      const fiyat = satisFiyati(ek.randiman || 0);
      const tl = fiyat > 0 ? ev.hedefKg * fiyat : 0;
      ek.satildi = true;
      if (tl > 0) {
        kayit.para += tl;
        kayit.satilanKg += ev.hedefKg;
        ses.para();
      } else {
        ses.uyari();
      }
      kaydet();
      haritayaDon();
    }
  });
  elTakipHarita.addEventListener("click", haritayaDon);

  if (elKurallar) {
    let kurallarAcici = null;
    const kurallarAc = (btn) => {
      kurallarAcici = btn || null;
      elKurallar.hidden = false;
      if (elKurallarBaslik) elKurallarBaslik.focus({ preventScroll: true });
    };
    const kurallarKapat = () => {
      elKurallar.hidden = true;
      if (kurallarAcici) kurallarAcici.focus({ preventScroll: true });
    };
    sahne.querySelectorAll("[data-kurallar-ac]").forEach((btn) => {
      btn.addEventListener("click", () => kurallarAc(btn));
    });
    if (elKurallarKapat) elKurallarKapat.addEventListener("click", kurallarKapat);
    elKurallar.addEventListener("click", (ev) => {
      if (ev.target === elKurallar) kurallarKapat();
    });
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !elKurallar.hidden) kurallarKapat();
    });
  }

  elEylemBtn.addEventListener("click", eylemTetikle);
  elHarita.addEventListener("click", haritayaDon);
  elKapat.addEventListener("click", cikis);
  elBasla.addEventListener("click", haritayiAc);
  elSifirla.addEventListener("click", sifirlaVeBasla);
  elTekrar.addEventListener("click", sifirlaVeBasla);
  elSonucKapat.addEventListener("click", () => {
    cikis();
    elAd.focus({ preventScroll: true });
    elAd.select();
  });
  elAd.addEventListener("keydown", (ev) => { if (ev.key === "Enter") haritayiAc(); });
  $("oyunPaylas").addEventListener("click", paylas);
  window.addEventListener("pagehide", () => { if (ekran !== "giris" && ekran !== "sonuc") kaydet(); });
  elSes.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesDugmeGuncelle();
    if (sesAcik) sesHazirla();
  });

  elBasla.disabled = false;
  requestAnimationFrame(dongu);
})();
