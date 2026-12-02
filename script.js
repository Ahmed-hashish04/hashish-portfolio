// script.js
(() => {
  "use strict";
  gsap.registerPlugin(ScrollTrigger);

  /* =====================================================================
       CONFIG — EDIT ME
       Replace url / screenshot for each project. Screenshot can be a path
       (e.g. 'img/clinic.jpg') or a full URL. Leave '' to show the placeholder.
       ===================================================================== */
  const PROJECTS = [
    { id: "clinic", url: "#", screenshot: "" }, // 01 Premium Medical Clinic System
    { id: "cafe", url: "#", screenshot: "" }, // 02 Premium Café Management System
    { id: "accountant", url: "#", screenshot: "" }, // 03 Complete Accountant Website
  ];

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => gsap.utils.random(a, b);
  const pad = (n) => String(n).padStart(2, "0");
  const NS = "http://www.w3.org/2000/svg";
  const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => innerWidth < 820;

  /* ---------- elements ---------- */
  const stage = $("#stage"),
    shakeEl = $("#stageShake"),
    heroName = $("#heroName");
  const gunPos = $("#gunPos"),
    gunRecoil = $("#gunRecoil"),
    gunRig = $("#gunRig");
  const fx = $("#fx"),
    flash = $("#flash"),
    mood = $("#mood"),
    empty = $("#empty");
  const hammer = $("#hammer"),
    trigger = $("#trigger"),
    mf = $("#muzzleFlash");
  const cards = $$(".card");
  const countN = $("#countN"),
    pips = $$(".pips i"),
    hintTxt = $("#hintTxt");
  const HAMMER_O = "190 92",
    TRIG_O = "340 226";
  const THEME = [{ c: "#2BA89B" }, { c: "#B8693A" }, { c: "#C9A24B" }];
  const W = () => stage.clientWidth,
    H = () => stage.clientHeight;

  /* ---------- state ---------- */
  let fired = 0,
    desired = 0,
    busy = false,
    ready = false,
    inStage = true,
    pinST = null;
  const THRESH = [0.14, 0.36, 0.58, 0.8];

  /* =====================================================================
       SOUND (WebAudio, synthesized — no assets)
       ===================================================================== */
  const sound = (() => {
    let ctx,
      master,
      noise,
      on = false;
    const init = () => {
      if (ctx) return;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
      const len = ctx.sampleRate;
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    };
    const N = (dur, type, f0, f1, g, q = 1) => {
      if (!on) return;
      const t = ctx.currentTime;
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.Q.value = q;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const v = ctx.createGain();
      v.gain.setValueAtTime(g, t);
      v.gain.exponentialRampToValueAtTime(0.001, t + dur);
      s.connect(f);
      f.connect(v);
      v.connect(master);
      s.start(t);
      s.stop(t + dur + 0.05);
    };
    const T = (type, f0, f1, dur, g) => {
      if (!on) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const v = ctx.createGain();
      v.gain.setValueAtTime(g, t);
      v.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(v);
      v.connect(master);
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    return {
      toggle() {
        init();
        on = !on;
        if (ctx.state === "suspended") ctx.resume();
        return on;
      },
      click() {
        N(0.04, "bandpass", 3200, 1800, 0.6, 4);
        T("square", 900, 300, 0.03, 0.1);
      },
      shot() {
        N(0.55, "lowpass", 7000, 180, 1.2);
        T("sine", 140, 38, 0.5, 0.9);
      },
      dry() {
        N(0.03, "bandpass", 2200, 1500, 0.35, 5);
        T("triangle", 500, 200, 0.04, 0.1);
      },
      shell() {
        [0, 90, 160].forEach((d, k) =>
          setTimeout(
            () => T("triangle", 4200 - k * 500, 3700 - k * 500, 0.12, 0.06),
            d
          )
        );
      },
      ricochet() {
        T("sine", 2600, 700, 0.5, 0.07);
      },
    };
  })();

  /* =====================================================================
       DOM SETUP
       ===================================================================== */
  // split hero name into chars
  $$(".hero-name .line").forEach((l) => {
    const t = l.textContent;
    l.textContent = "";
    [...t].forEach((ch) => {
      const s = document.createElement("span");
      s.className = "char";
      s.textContent = ch;
      l.appendChild(s);
    });
  });

  // clinic mini-calendar
  (() => {
    const cal = $("[data-cal]");
    if (!cal) return;
    "MTWTFSS".split("").forEach((d) => {
      const s = document.createElement("span");
      s.className = "dow";
      s.textContent = d;
      cal.appendChild(s);
    });
    const booked = [2, 5, 8, 12, 15, 17],
      slot = 10;
    for (let i = 0; i < 21; i++) {
      const s = document.createElement("span");
      s.textContent = 8 + i;
      if (booked.includes(i)) s.className = "booked";
      if (i === slot) s.className = "slot";
      cal.appendChild(s);
    }
  })();

  // café ticket torn edge
  (() => {
    const t = $("#ticket"),
      n = 10;
    let pts = "0 0,100% 0,100% 100%";
    for (let k = n - 1; k >= 0; k--)
      pts += `,${(((k + 0.5) / n) * 100).toFixed(2)}% calc(100% - 7px),${(
        (k / n) *
        100
      ).toFixed(2)}% 100%`;
    t.style.clipPath = `polygon(${pts})`;
  })();

  // project config -> cards
  cards.forEach((card, i) => {
    const cfg = PROJECTS[i];
    if (!cfg) return;
    const a = $(".card__cta", card);
    a.href = cfg.url || "#";
    if (cfg.url && cfg.url !== "#") {
      try {
        $(".url", card).textContent = new URL(cfg.url).host;
      } catch (e) {}
    }
    if (cfg.screenshot) {
      const img = $(".shot img", card);
      img.src = cfg.screenshot;
      $(".shot", card).classList.add("has-img");
    }
  });

  // UI / SHOT toggles
  $$(".toggle button").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = b.closest(".card"),
        shot = b.dataset.view === "shot";
      card.classList.toggle("show-shot", shot);
      $$(".toggle button", card).forEach((x) =>
        x.classList.toggle("on", x === b)
      );
    })
  );

  // dust motes
  (() => {
    const dust = $("#dust");
    if (rm) return;
    for (let i = 0; i < 22; i++) {
      const m = document.createElement("i");
      m.className = "mote";
      dust.appendChild(m);
      gsap.set(m, {
        left: rand(0, 100) + "%",
        top: rand(0, 100) + "%",
        scale: rand(0.5, 1.8),
        opacity: rand(0.08, 0.35),
      });
      gsap.to(m, {
        x: rand(-60, 60),
        y: rand(-80, 40),
        duration: rand(6, 12),
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
    }
  })();

  /* ---------- cylinder flutes (side view, rotates in JS) ---------- */
  const cyl = { a: 0 },
    idle = { o: 0 };
  const flutes = [...Array(6)].map(() => {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", 264);
    r.setAttribute("width", 108);
    r.setAttribute("fill", "url(#g-flute)");
    r.setAttribute("stroke", "#EDE8DD");
    r.setAttribute("stroke-opacity", ".14");
    r.setAttribute("stroke-width", "1");
    $("#flutes").appendChild(r);
    return r;
  });
  function drawCyl() {
    flutes.forEach((r, k) => {
      const a = ((cyl.a + idle.o + k * 60) * Math.PI) / 180,
        s = Math.sin(a),
        c = Math.cos(a);
      const h = Math.max(0, c) * 28;
      r.setAttribute("y", (135 + 48 * s - h / 2).toFixed(2));
      r.setAttribute("height", h.toFixed(2));
      r.setAttribute("rx", Math.min(7, h / 2).toFixed(2));
      r.setAttribute("opacity", Math.max(0, c).toFixed(2));
    });
  }

  /* =====================================================================
       GEOMETRY: slots + poses
       ===================================================================== */
  function slots() {
    const w = W(),
      h = H();
    if (!isMobile()) {
      const land = [
        { x: -w * 0.285, y: -h * 0.09, r: 0, s: 1 },
        { x: w * 0.29, y: -h * 0.06, r: 4, s: 1 },
        { x: 0, y: -h * 0.14, r: -1.5, s: 1 },
      ];
      const end = [
        { x: -w * 0.28, y: -h * 0.27, r: -3, s: 0.5 },
        { x: w * 0.28, y: -h * 0.27, r: 3, s: 0.5 },
        { x: 0, y: -h * 0.3, r: 0, s: 0.5 },
      ];
      return { land, rest: land, end };
    }
    const land = [
      { x: 0, y: -h * 0.1, r: -2, s: 0.95 },
      { x: 0, y: -h * 0.1, r: 2, s: 0.95 },
      { x: 0, y: -h * 0.1, r: 0, s: 0.95 },
    ];
    const rest = [
      { x: -w * 0.31, y: -h * 0.3, r: -3, s: 0.36 },
      { x: 0, y: -h * 0.31, r: 2, s: 0.36 },
      { x: w * 0.31, y: -h * 0.3, r: 0, s: 0.36 },
    ];
    return { land, rest, end: rest };
  }
  const gunPose = {
    hero: () => ({ x: 0, y: H() * 0.05, scale: 1, rotation: 0 }),
    aim: () =>
      isMobile()
        ? { x: 0, y: H() * 0.31, scale: 0.8, rotation: -8 }
        : { x: 0, y: H() * 0.29, scale: 0.58, rotation: -8 },
    end: () =>
      isMobile()
        ? { x: W() * 0.1, y: H() * 0.38, scale: 0.75, rotation: 14 }
        : { x: W() * 0.24, y: H() * 0.3, scale: 0.52, rotation: 16 },
  };
  const slotProps = (s) => ({ x: s.x, y: s.y, rotation: s.r, scale: s.s });

  function pointOf(sel) {
    const r = $(sel).getBoundingClientRect(),
      s = stage.getBoundingClientRect();
    return {
      x: r.left + r.width / 2 - s.left,
      y: r.top + r.height / 2 - s.top,
    };
  }

  /* =====================================================================
       HUD
       ===================================================================== */
  function setCount(n, instant) {
    pips.forEach((p, i) => p.classList.toggle("spent", i >= n));
    if (instant || rm) {
      countN.textContent = pad(n);
      return;
    }
    gsap
      .timeline()
      .to(countN, {
        yPercent: -100,
        opacity: 0,
        duration: 0.18,
        ease: "power2.in",
      })
      .call(() => {
        countN.textContent = pad(n);
      })
      .fromTo(
        countN,
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.3, ease: "power3.out" }
      );
  }
  function setHint(n) {
    const t = [
      "Pull to fire — click or scroll",
      "Round 01 / 03 — fire again",
      "Round 02 / 03 — fire again",
      "Round 03 / 03 — last shot",
      "Chamber empty — scroll to reload",
    ];
    hintTxt.textContent = t[n];
  }

  /* =====================================================================
       FX: shake, smoke, shell, ripple, muzzle flash
       ===================================================================== */
  function shake(amp) {
    if (rm) return;
    const kf = [];
    for (let k = 0; k < 8; k++) {
      const d = 1 - k / 8;
      kf.push({
        x: rand(-amp, amp) * d,
        y: rand(-amp, amp) * d,
        rotation: rand(-0.5, 0.5) * d * (amp / 18),
        duration: 0.04,
      });
    }
    kf.push({ x: 0, y: 0, rotation: 0, duration: 0.1, ease: "power2.out" });
    gsap.to(shakeEl, { keyframes: kf, overwrite: "auto" });
  }
  function puff(x, y, o = {}) {
    const p = document.createElement("div");
    p.className = "puff";
    fx.appendChild(p);
    gsap.set(p, {
      x,
      y,
      xPercent: -50,
      yPercent: -50,
      scale: rand(0.2, 0.45),
      opacity: 0,
      rotation: rand(0, 360),
    });
    gsap
      .timeline({ onComplete: () => p.remove() })
      .to(p, { opacity: o.o ?? 0.9, duration: 0.15 })
      .to(
        p,
        {
          x: x + (o.dx ?? rand(40, 160)),
          y: y - rand(o.up ?? 80, (o.up ?? 80) + 120),
          scale: rand(1.5, 3),
          opacity: 0,
          duration: rand(1.7, 2.8),
          ease: "power1.out",
        },
        0.05
      );
  }
  function smokeBurst(pt, n = 9) {
    if (rm) return;
    for (let k = 0; k < n; k++)
      gsap.delayedCall(k * 0.06, () =>
        puff(pt.x + rand(-6, 10), pt.y + rand(-8, 8), {
          dx: rand(20, 190),
          up: 60,
        })
      );
  }
  function ejectShell() {
    if (rm) return;
    const pt = pointOf("#ejectPt"),
      s = document.createElement("div");
    s.className = "shell";
    fx.appendChild(s);
    const floorY = H() * 0.9 + rand(-14, 14),
      vx = rand(90, 190),
      peak = rand(110, 190);
    gsap.set(s, {
      x: pt.x,
      y: pt.y,
      xPercent: -50,
      yPercent: -50,
      rotation: rand(0, 90),
    });
    gsap
      .timeline({
        onComplete: () =>
          gsap.to(s, {
            opacity: 0,
            delay: 3,
            duration: 1,
            onComplete: () => s.remove(),
          }),
      })
      .to(s, { x: pt.x + vx, duration: 1.15, ease: "power1.out" }, 0)
      .to(
        s,
        { rotation: "+=" + rand(500, 900), duration: 1.15, ease: "none" },
        0
      )
      .to(s, { y: pt.y - peak, duration: 0.36, ease: "power2.out" }, 0)
      .to(s, { y: floorY, duration: 0.56, ease: "power2.in" }, 0.36)
      .call(() => sound.shell(), null, 0.92)
      .to(s, { y: floorY - 22, duration: 0.1, ease: "power2.out" }, 0.92)
      .to(s, { y: floorY, duration: 0.1, ease: "power2.in" }, 1.02);
  }
  function ripple(i, pt) {
    const make = (delay, sc, dur) => {
      const r = document.createElement("div");
      r.className = "ripple";
      r.style.setProperty("--c", THEME[i].c);
      fx.appendChild(r);
      gsap.set(r, {
        x: pt.x,
        y: pt.y,
        xPercent: -50,
        yPercent: -50,
        scale: 0.1,
        opacity: 0.9,
      });
      gsap.to(r, {
        scale: sc,
        opacity: 0,
        duration: dur,
        delay,
        ease: "power3.out",
        onComplete: () => r.remove(),
      });
    };
    make(0, i === 2 ? 10 : 6.5, i === 2 ? 1.6 : 1.15);
    if (i === 2) make(0.12, 6, 1.4);
  }
  function spikes(R, r, n) {
    let p = "";
    for (let k = 0; k < n * 2; k++) {
      const a = (k / (n * 2)) * Math.PI * 2,
        rr = (k % 2 ? r : R) * rand(0.75, 1.1);
      p +=
        (Math.cos(a) * rr).toFixed(1) +
        "," +
        (Math.sin(a) * rr).toFixed(1) +
        " ";
    }
    return p;
  }
  function muzzleFX() {
    if (rm) return;
    $("#flashStar").setAttribute("points", spikes(98, 26, 11));
    $("#flashCore").setAttribute("points", spikes(46, 14, 8));
    gsap.fromTo(
      mf,
      { opacity: 1, scale: 0.4, rotation: rand(-30, 30) },
      { opacity: 0, scale: 1.5, duration: 0.24, ease: "power3.out" }
    );
  }
  function setMood(i) {
    mood.style.setProperty("--mc", THEME[i].c);
    gsap.fromTo(
      mood,
      { opacity: 0 },
      { opacity: 0.22, duration: 0.6, ease: "power2.out" }
    );
  }

  /* =====================================================================
       PER-CARD LAND / RESET ANIMATIONS
       ===================================================================== */
  const balanceEl = $("#balance"),
    bal = { v: 0 };
  const fmt = (v) =>
    v.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const RESET = [
    () => {},
    () =>
      gsap.set($$(".tk-head,.tk-line,.tk-total,.tk-bar", cards[1]), {
        opacity: 0,
      }),
    () => {
      gsap.set($$(".chart i", cards[2]), { scaleY: 0 });
      gsap.set($$(".clients li", cards[2]), { opacity: 0, x: 14 });
      bal.v = 0;
      balanceEl.textContent = "0.00";
    },
  ];
  const LAND = [
    () => {},
    (instant) => {
      const lines = $$(".tk-head,.tk-line,.tk-total,.tk-bar", cards[1]);
      if (instant || rm)
        return gsap.set(lines, { opacity: 1, clipPath: "inset(0 0% 0 0)" });
      gsap.fromTo(
        lines,
        { opacity: 0, clipPath: "inset(0 100% 0 0)" },
        {
          opacity: 1,
          clipPath: "inset(0 0% 0 0)",
          duration: 0.4,
          stagger: 0.2,
          ease: "steps(8)",
          delay: 0.15,
        }
      );
    },
    (instant) => {
      const bars = $$(".chart i", cards[2]),
        rows = $$(".clients li", cards[2]);
      if (instant || rm) {
        gsap.set(bars, { scaleY: 1 });
        gsap.set(rows, { opacity: 1, x: 0 });
        bal.v = 128450;
        balanceEl.textContent = fmt(bal.v);
        return;
      }
      gsap.to(bars, {
        scaleY: 1,
        duration: 0.9,
        stagger: 0.08,
        ease: "power3.out",
        delay: 0.1,
      });
      gsap.to(rows, {
        opacity: 1,
        x: 0,
        duration: 0.5,
        stagger: 0.1,
        delay: 0.3,
      });
      gsap.to(bal, {
        v: 128450,
        duration: 1.6,
        ease: "power2.out",
        delay: 0.2,
        onUpdate: () => {
          balanceEl.textContent = fmt(bal.v);
        },
      });
    },
  ];

  /* =====================================================================
       THE SHOTS
       ===================================================================== */
  function impact(i, L) {
    const pt = { x: W() / 2 + L.x, y: H() / 2 + L.y };
    ripple(i, pt);
    shake(i === 2 ? 38 : i === 1 ? 24 : 18);
    sound.ricochet();
    setCount(2 - i);
    setMood(i);
    LAND[i](false);
    if (!rm)
      for (let k = 0; k < (i === 2 ? 7 : 4); k++)
        puff(pt.x + rand(-120, 120), pt.y + rand(60, 140), {
          o: 0.5,
          dx: rand(-80, 80),
          up: 30,
        });
  }

  function entrance(i, L) {
    const card = cards[i],
      e = gsap.timeline();
    if (i === 0) {
      e.to(card, { x: L.x, y: L.y, duration: 0.7, ease: "power2.in" }, 0)
        .to(
          card,
          { scale: 1.2, rotationX: -16, duration: 0.7, ease: "power2.in" },
          0
        )
        .call(() => impact(i, L), null, 0.7)
        .to(
          card,
          { scale: 1, rotationX: 0, duration: 0.6, ease: "power4.out" },
          0.7
        );
    } else if (i === 1) {
      e.set(card, { rotation: L.r - 540 }, 0)
        .to(card, { x: L.x, y: L.y, duration: 0.8, ease: "power3.out" }, 0)
        .to(card, { rotation: L.r, duration: 0.85, ease: "power3.out" }, 0)
        .to(card, { scale: 1.14, duration: 0.8, ease: "power2.in" }, 0)
        .call(() => impact(i, L), null, 0.8)
        .to(card, { scale: 1, duration: 0.55, ease: "back.out(4)" }, 0.8);
    } else {
      e.to(
        card,
        {
          x: L.x * 0.4,
          y: L.y - H() * 0.18,
          scale: 2.4,
          rotationX: -10,
          duration: 0.6,
          ease: "power2.out",
        },
        0
      )
        .to(
          card,
          {
            x: L.x,
            y: L.y,
            scale: 1,
            rotationX: 0,
            duration: 0.24,
            ease: "power4.in",
          },
          0.65
        )
        .call(() => impact(i, L), null, 0.89)
        .to(
          card,
          {
            y: L.y + 12,
            duration: 0.07,
            yoyo: true,
            repeat: 1,
            ease: "power2.out",
          },
          0.89
        );
    }
    e.call(() => card.classList.add("is-live"), null, ">");
    return e;
  }

  function fireShot(i) {
    busy = true;
    const S = slots(),
      L = S.land[i],
      card = cards[i],
      aim = gunPose.aim();
    const tl = gsap.timeline({
      onComplete: () => {
        fired = i + 1;
        busy = false;
        pump();
      },
    });
    if (rm) tl.timeScale(3);

    tl.addLabel("move");
    tl.to(
      gunPos,
      { ...aim, duration: i ? 0.6 : 1.1, ease: "power3.inOut" },
      "move"
    );
    if (i === 0)
      tl.to(
        heroName,
        { opacity: 0.09, scale: 1.06, duration: 1.1, ease: "power2.inOut" },
        "move"
      );
    if (isMobile())
      for (let j = 0; j < i; j++)
        tl.to(
          cards[j],
          { ...slotProps(S.rest[j]), duration: 0.7, ease: "power3.inOut" },
          "move"
        );
    tl.call(() => setHint(i + 1), null, "move");

    // COCK
    tl.addLabel("cock", "+=0.1")
      .call(() => sound.click(), null, "cock")
      .to(
        hammer,
        {
          rotation: -34,
          svgOrigin: HAMMER_O,
          duration: 0.38,
          ease: "power3.out",
        },
        "cock"
      )
      .to(
        cyl,
        { a: "+=60", duration: 0.4, ease: "back.out(2.2)", onUpdate: drawCyl },
        "cock+=.05"
      );

    // BEAT — camera pushes in
    tl.addLabel("beat", "+=0.05").to(
      shakeEl,
      { scale: 1.05, duration: 0.75, ease: "power2.inOut" },
      "beat"
    );

    // FIRE
    tl.addLabel("fire", "+=0.12")
      .to(
        trigger,
        { rotation: 14, svgOrigin: TRIG_O, duration: 0.12, ease: "power2.out" },
        "fire-=.12"
      )
      .to(
        hammer,
        { rotation: 0, svgOrigin: HAMMER_O, duration: 0.05, ease: "none" },
        "fire-=.03"
      )
      .call(
        () => {
          const pt = pointOf("#muzzlePt");
          flash.style.setProperty("--fx", pt.x + "px");
          flash.style.setProperty("--fy", pt.y + "px");
          sound.shot();
          muzzleFX();
          ejectShell();
          smokeBurst(pt);
          prepCard(i, pt);
        },
        null,
        "fire"
      );
    if (!rm)
      tl.fromTo(
        flash,
        { opacity: 1 },
        {
          opacity: 0,
          duration: 0.16,
          ease: "steps(3)",
          immediateRender: false,
        },
        "fire"
      );
    tl.call(() => shake(16), null, "fire")
      .to(
        gunRecoil,
        { x: -46, rotation: -5, duration: 0.07, ease: "power4.out" },
        "fire"
      )
      .to(
        gunRecoil,
        { x: 0, rotation: 0, duration: 0.9, ease: "elastic.out(1,.45)" },
        "fire+=.07"
      )
      .to(
        trigger,
        { rotation: 0, svgOrigin: TRIG_O, duration: 0.3, ease: "power2.out" },
        "fire+=.15"
      )
      .to(shakeEl, { scale: 1, duration: 0.5, ease: "power3.out" }, "fire");

    // LAUNCH + SETTLE + IMPACT
    tl.add(entrance(i, L), "fire+=.05");
    tl.to({}, { duration: 0.35 });
  }

  function prepCard(i, pt) {
    const card = cards[i];
    RESET[i]();
    card.classList.remove("is-live", "show-shot");
    $$(".toggle button", card).forEach((b) =>
      b.classList.toggle("on", b.dataset.view === "mock")
    );
    gsap.set(card, {
      autoAlpha: 1,
      x: pt.x - W() / 2,
      y: pt.y - H() / 2,
      scale: 0.04,
      rotation: 0,
      rotationX: 0,
      rotationY: 0,
    });
  }

  function fireEmpty() {
    busy = true;
    const S = slots(),
      end = gunPose.end();
    const tl = gsap.timeline({
      onComplete: () => {
        fired = 4;
        busy = false;
        pump();
      },
    });
    if (rm) tl.timeScale(3);
    tl.call(() => setHint(4), null, 0);
    tl.addLabel("cock")
      .call(() => sound.click(), null, "cock")
      .to(
        hammer,
        {
          rotation: -34,
          svgOrigin: HAMMER_O,
          duration: 0.4,
          ease: "power3.out",
        },
        "cock"
      )
      .to(
        cyl,
        { a: "+=60", duration: 0.4, ease: "back.out(2.2)", onUpdate: drawCyl },
        "cock+=.05"
      )
      .to(shakeEl, { scale: 1.03, duration: 0.8, ease: "power2.inOut" }, "cock")
      .addLabel("dry", "+=0.45")
      .to(
        trigger,
        { rotation: 14, svgOrigin: TRIG_O, duration: 0.1 },
        "dry-=.1"
      )
      .to(
        hammer,
        { rotation: 0, svgOrigin: HAMMER_O, duration: 0.05, ease: "none" },
        "dry-=.03"
      )
      .call(() => sound.dry(), null, "dry")
      .to(gunRecoil, { x: -8, duration: 0.05, yoyo: true, repeat: 1 }, "dry")
      .to(
        trigger,
        { rotation: 0, svgOrigin: TRIG_O, duration: 0.25 },
        "dry+=.1"
      )
      .to(shakeEl, { scale: 1, duration: 0.6, ease: "power3.out" }, "dry+=.1");

    tl.addLabel("lower", "+=0.35").to(
      gunPos,
      { ...end, duration: 1.3, ease: "power3.inOut" },
      "lower"
    );
    cards.forEach((c, i) =>
      tl.to(
        c,
        { ...slotProps(S.end[i]), duration: 1.1, ease: "power3.inOut" },
        "lower+=" + i * 0.06
      )
    );
    tl.to(heroName, { opacity: 0, duration: 0.6 }, "lower")
      .call(
        () => {
          const pt = pointOf("#muzzlePt");
          for (let k = 0; k < 6; k++)
            gsap.delayedCall(
              k * 0.35,
              () =>
                !rm && puff(pt.x, pt.y, { o: 0.5, dx: rand(60, 220), up: 40 })
            );
        },
        null,
        "lower+=.3"
      )
      .set(empty, { autoAlpha: 1 }, "lower+=.5")
      .fromTo(
        ".empty__label",
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.6 },
        "lower+=.5"
      )
      .fromTo(
        ".empty .ln>span",
        { yPercent: 115 },
        { yPercent: 0, duration: 1, stagger: 0.14, ease: "power4.out" },
        "lower+=.6"
      )
      .fromTo(
        ".empty__cta",
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.1 },
        "lower+=1.15"
      );
  }

  /* =====================================================================
       STATE MACHINE: scroll + click -> pump
       ===================================================================== */
  function pump() {
    if (busy || !ready) return;
    if (desired === fired) return;
    if (!inStage) {
      layout(desired);
      fired = desired;
      return;
    }
    if (desired > fired) {
      fired < 3 ? fireShot(fired) : fireEmpty();
    } else {
      layout(desired);
      fired = desired;
    }
  }

  // instant layout for any step (reverse-scroll, resize, jumps)
  function layout(n) {
    gsap.killTweensOf([
      gunPos,
      gunRecoil,
      heroName,
      shakeEl,
      ...cards,
      hammer,
      trigger,
      cyl,
      ...$$(".empty .ln>span"),
      ".empty__label",
      ".empty__cta",
    ]);
    const S = slots();
    gsap.set(
      gunPos,
      n === 0 ? gunPose.hero() : n < 4 ? gunPose.aim() : gunPose.end()
    );
    gsap.set(gunRecoil, { x: 0, y: 0, rotation: 0 });
    gsap.set(shakeEl, { x: 0, y: 0, scale: 1, rotation: 0 });
    gsap.set(heroName, {
      opacity: n === 0 ? 1 : n === 4 ? 0 : 0.09,
      scale: n === 0 ? 1 : 1.06,
    });
    gsap.set(hammer, { rotation: 0, svgOrigin: HAMMER_O });
    gsap.set(trigger, { rotation: 0, svgOrigin: TRIG_O });
    cyl.a = n * 60;
    drawCyl();
    cards.forEach((c, i) => {
      c.classList.remove("is-live", "show-shot");
      $$(".toggle button", c).forEach((b) =>
        b.classList.toggle("on", b.dataset.view === "mock")
      );
      RESET[i]();
      if (i < n || n === 4) {
        const slot =
          n === 4 ? S.end[i] : isMobile() && i < n - 1 ? S.rest[i] : S.land[i];
        gsap.set(c, {
          autoAlpha: 1,
          ...slotProps(slot),
          rotationX: 0,
          rotationY: 0,
        });
        c.classList.add("is-live");
        LAND[i](true);
      } else gsap.set(c, { autoAlpha: 0 });
    });
    setCount(3 - Math.min(n, 3), true);
    setHint(n);
    gsap.set(empty, { autoAlpha: n === 4 ? 1 : 0 });
    gsap.set(".empty .ln>span", { yPercent: n === 4 ? 0 : 115 });
    gsap.set([".empty__label", ".empty__cta"], {
      autoAlpha: n === 4 ? 1 : 0,
      y: 0,
    });
    mood.style.setProperty(
      "--mc",
      n ? THEME[Math.min(n, 3) - 1].c : "transparent"
    );
    gsap.set(mood, { opacity: n ? 0.22 : 0 });
  }

  function stepTo(target) {
    desired = Math.max(0, Math.min(4, target));
    if (pinST && desired > 0) {
      const y =
        pinST.start + (THRESH[desired - 1] + 0.03) * (pinST.end - pinST.start);
      window.scrollTo(0, y);
    }
    pump();
  }

  /* =====================================================================
       INTRO / LOADER
       ===================================================================== */
  function buildLoader() {
    const ch = $("#loaderChambers"),
      bl = $("#loaderBullets");
    const pos = [...Array(6)].map((_, k) => {
      const a = ((k * 60 - 90) * Math.PI) / 180;
      return { x: Math.cos(a) * 88, y: Math.sin(a) * 88 };
    });
    pos.forEach((p) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", p.x.toFixed(1));
      c.setAttribute("cy", p.y.toFixed(1));
      c.setAttribute("r", 31);
      c.setAttribute("fill", "#040405");
      c.setAttribute("stroke", "#EDE8DD");
      c.setAttribute("stroke-opacity", ".18");
      c.setAttribute("stroke-width", "1.5");
      ch.appendChild(c);
    });
    return [0, 2, 4].map((k) => {
      const p = pos[k],
        g = document.createElementNS(NS, "g"),
        inner = document.createElementNS(NS, "g");
      g.setAttribute(
        "transform",
        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`
      );
      inner.innerHTML =
        '<circle r="26" fill="url(#g-brass)" stroke="#000" stroke-width="2"/><circle r="17" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="2"/><circle r="8" fill="#e9e2c8" stroke="#000" stroke-opacity=".5"/><circle r="2.5" fill="#6e531b"/>';
      g.appendChild(inner);
      bl.appendChild(g);
      const len = Math.hypot(p.x, p.y) || 1;
      gsap.set(inner, {
        x: (p.x / len) * 700,
        y: (p.y / len) * 700,
        scale: 1.8,
        opacity: 0,
        svgOrigin: "0 0",
      });
      return { inner };
    });
  }

  function runLoader() {
    const bullets = buildLoader(),
      loadN = $("#loadN");
    const intro = () => {
      document.body.classList.remove("is-loading");
      $("#loader").style.display = "none";
      ready = true;
      initScroll();
      startIdle();
      ScrollTrigger.refresh();
    };
    const revealHero = () => {
      gsap.fromTo(
        ".char",
        { yPercent: 118, rotation: 4 },
        {
          yPercent: 0,
          rotation: 0,
          duration: rm ? 0.01 : 1.2,
          ease: "power4.out",
          stagger: rm ? 0 : 0.05,
        }
      );
      gsap.fromTo(
        ".hero-tag",
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.9, delay: rm ? 0 : 0.5 }
      );
      gsap.fromTo(
        gunRecoil,
        { opacity: 0, y: 60 },
        {
          opacity: 1,
          y: 0,
          duration: rm ? 0.01 : 1.3,
          ease: "power3.out",
          delay: rm ? 0 : 0.35,
        }
      );
      gsap.fromTo(
        [".top", ".hud"],
        { opacity: 0 },
        { opacity: 1, duration: 1, delay: rm ? 0 : 0.8, clearProps: "opacity" }
      );
    };
    gsap.set(".char", { yPercent: 118 });
    gsap.set(".hero-tag", { opacity: 0 });
    gsap.set(gunRecoil, { opacity: 0 });
    if (rm) {
      $("#loader").style.display = "none";
      intro();
      revealHero();
      return;
    }

    const tl = gsap.timeline({ onComplete: intro });
    bullets.forEach((b, k) => {
      const t = 0.4 + k * 0.8;
      tl.to(
        b.inner,
        {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.55,
          ease: "power3.out",
        },
        t
      )
        .call(
          () => {
            sound.click();
            loadN.textContent = pad(k + 1);
          },
          null,
          t + 0.5
        )
        .fromTo(
          "#loaderCyl",
          { scale: 1 },
          {
            scale: 0.965,
            duration: 0.06,
            yoyo: true,
            repeat: 1,
            ease: "power1.inOut",
          },
          t + 0.5
        );
    });
    tl.to(
      "#lc",
      { rotation: 360, duration: 1.1, ease: "power3.inOut", svgOrigin: "0 0" },
      "+=0.25"
    )
      .to(
        "#loaderCyl",
        { scale: 2.4, opacity: 0, duration: 0.8, ease: "power3.in" },
        "-=.35"
      )
      .call(revealHero, null, "-=.3")
      .to(
        "#loader",
        { yPercent: -100, duration: 0.9, ease: "power4.inOut" },
        "-=.4"
      );
  }

  /* =====================================================================
       IDLE + INPUTS
       ===================================================================== */
  function startIdle() {
    if (rm) return;
    gsap.to(gunRig, {
      y: -9,
      duration: 3.2,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
    });
    gsap.to(idle, {
      o: 7,
      duration: 2.6,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
      onUpdate: drawCyl,
    });
  }

  const tiltX = gsap.quickTo(gunRig, "rotationX", {
    duration: 0.8,
    ease: "power3",
  });
  const tiltY = gsap.quickTo(gunRig, "rotationY", {
    duration: 0.8,
    ease: "power3",
  });
  const nameX = gsap.quickTo(heroName, "x", { duration: 1, ease: "power3" });
  const nameY = gsap.quickTo(heroName, "y", { duration: 1, ease: "power3" });

  function initInputs() {
    // pointer parallax
    addEventListener("pointermove", (e) => {
      if (rm) return;
      const nx = e.clientX / innerWidth - 0.5,
        ny = e.clientY / innerHeight - 0.5;
      tiltY(nx * 16);
      tiltX(-ny * 9);
      nameX(-nx * 36);
      nameY(-ny * 20);
    });

    // crosshair cursor
    if (matchMedia("(pointer:fine)").matches) {
      document.documentElement.classList.add("has-cursor");
      const cur = $("#cursor"),
        cx = gsap.quickTo(cur, "x", { duration: 0.12, ease: "power3" }),
        cy = gsap.quickTo(cur, "y", { duration: 0.12, ease: "power3" });
      addEventListener("pointermove", (e) => {
        cx(e.clientX);
        cy(e.clientY);
      });
      addEventListener("pointerdown", () => cur.classList.add("is-aim"));
      addEventListener("pointerup", () => cur.classList.remove("is-aim"));
      document.addEventListener("pointerover", (e) =>
        cur.classList.toggle(
          "is-hot",
          !!e.target.closest("a,button,.card.is-live")
        )
      );
    }

    // gyroscope tilt on mobile
    if ("ontouchstart" in window) {
      addEventListener(
        "pointerdown",
        async () => {
          try {
            if (
              typeof DeviceOrientationEvent !== "undefined" &&
              DeviceOrientationEvent.requestPermission
            ) {
              if (
                (await DeviceOrientationEvent.requestPermission()) !== "granted"
              )
                return;
            }
            addEventListener("deviceorientation", (e) => {
              if (e.gamma == null || rm) return;
              tiltY(gsap.utils.clamp(-14, 14, e.gamma * 0.4));
              tiltX(gsap.utils.clamp(-8, 8, ((e.beta || 0) - 45) * -0.2));
            });
          } catch (_) {}
        },
        { once: true }
      );
    }

    // card 3D tilt + glare
    cards.forEach((card) => {
      const rx = gsap.quickTo(card, "rotationX", {
          duration: 0.5,
          ease: "power3",
        }),
        ry = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3" });
      card.addEventListener("pointermove", (e) => {
        if (!card.classList.contains("is-live") || busy) return;
        const b = card.getBoundingClientRect(),
          px = (e.clientX - b.left) / b.width,
          py = (e.clientY - b.top) / b.height;
        ry((px - 0.5) * 18);
        rx(-(py - 0.5) * 18);
        card.style.setProperty("--gx", px * 100 + "%");
        card.style.setProperty("--gy", py * 100 + "%");
      });
      card.addEventListener("pointerleave", () => {
        rx(0);
        ry(0);
      });
    });

    // fire: click / Enter / F
    stage.addEventListener("click", (e) => {
      if (!ready || e.target.closest("a,button,.card")) return;
      if (desired >= 4) {
        go("about");
        return;
      }
      stepTo(desired + 1);
    });
    addEventListener("keydown", (e) => {
      if (!ready || !inStage) return;
      if (
        (e.key === "Enter" || e.key.toLowerCase() === "f") &&
        !e.target.closest("a,button")
      ) {
        e.preventDefault();
        stepTo(Math.min(4, desired + 1));
      }
    });

    // nav + reload
    $$("[data-go]").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        go(a.dataset.go);
      })
    );
    $("#reloadBtn").addEventListener("click", () => go("top"));

    // sound toggle
    $("#soundBtn").addEventListener("click", (e) => {
      const on = sound.toggle();
      e.currentTarget.setAttribute("aria-pressed", on);
      $("#soundTxt").textContent = on ? "Sound on" : "Sound off";
      if (on) sound.click();
    });

    // resize
    let rt;
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        ScrollTrigger.refresh();
        if (!busy && ready) layout(fired);
      }, 220);
    });
  }

  function go(t) {
    if (!ready) return;
    const y =
      t === "top" ? 0 : $("#" + t).getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: y, behavior: "auto" });
  }

  /* =====================================================================
       SCROLL: pin the stage, map progress -> shots
       ===================================================================== */
  function initScroll() {
    pinST = ScrollTrigger.create({
      trigger: stage,
      start: "top top",
      end: () => "+=" + innerHeight * 5,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        let s = 0;
        THRESH.forEach((t, k) => {
          if (self.progress >= t) s = k + 1;
        });
        desired = s;
        pump();
      },
      onToggle: (self) => {
        inStage = self.isActive;
        document.body.classList.toggle("in-stage", self.isActive);
      },
      onLeave: () => {
        desired = 4;
        pump();
      },
      onLeaveBack: () => {
        desired = 0;
        pump();
      },
    });

    // reveal sections
    gsap.from(".about h2, .about__lead, .about__r p, .caps li, .stats > div", {
      y: 50,
      opacity: 0,
      duration: 1,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: ".about", start: "top 70%" },
    });
    $$(".stats b[data-count]").forEach((el) => {
      const end = +el.dataset.count,
        o = { v: 0 };
      ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () =>
          gsap.to(o, {
            v: end,
            duration: 1.4,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = Math.round(o.v);
            },
          }),
      });
    });
    gsap.from(".contact__title, .contact__list li", {
      y: 60,
      opacity: 0,
      duration: 1.1,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: { trigger: ".contact", start: "top 70%" },
    });
  }

  /* =====================================================================
       INIT
       ===================================================================== */
  history.scrollRestoration = "manual";
  scrollTo(0, 0);
  gsap.set(gunPos, { xPercent: -50, yPercent: -50 });
  gsap.set(cards, { xPercent: -50, yPercent: -50 });
  gsap.set(mf, { xPercent: -30, yPercent: -50, z: 90, opacity: 0 });
  layout(0);
  initInputs();
  runLoader();
})();
