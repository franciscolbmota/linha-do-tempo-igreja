{
  const ITENS = [
    ['data', 'Data'],
    ['resumo', 'Resumo'],
    ['icone', 'Ícone'],
    ['mundo', 'Eventos do mundo'],
    ['referencias', 'Referências']
  ];
  const ROTULO = { nao_revisado: 'Não revisado', revisado: 'Revisado' };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const celular = window.matchMedia('(max-width: 800px)');

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const icone = (d, size) => {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', size);
    s.setAttribute('height', size);
    s.setAttribute('class', 'ic');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d || '');
    s.appendChild(p);
    return s;
  };
  const seta = () => {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 48 14');
    s.setAttribute('preserveAspectRatio', 'none');
    s.setAttribute('class', 'seta');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<path d="M 1 7 L 37 7" stroke-width="3" fill="none"></path><path d="M 35 1 L 47 7 L 35 13 Z"></path>';
    return s;
  };

  let dados, icones, terra = null, indice = new Map(), ordem = [], atual = null;
  const filtro = new Set();
  const visiveis = () => ordem.filter((id) => !filtro.size || filtro.has(indice.get(id).ev.tipo));
  const urlImagem = (arq, w) => 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(arq) + '?width=' + w;
  const paginaImagem = (arq) => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(arq);

  const revisado = (ev) => ITENS.every(([k]) => ev.revisao[k] === 'revisado');
  const qtdRevisados = (ev) => ITENS.filter(([k]) => ev.revisao[k] === 'revisado').length;
  const temFonte = (ev) => ev.referencias.some((r) => !r.startsWith('calendario-judaico'));
  const LIVROS = { 'Gênesis': 'gn', 'Êxodo': 'ex', 'Josué': 'js', '2 Samuel': '2sm', '1 Reis': '1rs', '2 Reis': '2rs', 'Esdras': 'ed', 'Neemias': 'ne', 'Mateus': 'mt', 'Lucas': 'lc', 'Números': 'nm', 'Juízes': 'jz', '1 Samuel': '1sm', 'Isaías': 'is', 'Jeremias': 'jr', 'Ezequiel': 'ez', 'Daniel': 'dn', 'Ester': 'et', 'Malaquias': 'ml', 'João': 'jo', 'Atos': 'at', 'Levítico': 'lv', 'Rute': 'rt', 'Jó': 'job', 'Jonas': 'jn', 'Hebreus': 'hb', 'Miqueias': 'mq', 'Provérbios': 'pv', 'Salmos': 'sl', 'Romanos': 'rm', 'Tiago': 'tg', 'Marcos': 'mc', 'Gálatas': 'gl', '1 Coríntios': '1co', 'Apocalipse': 'ap', 'Filipenses': 'fp', 'Colossenses': 'cl', '1 Timóteo': '1tm', '2 Timóteo': '2tm', '1 Pedro': '1pe', 'Tito': 'tt' };
  const linkBiblia = (trecho) => {
    const m = /^(\d? ?[^\d]+?) (\d+)/.exec(trecho.split(';')[0].trim());
    return m && LIVROS[m[1]] ? 'https://www.bibliaonline.com.br/ara/' + LIVROS[m[1]] + '/' + m[2] : '';
  };
  const referencia = (chave) => {
    const [base, trecho] = chave.split(':');
    const f = dados.fontes[base];
    if (!f) return { texto: chave, url: '' };
    const impresso = !!f.impresso;
    const texto = typeof f === 'string' ? f : f.texto;
    let url = typeof f === 'string' ? '' : f.url;
    if (trecho) {
      if (base === 'biblia-ara') url = linkBiblia(trecho) || url;
      return { texto: texto + ' ' + trecho + '.', url, impresso };
    }
    return { texto, url, impresso };
  };
  const itemReferencia = (chave) => {
    const r = referencia(chave);
    const li = el('li', null, r.texto + ' ');
    if (r.url && /^https?:\/\//.test(r.url)) {
      const a = el('a', null, 'Abrir fonte');
      a.href = r.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', 'Abrir fonte (abre em nova aba)');
      li.append(a);
    } else if (r.impresso) {
      li.append(el('em', null, '(obra impressa)'));
    } else {
      li.append(el('em', null, '(link a definir)'));
    }
    return li;
  };

  /* ---------- Régua de tempo: ano aproximado de cada evento ---------- */
  const ROMANOS = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  const deRomano = (s) => [...s].reduce((t, c, i, a) => {
    const v = ROMANOS[c], prox = ROMANOS[a[i + 1]] || 0;
    return t + (v < prox ? -v : v);
  }, 0);
  const paraRomano = (n) => {
    const t = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let r = '';
    t.forEach(([v, s]) => { while (n >= v) { r += s; n -= v; } });
    return r;
  };
  function anoAproximado(data) {
    const aC = /a\.C\./.test(data);
    let m = /\(c?\.? ?(\d+) a\.C\.\)/.exec(data);
    if (m) return -Number(m[1]);
    m = /AM (\d+)/.exec(data);
    if (m) return Number(m[1]) - 4115;
    m = /Séc\. ([IVXL]+)/.exec(data);
    if (m) { const s = deRomano(m[1]); return aC ? -(s * 100 - 50) : s * 100 - 50; }
    m = /(\d+)/.exec(data);
    if (m) return aC ? -Number(m[1]) : Number(m[1]);
    return null;
  }
  function faixa(ano) {
    if (ano == null) return '';
    if (ano < -1000) return Math.ceil(-ano / 1000) + 'º milênio a.C.';
    if (ano < 0) return 'Séc. ' + paraRomano(Math.ceil(-ano / 100)) + ' a.C.';
    return 'Séc. ' + paraRomano(Math.floor(ano / 100) + 1);
  }
  function intervalo(a, b) {
    if (a == null || b == null) return '';
    const d = b - a;
    if (d <= 0) return '';
    return (d === 1 ? '1 ano' : d.toLocaleString('pt-BR') + ' anos');
  }

  /* ---------- Legenda e barra de períodos ---------- */
  function montarLegenda() {
    const ul = document.getElementById('legenda');
    ul.textContent = '';
    const dica = el('li', 'legenda-dica', 'Filtrar por tipo:');
    ul.append(dica);
    Object.entries(dados.tipos).forEach(([chave, t]) => {
      const li = el('li');
      const b = el('button', 'filtro');
      b.type = 'button';
      b.dataset.tipo = chave;
      b.setAttribute('aria-pressed', 'false');
      const a = el('span', 'amostra-tipo');
      a.style.setProperty('--cor', t.cor);
      const n = dados.periodos.reduce((s, per) => s + per.eventos.filter((ev) => ev.tipo === chave).length, 0);
      b.append(a, document.createTextNode(t.nome), el('span', 'filtro-n', n));
      b.addEventListener('click', () => {
        if (filtro.has(chave)) filtro.delete(chave); else filtro.add(chave);
        aplicarFiltro();
      });
      li.append(b);
      ul.append(li);
    });
    const liTodos = el('li', 'li-todos');
    const todos = el('button', 'filtro-todos', 'Mostrar todos');
    todos.type = 'button';
    todos.addEventListener('click', () => { filtro.clear(); aplicarFiltro(); });
    liTodos.append(todos);
    ul.append(liTodos);
    const extra = el('ul', 'legenda-extra');
    const asc = el('li');
    asc.append(el('span', 'etq-asc mini', 'IR'), document.createTextNode('Ascensão da Igreja Romana'));
    const nr = el('li');
    nr.append(el('span', 'selo-caixa mini', '0/5'), document.createTextNode('Itens revisados'));
    extra.append(asc, nr);
    ul.after(extra);
  }

  function aplicarFiltro() {
    document.querySelectorAll('.filtro').forEach((b) => b.setAttribute('aria-pressed', String(filtro.has(b.dataset.tipo))));
    document.body.classList.toggle('filtrando', filtro.size > 0);
    const fn = document.getElementById('filtros-n');
    if (fn) fn.textContent = filtro.size ? String(filtro.size) : '';
    document.querySelectorAll('.raia').forEach((raia) => {
      let algum = false;
      raia.querySelectorAll('.no').forEach((no) => {
        const ev = indice.get(no.querySelector('.caixa').dataset.id).ev;
        const ok = !filtro.size || filtro.has(ev.tipo);
        no.hidden = !ok;
        no.previousElementSibling.hidden = !ok;
        if (ok) algum = true;
      });
      raia.classList.toggle('raia-vazia', !algum);
    });
    document.querySelectorAll('.raia-area').forEach(atualizarBordas);
    const vis = visiveis();
    if (vis.length && !vis.includes(atual)) selecionar(vis[0], false);
    else if (atual) montarPainel(indice.get(atual).ev, indice.get(atual).per);
  }

  /* ---------- Faixa proporcional dos períodos ---------- */
  function montarFaixa() {
    const caixa = document.getElementById('faixa');
    if (!caixa) return;
    caixa.textContent = '';
    const inicios = dados.periodos.map((per) => anoAproximado(per.eventos[0].data));
    const fim = new Date().getFullYear();
    const total = fim - inicios[0];
    const fmt = (a) => a < 0 ? (-a).toLocaleString('pt-BR') + ' a.C.' : String(a);
    const barra = el('div', 'faixa-barra');
    dados.periodos.forEach((per, i) => {
      const dur = (inicios[i + 1] != null ? inicios[i + 1] : fim) - inicios[i];
      const a = el('a', 'faixa-seg');
      a.href = '#' + per.id;
      a.style.flexGrow = dur;
      a.style.setProperty('--pct', (dur / total * 100).toFixed(1));
      a.title = 'Período ' + per.numero + ': ' + per.curto + ' (' + fmt(inicios[i]) + ' a ' + (inicios[i + 1] != null ? fmt(inicios[i + 1]) : 'hoje') + ', cerca de ' + dur.toLocaleString('pt-BR') + ' anos)';
      a.append(el('span', 'faixa-num', per.numero), el('span', 'faixa-nome', per.curto), el('span', 'faixa-dur', dur.toLocaleString('pt-BR') + ' anos'));
      a.addEventListener('click', (e) => { e.preventDefault(); irPara(per.id); });
      barra.append(a);
    });
    const marcas = el('div', 'faixa-marcas');
    inicios.concat([fim]).forEach((ano, i) => {
      const m = el('span', 'faixa-marca', i === inicios.length ? 'hoje' : fmt(ano));
      m.style.left = ((ano - inicios[0]) / total * 100) + '%';
      marcas.append(m);
    });
    caixa.append(el('p', 'faixa-titulo', 'Os seis períodos em escala de tempo'), barra, marcas);
  }

  function irPara(id) {
    const raia = document.getElementById(id);
    const nav = document.querySelector('.periodos');
    window.scrollTo({ top: raia.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 8, behavior: 'smooth' });
    raia.querySelector('.raia-corpo').focus({ preventScroll: true });
  }

  function montarNav() {
    const ul = document.getElementById('nav-periodos');
    ul.textContent = '';
    dados.periodos.forEach((per) => {
      const li = el('li');
      const a = el('a');
      a.href = '#' + per.id;
      a.dataset.periodo = per.id;
      a.title = 'Período ' + per.numero + ': ' + per.titulo;
      a.append(el('span', 'nav-num', per.numero), el('span', 'nav-nome', per.curto));
      a.addEventListener('click', (e) => { e.preventDefault(); irPara(per.id); });
      li.append(a);
      ul.append(li);
    });
    const obs = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (en.isIntersecting) marcarPeriodo(en.target.id);
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('.raia').forEach((r) => obs.observe(r));
  }
  function marcarPeriodo(id) {
    document.querySelectorAll('#nav-periodos a').forEach((a) => {
      if (a.dataset.periodo === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  /* ---------- Diagrama ---------- */
  function atualizarBordas(area) {
    const c = area.querySelector('.raia-corpo');
    const max = c.scrollWidth - c.clientWidth;
    area.classList.toggle('tem-esq', c.scrollLeft > 4);
    area.classList.toggle('tem-dir', c.scrollLeft < max - 4);
    area.querySelector('.rolar-esq').disabled = c.scrollLeft <= 4;
    area.querySelector('.rolar-dir').disabled = c.scrollLeft >= max - 4;
  }

  function montarDiagrama() {
    const raiz = document.getElementById('diagrama');
    raiz.textContent = '';
    dados.periodos.forEach((per) => {
      const raia = el('div', 'raia');
      raia.id = per.id;
      const cab = el('div', 'raia-cab');
      cab.append(el('span', 'raia-num', per.numero), el('span', 'raia-curto', per.curto));

      const area = el('div', 'raia-area');
      const corpo = el('div', 'raia-corpo');
      corpo.tabIndex = 0;
      corpo.setAttribute('role', 'group');
      corpo.setAttribute('aria-label', 'Período ' + per.numero + ': ' + per.titulo + '. ' + per.eventos.length + ' eventos.');
      corpo.append(el('p', 'raia-nome', per.titulo));
      const fluxo = el('div', 'fluxo');

      const ponta = (cls) => {
        const n = el('div', 'no-ponta');
        n.append(el('span', 'marco vazio'), el('span', cls));
        return n;
      };
      fluxo.append(ponta('ev-inicio'));
      let faixaAnt = null, anoAnt = null;
      per.eventos.forEach((ev, i) => {
        const ano = anoAproximado(ev.data);
        const liga = el('div', 'liga');
        liga.append(el('span', 'marco vazio'));
        const meio = el('span', 'liga-meio');
        const iv = i === 0 ? '' : intervalo(anoAnt, ano);
        meio.append(el('span', 'liga-rotulo', iv ? '+ ' + iv : ''), seta());
        liga.append(meio);
        fluxo.append(liga);

        const no = el('div', 'no');
        const f = faixa(ano);
        no.append(el('span', 'marco' + (f && f !== faixaAnt ? '' : ' vazio'), f !== faixaAnt ? f : ''));
        faixaAnt = f;
        anoAnt = ano;

        const tipo = dados.tipos[ev.tipo] || { nome: '', cor: '#b49b53' };
        const b = el('button', 'caixa' + (temFonte(ev) ? '' : ' lacuna'));
        b.type = 'button';
        b.dataset.id = ev.id;
        b.dataset.tipo = ev.tipo;
        b.style.setProperty('--cor', tipo.cor);
        b.setAttribute('aria-pressed', 'false');
        const q = qtdRevisados(ev);
        const topo = el('span', 'caixa-topo');
        topo.append(icone(icones[ev.icone], 24), el('span', 'caixa-data', ev.data));
        const selo = el('span', 'selo-caixa' + (q === 5 ? ' ok' : q > 0 ? ' parcial' : ''), q === 5 ? '✓' : q + '/5');
        selo.title = q === 5 ? 'Revisado' : q + ' de 5 itens revisados';
        selo.setAttribute('aria-hidden', 'true');
        b.append(selo, topo, el('span', 'caixa-titulo', ev.titulo));
        const rodape = el('span', 'caixa-pe');
        rodape.append(el('span', 'caixa-tipo', tipo.nome));
        if (ev.ascensaoIgrejaRomana) rodape.append(el('span', 'etq-asc', 'IR'));
        b.append(rodape, el('span', 'sr', '. ' + q + ' de 5 itens revisados.'));
        b.addEventListener('click', () => selecionar(ev.id, true));
        no.append(b);
        fluxo.append(no);
      });
      const ultima = el('div', 'liga');
      const meioF = el('span', 'liga-meio');
      meioF.append(el('span', 'liga-rotulo', ''), seta());
      ultima.append(el('span', 'marco vazio'), meioF);
      fluxo.append(ultima, ponta('ev-fim'));
      corpo.append(fluxo, el('p', 'vazia-msg', 'Nenhum evento deste tipo neste período.'));

      const btn = (lado, txt, rot) => {
        const b = el('button', 'rolar rolar-' + lado, txt);
        b.type = 'button';
        b.setAttribute('aria-label', rot);
        b.tabIndex = -1;
        b.addEventListener('click', () => corpo.scrollBy({ left: (lado === 'esq' ? -1 : 1) * corpo.clientWidth * 0.8, behavior: 'smooth' }));
        return b;
      };
      area.append(corpo, el('span', 'sombra sombra-esq'), el('span', 'sombra sombra-dir'),
        btn('esq', '◀', 'Rolar para trás'), btn('dir', '▶', 'Rolar para frente'));
      corpo.addEventListener('scroll', () => atualizarBordas(area), { passive: true });
      raia.append(cab, area);
      raiz.append(raia);
    });
    const todas = () => document.querySelectorAll('.raia-area').forEach(atualizarBordas);
    window.addEventListener('resize', todas);
    requestAnimationFrame(todas);
    document.fonts && document.fonts.ready.then(todas);
  }

  /* ---------- Painel ---------- */
  function secao(titulo, ic) {
    const s = el('section', 'p-secao');
    const h = el('h3');
    if (ic) h.append(icone(ic, 20));
    h.append(document.createTextNode(titulo));
    s.append(h);
    return s;
  }

  function figura(img, alt, cls) {
    const f = el('figure', cls);
    const im = el('img');
    im.src = urlImagem(img.arquivo, 640);
    im.alt = alt;
    im.loading = 'lazy';
    im.addEventListener('error', () => f.remove());
    const cap = el('figcaption', null, img.credito + ' ');
    const a = el('a', null, 'Ver arquivo');
    a.href = paginaImagem(img.arquivo);
    a.target = '_blank';
    a.rel = 'noopener';
    cap.append(a);
    f.append(im, cap);
    return f;
  }

  function mapa(local) {
    const f = el('figure', 'p-mapa');
    const s = document.createElementNS(SVGNS, 'svg');
    const largura = Math.abs(local.lon) > 30 && local.lon < 0 ? 60 : 36;
    const altura = largura * 0.55;
    const x = local.lon + 0, y = 90 - local.lat;
    s.setAttribute('viewBox', [x - largura / 2, y - altura / 2, largura, altura].join(' '));
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'Mapa: ' + local.nome);
    const mar = document.createElementNS(SVGNS, 'rect');
    mar.setAttribute('x', x - largura); mar.setAttribute('y', y - altura);
    mar.setAttribute('width', largura * 2); mar.setAttribute('height', altura * 2);
    mar.setAttribute('class', 'mapa-mar');
    const terraP = document.createElementNS(SVGNS, 'path');
    terraP.setAttribute('class', 'mapa-terra');
    const raio = largura / 70;
    const halo = document.createElementNS(SVGNS, 'circle');
    halo.setAttribute('cx', x); halo.setAttribute('cy', y); halo.setAttribute('r', raio * 3);
    halo.setAttribute('class', 'mapa-halo');
    const ponto = document.createElementNS(SVGNS, 'circle');
    ponto.setAttribute('cx', x); ponto.setAttribute('cy', y); ponto.setAttribute('r', raio);
    ponto.setAttribute('class', 'mapa-ponto');
    ponto.setAttribute('stroke-width', raio * 0.5);
    s.append(mar, terraP, halo, ponto);
    const pintar = () => terraP.setAttribute('d', terra.d);
    if (terra) pintar();
    else carregarTerra().then(pintar);
    f.append(s, el('figcaption', null, local.nome + ' (localização aproximada)'));
    return f;
  }

  let terraPromessa = null;
  function carregarTerra() {
    if (!terraPromessa) terraPromessa = fetch('dados/terra.json').then((r) => r.json()).then((t) => { terra = t; return t; });
    return terraPromessa;
  }

  /* ---------- Personagens e glossário ---------- */
  function montarPersonagens() {
    const lista = document.getElementById('lista-personagens');
    lista.textContent = '';
    (dados.personagens || []).forEach((pp) => {
      const art = el('article', 'ficha');
      art.id = 'ficha-' + pp.id;
      art.tabIndex = -1;
      if (pp.imagem) {
        const im = el('img');
        im.src = urlImagem(pp.imagem.arquivo, 240);
        im.alt = pp.nome;
        im.loading = 'lazy';
        im.title = pp.imagem.credito;
        art.append(im);
      } else {
        art.append(el('span', 'ficha-sem', pp.nome.split(' ').map((x) => x[0]).slice(0, 2).join('')));
      }
      const corpo = el('div', 'ficha-corpo');
      corpo.append(el('h3', null, pp.nome), el('p', 'ficha-datas', pp.datas), el('p', null, pp.resumo));
      const evs = el('p', 'ficha-eventos');
      evs.append(el('span', null, 'Na linha do tempo: '));
      pp.eventos.forEach((id) => {
        const achado = indice.get(id);
        if (!achado) return;
        const b = el('button', 'link-evento', achado.ev.titulo + ' (' + achado.ev.data + ')');
        b.type = 'button';
        b.addEventListener('click', () => { document.getElementById('dlg-personagens').close(); filtro.clear(); aplicarFiltro(); selecionar(id, true); });
        evs.append(b);
      });
      const ol = el('ol', 'p-refs');
      pp.referencias.forEach((r) => ol.append(itemReferencia(r)));
      if (!pp.referencias.length) ol.append(el('li', null, 'Fonte a localizar.'));
      if (pp.imagem) ol.append(el('li', 'credito', 'Imagem: ' + pp.imagem.credito));
      if (evs.children.length > 1) corpo.append(evs);
      corpo.append(ol, el('span', 'status', ROTULO[pp.revisao] || 'Não revisado'));
      art.append(corpo);
      lista.append(art);
    });
  }

  function montarGlossario() {
    const dl = document.getElementById('lista-glossario');
    dl.textContent = '';
    (dados.glossario || []).forEach((g) => {
      const dt = el('dt', null, g.termo);
      const dd = el('dd');
      dd.append(el('p', null, g.definicao));
      const ol = el('ol', 'p-refs');
      g.referencias.forEach((r) => ol.append(itemReferencia(r)));
      if (!g.referencias.length) ol.append(el('li', null, 'Fonte a localizar.'));
      dd.append(ol);
      dl.append(dt, dd);
    });
  }

  function abrirPersonagens(id) {
    const dlg = document.getElementById('dlg-personagens');
    if (!dlg.open) dlg.showModal();
    document.querySelectorAll('.ficha').forEach((f) => f.classList.toggle('destaque', f.id === 'ficha-' + id));
    if (id) {
      const f = document.getElementById('ficha-' + id);
      f.scrollIntoView({ block: 'start' });
      f.focus({ preventScroll: true });
    }
  }

  function montarPainel(ev, per) {
    const p = document.getElementById('painel');
    p.textContent = '';
    const vis = visiveis();
    const pos = vis.indexOf(ev.id);
    const tipo = dados.tipos[ev.tipo] || { nome: '', cor: '#b49b53' };

    const barra = el('div', 'p-barra');
    const ant = el('button', 'p-nav', '← Anterior');
    ant.type = 'button';
    ant.disabled = pos <= 0;
    ant.addEventListener('click', () => mover(-1));
    const prox = el('button', 'p-nav', 'Próximo →');
    prox.type = 'button';
    prox.disabled = pos < 0 || pos >= vis.length - 1;
    prox.addEventListener('click', () => mover(1));
    const cont = el('span', 'p-contador', pos < 0 ? '' : (pos + 1) + ' de ' + vis.length + (filtro.size ? ' (filtrados)' : ''));
    const fechar = el('button', 'p-fechar', '×');
    fechar.type = 'button';
    fechar.setAttribute('aria-label', 'Fechar');
    fechar.addEventListener('click', fecharGaveta);
    barra.append(ant, cont, prox, fechar);
    p.append(barra);

    const cab = el('header', 'p-cab');
    cab.style.setProperty('--cor', tipo.cor);
    cab.append(el('p', 'p-periodo', 'Período ' + per.numero + ' · ' + per.titulo));
    const data = el('p', 'p-data');
    data.append(icone(icones[ev.icone], 28), document.createTextNode(ev.data));
    const h2 = el('h2', null, ev.titulo);
    h2.id = 'painel-titulo';
    cab.append(data, h2);
    const etiquetas = el('p', 'p-etiquetas');
    etiquetas.append(el('span', 'p-tipo', tipo.nome));
    const ok = revisado(ev);
    etiquetas.append(el('span', 'selo' + (ok ? ' ok' : ''), ok ? 'Revisado' : qtdRevisados(ev) + ' de 5 itens revisados'));
    if (ev.ascensaoIgrejaRomana) etiquetas.append(el('span', 'etq-asc', 'Ascensão da Igreja Romana'));
    cab.append(etiquetas);
    p.append(cab);

    if (ev.imagem) p.append(figura(ev.imagem, ev.titulo, 'p-figura'));

    if (!temFonte(ev)) p.append(el('p', 'aviso', 'Lacuna: nenhuma fonte de referência localizada ainda para este evento.'));

    const sResumo = secao('Resumo', icones.book);
    sResumo.append(el('p', 'p-resumo', ev.resumo));
    p.append(sResumo);

    const sMundo = secao('No mundo, em datas próximas', icones.globe);
    const ul = el('ul');
    ev.mundo.forEach((m) => ul.append(el('li', null, m)));
    sMundo.append(ul);
    const semData = ev.mundo.every((m) => /^(Sem correspondência|Data incerta)/.test(m));
    if (!semData && !(ev.referenciasMundo || []).length) sMundo.append(el('p', 'p-notas', 'Fonte destes eventos do mundo: a localizar.'));
    p.append(sMundo);

    const pessoas = (dados.personagens || []).filter((pp) => pp.eventos.includes(ev.id));
    if (pessoas.length) {
      const sP = secao('Personagens', icones.council);
      const lista = el('div', 'p-pessoas');
      pessoas.forEach((pp) => {
        const b = el('button', 'chip-pessoa');
        b.type = 'button';
        if (pp.imagem) {
          const im = el('img');
          im.src = urlImagem(pp.imagem.arquivo, 80);
          im.alt = '';
          im.loading = 'lazy';
          b.append(im);
        }
        b.append(el('span', null, pp.nome));
        b.addEventListener('click', () => abrirPersonagens(pp.id));
        lista.append(b);
      });
      sP.append(lista);
      p.append(sP);
    }

    if (ev.local) {
      const sM = secao('Onde aconteceu', icones.globe);
      sM.append(mapa(ev.local));
      p.append(sM);
    }

    const sRef = secao('Referências', icones.scroll);
    const ol = el('ol', 'p-refs');
    ev.referencias.concat(ev.referenciasMundo || []).forEach((r) => ol.append(itemReferencia(r)));
    if (!ol.children.length) ol.append(el('li', null, 'Fonte a localizar.'));
    sRef.append(ol);
    p.append(sRef);

    const sRev = secao('Revisão deste evento');
    const rev = el('ul', 'p-rev');
    ITENS.forEach(([k, nome]) => {
      const li = el('li');
      const st = ev.revisao[k];
      li.append(el('span', null, nome), el('span', 'status' + (st === 'revisado' ? ' ok' : ''), ROTULO[st] || st));
      rev.append(li);
    });
    sRev.append(rev);
    if (ev.notasRevisao) sRev.append(el('p', 'p-notas', ev.notasRevisao));
    p.append(sRev);

    const acoes = el('div', 'p-acoes');
    const copiar = el('button', 'p-copiar', 'Copiar link deste evento');
    copiar.type = 'button';
    copiar.addEventListener('click', async () => {
      const url = location.href.split('#')[0] + '#' + ev.id;
      try {
        await navigator.clipboard.writeText(url);
        copiar.textContent = 'Link copiado';
      } catch (e) {
        window.prompt('Copie o link:', url);
      }
      setTimeout(() => { copiar.textContent = 'Copiar link deste evento'; }, 2500);
    });
    const corrigir = el('a', 'p-corrigir', 'Sugerir correção por email');
    corrigir.href = 'mailto:francisco.lbmota@gmail.com?subject=' + encodeURIComponent('Correção: ' + ev.titulo);
    acoes.append(copiar, corrigir);
    p.append(acoes);
    p.setAttribute('aria-labelledby', 'painel-titulo');
  }

  function abrirGaveta() {
    if (!celular.matches) return;
    document.getElementById('painel').classList.add('aberto');
    document.body.classList.add('gaveta-aberta');
  }
  function fecharGaveta() {
    document.getElementById('painel').classList.remove('aberto');
    document.body.classList.remove('gaveta-aberta');
    const c = atual && document.querySelector('.caixa[data-id="' + CSS.escape(atual) + '"]');
    if (c) c.focus({ preventScroll: true });
  }

  function mover(delta) {
    const vis = visiveis();
    const pos = vis.indexOf(atual) + delta;
    if (pos < 0 || pos >= vis.length) return;
    selecionar(vis[pos], false, true);
    const caixa = document.querySelector('.caixa[data-id="' + CSS.escape(vis[pos]) + '"]');
    if (caixa) {
      const r = caixa.getBoundingClientRect();
      const nav = document.querySelector('.periodos').offsetHeight;
      if (celular.matches) {
        // No celular a gaveta cobre a parte de baixo: a caixa fica logo abaixo da barra de períodos.
        const painel = document.getElementById('painel');
        const livre = window.innerHeight - painel.getBoundingClientRect().height;
        if (r.top < nav + 4 || r.bottom > Math.max(livre, nav + r.height + 8)) window.scrollTo({ top: r.top + window.scrollY - nav - 8, behavior: 'smooth' });
      } else if (r.top < nav || r.bottom > window.innerHeight - 80) {
        window.scrollTo({ top: r.top + window.scrollY - nav - 60, behavior: 'smooth' });
      }
    }
  }

  /* ---------- Lista de revisão ---------- */
  function montarRevisao() {
    const corpo = document.getElementById('revisao-linhas');
    corpo.textContent = '';
    let feitos = 0, total = 0;
    dados.periodos.forEach((per) => per.eventos.forEach((ev) => {
      const tr = el('tr');
      tr.append(el('td', 'per', per.numero + '. ' + per.curto));
      const td = el('td', 'ev');
      const b = el('button', null, ev.titulo);
      b.type = 'button';
      b.addEventListener('click', () => selecionar(ev.id, true));
      td.append(b, el('small', null, ev.data));
      tr.append(td);
      ITENS.forEach(([k]) => {
        const st = ev.revisao[k];
        total++;
        if (st === 'revisado') feitos++;
        tr.append(el('td', st === 'revisado' ? 'ok' : 'nr', ROTULO[st] || st));
      });
      corpo.append(tr);
    }));
    const t = document.getElementById('revisao-total');
    t.textContent = '';
    t.append(el('b', null, feitos), document.createTextNode(' de ' + total + ' itens revisados'));
  }

  /* ---------- Versão para imprimir ---------- */
  function montarImpressao() {
    const s = document.getElementById('impressao');
    s.textContent = '';
    s.append(el('h1', null, 'Linha do tempo da história da igreja'));
    s.append(el('p', 'imp-atual', 'Versão para impressão. Dados atualizados em ' + dados.atualizado.split('-').reverse().join('/') + '.'));
    dados.periodos.forEach((per) => {
      s.append(el('h2', null, per.numero + '. ' + per.titulo));
      per.eventos.forEach((ev) => {
        const art = el('article');
        art.append(el('h3', null, ev.data + ' · ' + ev.titulo));
        art.append(el('p', null, ev.resumo));
        const m = el('p', 'imp-mundo');
        m.append(el('b', null, 'No mundo: '), document.createTextNode(ev.mundo.join(' · ')));
        art.append(m);
        const ol = el('ol');
        ev.referencias.concat(ev.referenciasMundo || []).forEach((k) => {
          const r = referencia(k);
          ol.append(el('li', null, r.texto + (r.url && !r.texto.includes(r.url) ? ' ' + r.url : '')));
        });
        art.append(ol);
        s.append(art);
      });
    });
    s.append(el('h2', null, 'Personagens'));
    (dados.personagens || []).forEach((pp) => {
      const art = el('article');
      art.append(el('h3', null, pp.nome + ' · ' + pp.datas), el('p', null, pp.resumo));
      s.append(art);
    });
    s.append(el('h2', null, 'Glossário'));
    (dados.glossario || []).forEach((g) => {
      const art = el('article');
      art.append(el('h3', null, g.termo), el('p', null, g.definicao));
      s.append(art);
    });
  }

  /* ---------- Busca ---------- */
  const semAcento = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let baseBusca = null;
  function montarBaseBusca() {
    baseBusca = [];
    dados.periodos.forEach((per) => per.eventos.forEach((ev) => baseBusca.push({
      tipo: 'Evento', titulo: ev.titulo, sub: ev.data + ' · Período ' + per.numero, nome: semAcento(ev.titulo + ' ' + ev.data),
      texto: semAcento(ev.resumo + ' ' + (ev.mundo || []).join(' ')), abrir: () => { filtro.clear(); aplicarFiltro(); selecionar(ev.id, true); }
    })));
    (dados.personagens || []).forEach((pp) => baseBusca.push({
      tipo: 'Personagem', titulo: pp.nome, sub: pp.datas, nome: semAcento(pp.nome), texto: semAcento(pp.resumo), abrir: () => abrirPersonagens(pp.id)
    }));
    (dados.glossario || []).forEach((g) => baseBusca.push({
      tipo: 'Glossário', titulo: g.termo, sub: g.definicao.slice(0, 90) + (g.definicao.length > 90 ? '…' : ''), nome: semAcento(g.termo), texto: semAcento(g.definicao),
      abrir: () => { const d = document.getElementById('dlg-glossario'); d.showModal(); const dt = [...d.querySelectorAll('dt')].find((x) => x.textContent === g.termo); if (dt) { dt.scrollIntoView({ block: 'center' }); dt.classList.add('destaque'); } }
    }));
  }
  function buscar(q) {
    const ul = document.getElementById('busca-res');
    const n = document.getElementById('busca-n');
    ul.textContent = '';
    const termos = semAcento(q).trim().split(/\s+/).filter(Boolean);
    if (!termos.length) { n.textContent = ''; return; }
    const achados = baseBusca.map((it) => {
      let pts = 0;
      for (const t of termos) {
        if (it.nome.includes(t)) pts += 3;
        else if (it.texto.includes(t)) pts += 1;
        else return null;
      }
      return [pts, it];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 40);
    n.textContent = achados.length ? achados.length + (achados.length === 40 ? '+' : '') + ' resultado' + (achados.length > 1 ? 's' : '') : 'Nada encontrado.';
    achados.forEach(([, it]) => {
      const li = el('li');
      const b = el('button', 'busca-item');
      b.type = 'button';
      const txt = el('span', 'busca-txt');
      txt.append(el('b', null, it.titulo), el('small', null, it.sub));
      b.append(el('span', 'busca-tipo', it.tipo), txt);
      b.addEventListener('click', () => { document.getElementById('dlg-buscar').close(); it.abrir(); });
      li.append(b);
      ul.append(li);
    });
  }
  function abrirBusca() {
    fecharMenu();
    if (!baseBusca) montarBaseBusca();
    const d = document.getElementById('dlg-buscar');
    d.showModal();
    const inp = document.getElementById('busca');
    inp.select();
    inp.focus();
  }
  function fecharMenu() {
    const m = document.getElementById('menu-acoes');
    if (!m) return;
    m.setAttribute('aria-expanded', 'false');
    document.getElementById('periodos-acoes').classList.remove('aberto');
  }

  /* ---------- Seleção ---------- */
  function selecionar(id, rolar, manterFoco) {
    const achado = indice.get(id);
    if (!achado) return;
    atual = id;
    document.querySelectorAll('.caixa').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === id)));
    montarPainel(achado.ev, achado.per);
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    const caixa = document.querySelector('.caixa[data-id="' + CSS.escape(id) + '"]');
    const corpo = caixa && caixa.closest('.raia-corpo');
    if (corpo) corpo.scrollTo({ left: Math.max(0, caixa.parentElement.offsetLeft - corpo.clientWidth / 2 + caixa.offsetWidth / 2), behavior: rolar || manterFoco ? 'smooth' : 'auto' });
    if (rolar || manterFoco) abrirGaveta();
    if (rolar && !celular.matches) {
      const painel = document.getElementById('painel');
      const diag = document.getElementById('diagrama');
      if (painel.offsetTop > diag.offsetTop + 40) painel.scrollIntoView({ block: 'start' });
    }
    if (rolar) document.getElementById('painel').focus({ preventScroll: true });
  }

  function teclado(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const alvo = e.target;
    if (alvo.closest && alvo.closest('input, textarea, select, table, summary')) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') {
      if (document.getElementById('painel').classList.contains('aberto')) fecharGaveta();
      return;
    }
    const naLinha = alvo === document.body || (alvo.closest && alvo.closest('.caixa, .painel, .diagrama'));
    if (!naLinha) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      mover(e.key === 'ArrowRight' ? 1 : -1);
      if (alvo.classList && alvo.classList.contains('caixa')) {
        const c = document.querySelector('.caixa[data-id="' + CSS.escape(atual) + '"]');
        if (c) c.focus({ preventScroll: true });
      }
    }
  }

  function ajustarRodape() {
    const r = document.querySelector('.rodape');
    const n = document.querySelector('.periodos');
    document.body.style.setProperty('--rodape', (r.offsetHeight + 16) + 'px');
    document.body.style.setProperty('--nav', n.offsetHeight + 'px');
  }

  async function iniciar() {
    ajustarRodape();
    window.addEventListener('resize', ajustarRodape);
    document.getElementById('imprimir').addEventListener('click', () => window.print());
    document.getElementById('ir-revisao').addEventListener('click', () => { fecharMenu(); document.getElementById('revisao').open = true; });
    document.getElementById('abrir-personagens').addEventListener('click', () => { fecharMenu(); abrirPersonagens(null); });
    document.getElementById('abrir-glossario').addEventListener('click', () => { fecharMenu(); document.getElementById('dlg-glossario').showModal(); });
    document.getElementById('abrir-sobre').addEventListener('click', () => { fecharMenu(); document.getElementById('dlg-sobre').showModal(); });
    document.getElementById('abrir-buscar').addEventListener('click', abrirBusca);
    document.getElementById('abrir-buscar-m').addEventListener('click', abrirBusca);
    document.getElementById('busca').addEventListener('input', (e) => buscar(e.target.value));
    document.getElementById('busca').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const p = document.querySelector('.busca-item'); if (p) p.click(); }
    });
    const menu = document.getElementById('menu-acoes');
    menu.addEventListener('click', () => {
      const ab = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(ab));
      document.getElementById('periodos-acoes').classList.toggle('aberto', ab);
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('#menu-acoes, #periodos-acoes')) fecharMenu(); });
    const bf = document.getElementById('abrir-filtros');
    bf.addEventListener('click', () => {
      const ab = bf.getAttribute('aria-expanded') !== 'true';
      bf.setAttribute('aria-expanded', String(ab));
      document.getElementById('legenda-caixa').classList.toggle('aberta', ab);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.target.closest('input, textarea') && !document.querySelector('dialog[open]')) { e.preventDefault(); abrirBusca(); }
    });
    document.querySelectorAll('dialog').forEach((d) => {
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
      d.querySelector('.dlg-fechar').addEventListener('click', () => d.close());
    });
    try {
      const [d, i] = await Promise.all([
        fetch('dados/eventos.json', { cache: 'no-cache' }).then((r) => r.json()),
        fetch('dados/icones.json', { cache: 'no-cache' }).then((r) => r.json())
      ]);
      dados = d;
      icones = i;
    } catch (e) {
      document.getElementById('diagrama').textContent = 'Não foi possível carregar os dados da linha do tempo.';
      return;
    }
    dados.tipos = dados.tipos || {};
    dados.periodos.forEach((per) => per.eventos.forEach((ev) => { indice.set(ev.id, { ev, per }); ordem.push(ev.id); }));
    montarLegenda();
    montarFaixa();
    montarDiagrama();
    montarPersonagens();
    montarGlossario();
    montarNav();
    montarRevisao();
    montarImpressao();
    const dataAtual = dados.atualizado.split('-').reverse().join('/');
    document.getElementById('rod-atual').textContent = 'Atualizado em ' + dataAtual;
    document.getElementById('sobre-atual').textContent = 'Última atualização: ' + dataAtual + '. ' + ordem.length + ' eventos, ' + (dados.personagens || []).length + ' personagens e ' + (dados.glossario || []).length + ' termos no glossário.';
    ajustarRodape();
    const inicial = decodeURIComponent(location.hash.slice(1));
    selecionar(indice.has(inicial) ? inicial : ordem[0], false);
    window.addEventListener('hashchange', () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id !== atual && indice.has(id)) selecionar(id, true);
    });
    document.addEventListener('keydown', teclado);
    window.addEventListener('beforeprint', () => { document.getElementById('impressao').removeAttribute('aria-hidden'); });
  }

  iniciar();
}
