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
    s.setAttribute('viewBox', '0 0 30 12');
    s.setAttribute('class', 'seta');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<path d="M 2 6 L 22 6" stroke="#024726" stroke-width="2" fill="none"></path><path d="M 21 1 L 29 6 L 21 11 Z" fill="#024726"></path>';
    return s;
  };

  let dados, icones, indice = new Map(), atual = null;

  const revisado = (ev) => ITENS.every(([k]) => ev.revisao[k] === 'revisado');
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
      li.append(a);
    } else {
      li.append(el('em', null, '(link a definir)'));
    }
    return li;
  };

  function montarDiagrama() {
    const raiz = document.getElementById('diagrama');
    raiz.textContent = '';
    dados.periodos.forEach((per) => {
      const raia = el('div', 'raia');
      raia.id = per.id;
      const cab = el('div', 'raia-cab');
      cab.append(el('span', 'raia-num', per.numero), el('span', 'raia-curto', per.curto));
      const corpo = el('div', 'raia-corpo');
      corpo.append(el('p', 'raia-nome', per.titulo));
      const fluxo = el('div', 'fluxo');
      fluxo.append(el('span', 'ev-inicio'));
      per.eventos.forEach((ev) => {
        fluxo.append(seta());
        const b = el('button', 'caixa' + (temFonte(ev) ? '' : ' lacuna'));
        b.type = 'button';
        b.dataset.id = ev.id;
        b.setAttribute('aria-pressed', 'false');
        const topo = el('span', 'caixa-topo');
        topo.append(icone(icones[ev.icone], 24), el('span', 'caixa-data', ev.data));
        b.append(topo, el('span', 'caixa-titulo', ev.titulo));
        if (ev.ascensaoIgrejaRomana) b.append(el('span', 'etq-asc', 'Ascensão da Igreja Romana'));
        const ok = revisado(ev);
        b.append(el('span', 'status' + (ok ? ' ok' : ''), ok ? 'Revisado' : 'Não revisado'));
        b.addEventListener('click', () => selecionar(ev.id, true));
        fluxo.append(b);
      });
      fluxo.append(seta(), el('span', 'ev-fim'));
      corpo.append(fluxo);
      raia.append(cab, corpo);
      raiz.append(raia);
    });
  }

  function montarPainel(ev, per) {
    const p = document.getElementById('painel');
    p.textContent = '';
    p.append(el('p', 'p-periodo', 'Período ' + per.numero + ' · ' + per.titulo));
    const data = el('p', 'p-data');
    data.append(icone(icones[ev.icone], 28), document.createTextNode(ev.data));
    p.append(data, el('h2', null, ev.titulo));
    const ok = revisado(ev);
    p.append(el('p', 'selo' + (ok ? ' ok' : ''), ok ? 'Revisado' : 'Não revisado'));
    if (!temFonte(ev)) p.append(el('p', 'aviso', 'Lacuna: nenhuma fonte de referência localizada ainda para este evento.'));
    p.append(el('p', 'p-resumo', ev.resumo));

    const h3m = el('h3');
    h3m.append(icone(icones.globe, 20), document.createTextNode('No mundo, em datas próximas'));
    const ul = el('ul');
    ev.mundo.forEach((m) => ul.append(el('li', null, m)));
    p.append(h3m, ul);
    const semData = ev.mundo.every((m) => /^Sem correspondência/.test(m));
    if (!semData && !(ev.referenciasMundo || []).length) p.append(el('p', 'p-notas', 'Fonte destes eventos do mundo: a localizar.'));

    p.append(el('h3', null, 'Referências'));
    const ol = el('ol', 'p-refs');
    ev.referencias.concat(ev.referenciasMundo || []).forEach((r) => ol.append(itemReferencia(r)));
    if (!ol.children.length) ol.append(el('li', null, 'Fonte a localizar.'));
    p.append(ol);

    p.append(el('h3', null, 'Lista de revisão deste evento'));
    const rev = el('ul', 'p-rev');
    ITENS.forEach(([k, nome]) => {
      const li = el('li');
      const st = ev.revisao[k];
      const s = el('span', 'status' + (st === 'revisado' ? ' ok' : ''), ROTULO[st] || st);
      s.style.marginTop = '0';
      li.append(el('span', null, nome), s);
      rev.append(li);
    });
    p.append(rev);
    if (ev.notasRevisao) p.append(el('p', 'p-notas', ev.notasRevisao));
  }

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

  function selecionar(id, rolar) {
    const achado = indice.get(id);
    if (!achado) return;
    atual = id;
    document.querySelectorAll('.caixa').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === id)));
    montarPainel(achado.ev, achado.per);
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    const caixa = document.querySelector('.caixa[data-id="' + CSS.escape(id) + '"]');
    const corpo = caixa && caixa.closest('.raia-corpo');
    if (corpo) corpo.scrollLeft = Math.max(0, caixa.offsetLeft - corpo.clientWidth / 2 + caixa.offsetWidth / 2);
    if (rolar) {
      const painel = document.getElementById('painel');
      const diag = document.getElementById('diagrama');
      if (painel.offsetTop > diag.offsetTop + 40) painel.scrollIntoView({ block: 'start' });
      painel.focus({ preventScroll: true });
    }
  }

  function ajustarRodape() {
    const r = document.querySelector('.rodape');
    document.body.style.setProperty('--rodape', (r.offsetHeight + 16) + 'px');
  }

  async function iniciar() {
    ajustarRodape();
    window.addEventListener('resize', ajustarRodape);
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
    dados.periodos.forEach((per) => per.eventos.forEach((ev) => indice.set(ev.id, { ev, per })));
    montarDiagrama();
    montarRevisao();
    const inicial = decodeURIComponent(location.hash.slice(1));
    selecionar(indice.has(inicial) ? inicial : dados.periodos[0].eventos[0].id, false);
    window.addEventListener('hashchange', () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id !== atual && indice.has(id)) selecionar(id, true);
    });
  }

  iniciar();
}
