// Luiz Gustavo — Portfólio
// Cenas ligadas ao scroll.
// Para ficar fluido:
//  1. as cenas rodam DENTRO do mesmo quadro do Lenis (sem 1 quadro de atraso);
//  2. todas as posições são medidas só no carregamento/redimensionamento —
//     durante o scroll não há nenhuma leitura de layout, só escrita de transform/opacity;
//  3. usa a posição "animada" do Lenis (com casas decimais), não o scrollY
//     arredondado em pixels, então nada anda em degraus de 1px.

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const html = document.documentElement;
  const MOTION = html.classList.contains('motion');

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const absTop = (el) => el.getBoundingClientRect().top + window.scrollY;

  // Escreve no estilo só quando o valor muda
  const put = (el, prop, value) => {
    if (!el) return;
    const cache = el.__s || (el.__s = {});
    if (cache[prop] === value) return;
    cache[prop] = value;
    if (prop.startsWith('--')) el.style.setProperty(prop, value);
    else el.style[prop] = value;
  };

  /* ---------- Scroll suave (Lenis) ---------- */
  let lenis = null;
  if (MOTION && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ autoRaf: true, lerp: 0.085, anchors: true });
  } else if (MOTION) {
    html.style.scrollBehavior = 'smooth';
  }
  const scrollPos = () => (lenis ? lenis.animatedScroll : window.scrollY);

  /* ---------- Reveal simples (uma vez) ---------- */
  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.1 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Separar o texto do "Sobre" em palavras ---------- */
  const splitWords = (root) => {
    const out = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) {
              frag.append(' ');
              return;
            }
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = t;
            frag.append(s);
            out.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === Node.ELEMENT_NODE) {
          walk(n);
        }
      });
    };
    walk(root);
    return out;
  };

  /* =========================================================
     Elementos das cenas
     ========================================================= */
  const S = { vh: window.innerHeight, vw: html.clientWidth };

  // 1. Hero
  const hero = $('[data-scene="hero"]');
  const H = (n) => $(`[data-hero="${n}"]`, hero);
  const heroEls = { w1: H('w1'), w2: H('w2'), portrait: H('portrait'), glow: H('glow'), meta: H('meta'), hint: H('hint') };

  // 2. Sobre
  const about = $('[data-scene="about"]');
  const words = MOTION ? splitWords($('[data-words]', about)) : [];

  // 3. Habilidades
  const skills = $('[data-scene="skills"]');
  const K = (n) => $(`[data-skills="${n}"]`, skills);
  const skillEls = { stage: $('.stage', skills), track: K('track'), bigword: K('bigword'), count: K('count'), bar: K('bar'), total: K('total') };
  const skillCount = skillEls.track.children.length;
  skillEls.total.textContent = String(skillCount).padStart(2, '0');

  // 5. Certificados
  const certList = $('.certs');
  const fanItems = $$('[data-fan]');

  // 6. Contato
  const contactTitle = $('.contact-title');
  const l1 = $('[data-contact="l1"]');
  const l2 = $('[data-contact="l2"]');

  // Progresso + navegação (hotbar)
  const bar = $('[data-progress]');
  const dock = $('[data-dock]');
  const links = $$('a.dock-item[href^="#"]', dock);
  const navTargets = links.map((a) => $(a.getAttribute('href')));

  // Jornada (linha do tempo)
  const jTrack = $('[data-journey]');
  const jFill = $('[data-journey-fill]');
  const jItems = jTrack ? $$('.milestone', jTrack) : [];
  const jYear = $('[data-journey-year]');

  /* =========================================================
     Medição (só no carregamento e ao mudar a largura)
     ========================================================= */
  const measure = () => {
    S.vh = window.innerHeight;
    S.vw = html.clientWidth;

    if (MOTION) {
      // Habilidades: altura = tela + o quanto o trilho excede a largura
      const stageH = skillEls.stage.offsetHeight;
      S.skillDist = Math.max(0, skillEls.track.scrollWidth - skillEls.stage.clientWidth);
      put(skills, 'height', `${stageH + S.skillDist}px`);

      S.heroTop = absTop(hero);
      S.heroDist = hero.offsetHeight - $('.stage', hero).offsetHeight;
      // celular: o hero não fica preso; o efeito acontece enquanto ele sai da tela
      if (S.heroDist < 50) S.heroDist = Math.max(1, hero.offsetHeight * 0.6);
      S.aboutTop = absTop(about);
      S.aboutDist = Math.max(1, about.offsetHeight - $('.stage', about).offsetHeight);
      S.skillTop = absTop(skills);

      S.certTop = absTop(certList);
      S.fanW = fanItems[0] ? fanItems[0].offsetWidth : 0;
      S.cols = getComputedStyle(certList).gridTemplateColumns.split(' ').length;
      S.contactTop = absTop(contactTitle);
    }

    if (MOTION && jTrack) {
      S.jTop = absTop(jTrack);
      S.jH = Math.max(1, jTrack.offsetHeight);
      // ponto de cada marco, relativo ao topo do trilho (offsetTop ignora transforms)
      S.jOff = jItems.map((li) => li.offsetTop + 36);
    }

    S.navTops = navTargets.map((t) => (t ? absTop(t) : Infinity));
    S.docMax = Math.max(1, html.scrollHeight - S.vh);
  };

  const FAN4 = [
    { x: 0.75, y: 0.5, r: -14 },
    { x: 0.25, y: 0.75, r: 7 },
    { x: -0.25, y: 0.65, r: -6 },
    { x: -0.75, y: 0.45, r: 12 },
  ];
  const FAN2 = [
    { x: 0.35, y: 0.45, r: -10 },
    { x: -0.35, y: 0.6, r: 8 },
    { x: 0.35, y: 0.3, r: 6 },
    { x: -0.35, y: 0.5, r: -9 },
  ];

  const px = (n) => `${n.toFixed(2)}px`;

  /* =========================================================
     Quadro: só escreve transform/opacity
     ========================================================= */
  const frame = () => {
    const y = scrollPos();
    const { vh, vw } = S;

    put(bar, 'transform', `scaleX(${clamp(y / S.docMax).toFixed(4)})`);
    pickNav(y);

    if (!MOTION) return;

    // 1. Hero: o nome se abre para os lados
    if (y < S.heroTop + S.heroDist + vh) {
      const p = clamp((y - S.heroTop) / S.heroDist);
      // o nome sai rápido; a foto só recua um pouco e continua nítida
      const fade = clamp(1 - p * 1.4).toFixed(3);
      put(heroEls.w1, 'transform', `translate3d(${px(-p * vw * 0.35)}, ${px(-p * vh * 0.08)}, 0)`);
      put(heroEls.w2, 'transform', `translate3d(${px(p * vw * 0.35)}, ${px(p * vh * 0.06)}, 0)`);
      put(heroEls.w1, 'opacity', fade);
      put(heroEls.w2, 'opacity', fade);
      put(heroEls.portrait, 'transform', `scale(${(1 - p * 0.07).toFixed(4)})`);
      put(heroEls.portrait, 'opacity', clamp(1 - p * 0.25).toFixed(3));
      // o brilho verde diminui em vez de crescer (não "lava" a foto de verde)
      put(heroEls.glow, 'transform', `scale(${(1 - p * 0.15).toFixed(4)})`);
      put(heroEls.glow, 'opacity', clamp(1 - p * 0.7).toFixed(3));
      const ui = clamp(1 - p * 4).toFixed(3);
      put(heroEls.meta, 'opacity', ui);
      put(heroEls.hint, 'opacity', ui);
    }

    // 2. Sobre: palavras acendem em sequência
    if (y > S.aboutTop - vh && y < S.aboutTop + S.aboutDist + vh) {
      const p = clamp((y - S.aboutTop) / S.aboutDist);
      const n = words.length;
      const q = clamp((p - 0.04) / 0.78) * (n + 2);
      for (let i = 0; i < n; i++) {
        put(words[i], 'opacity', (0.14 + 0.86 * clamp((q - i) / 2)).toFixed(3));
      }
    }

    // 3. Habilidades: trilho horizontal
    if (y > S.skillTop - vh && y < S.skillTop + S.skillDist + vh) {
      const p = S.skillDist ? clamp((y - S.skillTop) / S.skillDist) : 0;
      put(skillEls.track, 'transform', `translate3d(${px(-p * S.skillDist)}, 0, 0)`);
      put(skillEls.bigword, 'transform', `translate3d(${px(-p * S.skillDist * 0.35)}, 0, 0)`);
      put(skillEls.bar, 'transform', `scaleX(${p.toFixed(4)})`);
      const label = String(Math.min(skillCount, Math.round(p * (skillCount - 1)) + 1)).padStart(2, '0');
      if (skillEls.count.textContent !== label) skillEls.count.textContent = label;
    }

    // Jornada: a linha se preenche e acende os marcos; o ano grande acompanha
    if (jTrack && y > S.jTop - vh * 1.5 && y < S.jTop + S.jH + vh) {
      const fill = clamp((y + vh * 0.6 - S.jTop) / S.jH);
      put(jFill, 'transform', `scaleY(${fill.toFixed(4)})`);
      const reach = fill * S.jH;
      let lit = 0;
      jItems.forEach((li, i) => {
        const on = reach >= S.jOff[i];
        if (on) lit = i;
        if (li.__lit !== on) {
          li.__lit = on;
          li.classList.toggle('is-lit', on);
        }
      });
      setYear(lit);
    }

    // 5. Certificados: do monte para a fileira
    {
      const top = S.certTop - y;
      if (top < vh * 1.2 && top > -vh) {
        const k = 1 - easeOut(clamp((vh - top) / (vh * 0.7)));
        const fan = S.cols >= 4 ? FAN4 : FAN2;
        fanItems.forEach((li, i) => {
          const f = fan[i % fan.length];
          put(li, 'transform', `translate3d(${px(f.x * S.fanW * k)}, ${px(f.y * S.fanW * k)}, 0) rotate(${(f.r * k).toFixed(3)}deg)`);
        });
      }
    }

    // 6. Contato: as duas linhas se encontram
    {
      const top = S.contactTop - y;
      const k = 1 - easeOut(clamp((vh - top) / (vh * 0.85)));
      put(l1, 'transform', `translate3d(${px(-k * vw * 0.4)}, 0, 0)`);
      put(l2, 'transform', `translate3d(${px(k * vw * 0.4)}, 0, 0)`);
    }
  };

  /* ---------- Hotbar: ícone da seção atual fica verde ---------- */
  let current = -1;

  const setActive = (i) => {
    if (i === current) return;
    current = i;
    links.forEach((a, k) => {
      const on = k === i;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  function pickNav(y) {
    const line = y + S.vh * 0.4;
    let idx = 0;
    S.navTops.forEach((t, k) => {
      if (t <= line) idx = k;
    });
    if (y >= S.docMax - 4) idx = S.navTops.length - 1;
    setActive(idx);
  }

  /* ---------- Jornada: troca do ano grande (crossfade com blur) ---------- */
  let yearShown = '';
  function setYear(i) {
    if (!jYear || !jItems[i]) return;
    const label = jItems[i].dataset.year;
    if (label === yearShown) return;
    const first = yearShown === '';
    yearShown = label;
    jYear.textContent = label;
    if (!first && jYear.animate) {
      jYear.animate(
        [
          { opacity: 0, filter: 'blur(6px)', transform: 'translateY(14px)' },
          { opacity: 1, filter: 'blur(0)', transform: 'none' },
        ],
        { duration: 450, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
    }
  }

  /* ---------- Ligações ---------- */
  let queued = false;
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      frame();
    });
  };

  const remeasure = () => {
    measure();
    frame();
  };

  if (lenis) {
    // roda no mesmo quadro em que o Lenis move a página
    lenis.on('scroll', frame);
  }
  // teclado, barra de rolagem e toque (e o caso sem Lenis)
  window.addEventListener('scroll', request, { passive: true });

  let lastW = html.clientWidth;
  window.addEventListener(
    'resize',
    () => {
      // no celular a barra do navegador muda só a altura: não recalcula tudo
      if (html.clientWidth !== lastW) {
        lastW = html.clientWidth;
        remeasure();
      } else {
        S.vh = window.innerHeight;
        S.docMax = Math.max(1, html.scrollHeight - S.vh);
        request();
      }
    },
    { passive: true }
  );
  window.addEventListener('load', remeasure);
  document.fonts?.ready.then(remeasure);
  if ('ResizeObserver' in window) {
    // imagens/fontes que mudem a altura da página
    let lastH = 0;
    new ResizeObserver(() => {
      const h = document.body.offsetHeight;
      if (Math.abs(h - lastH) > 1) {
        lastH = h;
        requestAnimationFrame(remeasure);
      }
    }).observe(document.body);
  }
  remeasure();

  /* ---------- Projetos: lista com prévia que segue o cursor ----------
     · a prévia acompanha o mouse com suavização tipo mola e inclina
       conforme a velocidade horizontal (decorativo: só com mouse)
     · ao rolar sem mexer o mouse, a linha sob o cursor é reavaliada */
  const works = $('[data-works]');
  const preview = $('[data-preview]');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (works && preview) {
    const rows = $$('.work', works);
    const shots = $$('img', preview);

    // depois da entrada, libera o tempo normal das transições de hover
    if ('IntersectionObserver' in window) {
      const settle = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            const d = parseFloat(getComputedStyle(e.target).getPropertyValue('--d')) || 0;
            setTimeout(() => e.target.classList.add('is-settled'), 1200 + d);
            settle.unobserve(e.target);
          });
        },
        { rootMargin: '0px 0px -12% 0px', threshold: 0.1 }
      );
      rows.forEach((r) => settle.observe(r));
    } else {
      rows.forEach((r) => r.classList.add('is-settled'));
    }

    const st = { x: 0, y: 0, tx: 0, ty: 0, rot: 0, on: false, idx: -1, px: -1, py: -1 };
    let raf = 0;
    let last = 0;
    const GAP = 28; // distância entre o cursor e a prévia

    const step = (t) => {
      raf = 0;
      const dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      const k = 1 - Math.pow(1 - 0.16, dt / 16.7);
      const dx = st.tx - st.x;
      st.x += dx * k;
      st.y += (st.ty - st.y) * k;
      // inclina para o lado do movimento, e volta ao parar
      const targetRot = Math.max(-9, Math.min(9, dx * 0.06));
      st.rot += (targetRot - st.rot) * k;

      const w = preview.offsetWidth;
      const h = preview.offsetHeight;
      // à direita do cursor; se não couber, à esquerda
      let left = st.x + GAP;
      if (left + w > S.vw - 12) left = st.x - GAP - w;
      const top = Math.max(12, Math.min(S.vh - h - 12, st.y - h / 2));
      put(preview, 'transform', `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0) rotate(${st.rot.toFixed(3)}deg)`);

      const moving = Math.abs(dx) > 0.15 || Math.abs(st.ty - st.y) > 0.15 || Math.abs(st.rot) > 0.02;
      if (moving) raf = requestAnimationFrame(step);
      else last = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };

    const show = (idx) => {
      if (idx === st.idx) return;
      st.idx = idx;
      shots.forEach((img, i) => img.classList.toggle('is-active', i === idx));
      const on = idx >= 0;
      if (on && !st.on) {
        // aparece já no lugar do cursor (não "voa" do canto da tela)
        st.x = st.tx;
        st.y = st.ty;
        st.rot = 0;
      }
      st.on = on;
      preview.classList.toggle('is-on', on);
      kick();
    };

    const rowAt = (x, y) => {
      const el = document.elementFromPoint(x, y);
      const row = el && el.closest('.work');
      return row && works.contains(row) ? parseInt(row.dataset.work, 10) : -1;
    };

    works.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !finePointer.matches) return;
      st.tx = e.clientX;
      st.ty = e.clientY;
      st.px = e.clientX;
      st.py = e.clientY;
      const row = e.target.closest('.work');
      show(row ? parseInt(row.dataset.work, 10) : -1);
      kick();
    });

    works.addEventListener('pointerleave', () => {
      st.px = -1;
      st.py = -1;
      show(-1);
    });

    // rolando com o mouse parado: a linha sob o cursor muda
    window.addEventListener(
      'scroll',
      () => {
        if (st.px < 0) return;
        show(rowAt(st.px, st.py));
      },
      { passive: true }
    );
  }

  /* ---------- Hotbar: "lupa" nos ícones perto do cursor + dicas ----------
     · os ícones crescem conforme a distância do cursor (estilo dock do macOS),
       com suavização tipo mola; só com mouse e sem "reduzir movimento"
     · a 1ª dica espera um pouco; as seguintes aparecem na hora */
  if (dock) {
    const items = $$('.dock-item', dock);
    const MAG = MOTION;
    const sc = items.map(() => ({ s: 1, t: 1 }));
    let centers = [];
    let raf = 0;
    let last = 0;
    let warmTimer = 0;
    let coolTimer = 0;

    const step = (t) => {
      raf = 0;
      const dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      const k = 1 - Math.pow(1 - 0.22, dt / 16.7);
      let moving = false;
      sc.forEach((v) => {
        v.s += (v.t - v.s) * k;
        if (Math.abs(v.t - v.s) < 0.001) v.s = v.t;
        else moving = true;
      });
      // cada ícone que cresce empurra os vizinhos para os lados: nada se sobrepõe
      const extra = sc.map((v, i) => (v.s - 1) * items[i].offsetWidth);
      const total = extra.reduce((a, b) => a + b, 0);
      let before = 0;
      sc.forEach((v, i) => {
        const x = (before - (total - before - extra[i])) / 2;
        before += extra[i];
        const lift = (v.s - 1) * 16;
        const idle = v.s === 1 && Math.abs(x) < 0.01;
        put(items[i], 'transform', idle ? '' : `translate(${x.toFixed(2)}px, ${(-lift).toFixed(2)}px) scale(${v.s.toFixed(4)})`);
      });
      if (moving) raf = requestAnimationFrame(step);
      else last = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };

    dock.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(coolTimer);
      // centros medidos sem transform (offsetLeft), uma vez por entrada
      const left = dock.getBoundingClientRect().left;
      centers = items.map((el) => left + el.offsetLeft + el.offsetWidth / 2);
      warmTimer = setTimeout(() => dock.classList.add('is-warm'), 450);
    });

    dock.addEventListener('pointermove', (e) => {
      if (!MAG || e.pointerType !== 'mouse' || !finePointer.matches) return;
      items.forEach((el, i) => {
        const d = Math.min(1, Math.abs(e.clientX - centers[i]) / 130);
        const falloff = (Math.cos(d * Math.PI) + 1) / 2; // 1 no centro, 0 longe
        sc[i].t = 1 + 0.35 * falloff;
      });
      kick();
    });

    dock.addEventListener('pointerleave', () => {
      clearTimeout(warmTimer);
      coolTimer = setTimeout(() => dock.classList.remove('is-warm'), 400);
      sc.forEach((v) => (v.t = 1));
      kick();
    });
  }

  /* ---------- Lightbox ---------- */
  const dialog = $('.lightbox');
  const lbImg = $('.lightbox-img', dialog);
  const lbTitle = $('.lightbox-title', dialog);
  const lbPdf = $('.lightbox-pdf', dialog);

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    // data-pdf (certificados) ou data-link + data-link-label (projetos)
    const { src, title, pdf, link, linkLabel } = trigger.dataset;
    lbImg.src = src;
    lbImg.alt = title;
    lbTitle.textContent = title;
    const href = pdf || link;
    if (href) {
      lbPdf.href = href;
      lbPdf.textContent = pdf ? 'Abrir PDF ↗' : linkLabel || 'Abrir ↗';
      lbPdf.hidden = false;
    } else {
      lbPdf.hidden = true;
      lbPdf.removeAttribute('href');
    }
    lenis?.stop();
    dialog.showModal();
  });

  $('[data-close]', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => lenis?.start());

  /* ---------- Copiar e-mail ---------- */
  const copyBtn = $('[data-copy]');
  const status = $('[data-copy-status]');
  let copyTimer;
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
    } catch {
      window.location.href = `mailto:${copyBtn.dataset.copy}`;
      return;
    }
    copyBtn.classList.add('is-copied');
    status.textContent = 'E-mail copiado';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      status.textContent = '';
    }, 1800);
  });

  /* ---------- Formulário de contato (Web3Forms → Gmail) ---------- */
  const form = $('[data-contact-form]');
  if (form) {
    const status = $('[data-form-status]', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.dataset.state === 'busy') return;
      form.dataset.state = 'busy';
      status.textContent = '';
      try {
        const data = Object.fromEntries(new FormData(form));
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || !body.success) throw new Error(body.message || 'falha');
        form.dataset.state = 'done';
        form.reset();
        status.textContent = 'Recebi sua mensagem! Respondo em breve.';
        setTimeout(() => (form.dataset.state = ''), 4000);
      } catch {
        form.dataset.state = '';
        status.textContent = 'Não consegui enviar agora. Tente de novo ou me chame por e-mail.';
      }
    });
  }

  /* ---------- Ano ---------- */
  $('.footer [data-year]').textContent = new Date().getFullYear();
})();
