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

  let dados, icones, indice = new Map(), ordem = [], atual = null;

  const revisado = (ev) => ITENS.every(([k]) => ev.revisao[k] === 'revisado');
  const qtdRevisados = (ev) => ITENS.filter(([k]) => ev.revisao[k] === 'revisado').length;
  const temFonte = (ev) => ev.referencias.some((r) => !r.startsWith('calendario-judaico'));
  const LIVROS = { 'Gênesis': 'gn', 'Êxodo': 'ex', 'Josué': 'js', '2 Samuel': '2sm', '1 Reis': '1rs', '2 Reis': '2rs', 'Esdras': 'ed', 'Neemias': 'ne', 'Mateus': 'mt', 'Lucas': 'lc', 'Números': 'nm', 'Juízes': 'jz', '1 Samuel': '1sm', 'Isaías': 'is', 'Jeremias': 'jr', 'Ezequiel': 'ez', 'Daniel': 'dn', 'Ester': 'et', 'Malaquias': 'ml', 'João': 'jo' };
  const linkBiblia = (trecho) => {
    const m = /^(\d? ?[^\d]+?) (\d+)/.exec(trecho.split(';')[0].trim());
    return m && LIVROS[m[1]] ? 'https://www.bibliaonline.com.br/ara/' + LIVROS[m[1]] + '/' + m[2] : '';
  };
  const referencia = (chave) => {
    const [base, trecho] = chave.split(':');
    const f = dados.fontes[base];
    if (!f) return { texto: chave, url: '' };
    const texto = typeof f === 'string' ? f : f.texto;
    let url = typeof f === 'string' ? '' : f.url;
    if (trecho) {
      if (base === 'biblia-ara') url = linkBiblia(trecho) || url;
      return { texto: texto + ' ' + trecho + '.', url };
    }
    return { texto, url };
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
    if (m) return Number(m[1]) - 3762;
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
    Object.entries(dados.tipos).forEach(([, t]) => {
      const li = el('li');
      const a = el('span', 'amostra-tipo');
      a.style.setProperty('--cor', t.cor);
      li.append(a, document.createTextNode(t.nome));
      ul.append(li);
    });
    const asc = el('li');
    asc.append(el('span', 'etq-asc mini', 'IR'), document.createTextNode('Ascensão da Igreja Romana'));
    const nr = el('li');
    nr.append(el('span', 'selo-caixa mini', '0/5'), document.createTextNode('Itens revisados'));
    ul.append(asc, nr);
  }

  function montarNav() {
    const ul = document.getElementById('nav-periodos');
    ul.textContent = '';
    dados.periodos.forEach((per) => {
      const li = el('li');
      const a = el('a');
      a.href = '#' + per.id;
      a.dataset.periodo = per.id;
      a.append(el('span', 'nav-num', per.numero), el('span', 'nav-nome', per.curto));
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const raia = document.getElementById(per.id);
        const nav = document.querySelector('.periodos');
        window.scrollTo({ top: raia.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 8, behavior: 'smooth' });
        raia.querySelector('.raia-corpo').focus({ preventScroll: true });
      });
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
        b.style.setProperty('--cor', tipo.cor);
        b.setAttribute('aria-pressed', 'false');
        const q = qtdRevisados(ev);
        b.setAttribute('aria-label', ev.titulo + ', ' + ev.data + '. ' + tipo.nome + '. ' + q + ' de 5 itens revisados.');
        const topo = el('span', 'caixa-topo');
        topo.append(icone(icones[ev.icone], 24), el('span', 'caixa-data', ev.data));
        const selo = el('span', 'selo-caixa' + (q === 5 ? ' ok' : q > 0 ? ' parcial' : ''), q === 5 ? '✓' : q + '/5');
        selo.title = q === 5 ? 'Revisado' : q + ' de 5 itens revisados';
        b.append(selo, topo, el('span', 'caixa-titulo', ev.titulo));
        const rodape = el('span', 'caixa-pe');
        rodape.append(el('span', 'caixa-tipo', tipo.nome));
        if (ev.ascensaoIgrejaRomana) rodape.append(el('span', 'etq-asc', 'IR'));
        b.append(rodape);
        b.addEventListener('click', () => selecionar(ev.id, true));
        no.append(b);
        fluxo.append(no);
      });
      const ultima = el('div', 'liga');
      const meioF = el('span', 'liga-meio');
      meioF.append(el('span', 'liga-rotulo', ''), seta());
      ultima.append(el('span', 'marco vazio'), meioF);
      fluxo.append(ultima, ponta('ev-fim'));
      corpo.append(fluxo);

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

  function montarPainel(ev, per) {
    const p = document.getElementById('painel');
    p.textContent = '';
    const pos = ordem.indexOf(ev.id);
    const tipo = dados.tipos[ev.tipo] || { nome: '', cor: '#b49b53' };

    const barra = el('div', 'p-barra');
    const ant = el('button', 'p-nav', '← Anterior');
    ant.type = 'button';
    ant.disabled = pos <= 0;
    ant.addEventListener('click', () => mover(-1));
    const prox = el('button', 'p-nav', 'Próximo →');
    prox.type = 'button';
    prox.disabled = pos >= ordem.length - 1;
    prox.addEventListener('click', () => mover(1));
    const cont = el('span', 'p-contador', (pos + 1) + ' de ' + ordem.length);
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

    if (!temFonte(ev)) p.append(el('p', 'aviso', 'Lacuna: nenhuma fonte de referência localizada ainda para este evento.'));

    const sResumo = secao('Resumo', icones.book);
    sResumo.append(el('p', 'p-resumo', ev.resumo));
    p.append(sResumo);

    const sMundo = secao('No mundo, em datas próximas', icones.globe);
    const ul = el('ul');
    ev.mundo.forEach((m) => ul.append(el('li', null, m)));
    sMundo.append(ul);
    const semData = ev.mundo.every((m) => /^Sem correspondência/.test(m));
    if (!semData && !(ev.referenciasMundo || []).length) sMundo.append(el('p', 'p-notas', 'Fonte destes eventos do mundo: a localizar.'));
    p.append(sMundo);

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
    const pos = ordem.indexOf(atual) + delta;
    if (pos < 0 || pos >= ordem.length) return;
    selecionar(ordem[pos], false, true);
    const caixa = document.querySelector('.caixa[data-id="' + CSS.escape(ordem[pos]) + '"]');
    if (caixa && !celular.matches) {
      const r = caixa.getBoundingClientRect();
      const nav = document.querySelector('.periodos').offsetHeight;
      if (r.top < nav || r.bottom > window.innerHeight - 80) window.scrollTo({ top: r.top + window.scrollY - nav - 60, behavior: 'smooth' });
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
    document.getElementById('ir-revisao').addEventListener('click', () => { document.getElementById('revisao').open = true; });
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
    montarDiagrama();
    montarNav();
    montarRevisao();
    montarImpressao();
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
