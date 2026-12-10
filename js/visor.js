/* Visor catastral Ometal. MapLibre GL JS 4.7.1. Estructura y estilo del visor del paso Las Leñas.
   Parámetros: ?nc=0100-10 · ?tema=vuln · ?paso=1 · ?tiempo=1 · ?sim=1 · ?agua=1 · ?tresd=1 */
'use strict';
(async function () {
  const BASE = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  const aviso = (h) => { const a = document.getElementById('aviso-carga'); a.innerHTML = h; a.hidden = false; };
  if (location.protocol === 'file:') {
    aviso('<h2>Así no se abre</h2><p>Abierto como archivo, el navegador no deja leer los datos. Usá <b>ABRIR_VISOR.bat</b>, en esta misma carpeta.</p>');
    return;
  }
  const leer = (n) => fetch(`${BASE}datos/capas/${n}.geojson`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); });
  const T = window.TX, F = window.FICHA, nf = F.nf;
  const D = {};
  try { await Promise.all(T.capas.filter((c) => c.archivo).map(async (c) => { D[c.id] = await leer(c.archivo); })); } catch (e) {
    aviso(`<h2>Faltan datos del visor</h2><p>No se pudo leer ${e.message}. Revisá que la carpeta <b>datos</b> esté junto a index.html.</p>`);
    return;
  }
  if (document.readyState === 'loading') await new Promise((r) => { document.addEventListener('DOMContentLoaded', r, { once: true }); });  // que ya estén los demás módulos
  const el = (id) => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const PAR = D.parcelas.features;
  PAR.forEach((f, i) => { f.id = i + 1; f.properties.CORTA = F.corta(f.properties); });
  const porNC = new Map(PAR.map((f) => [f.properties.Nomenclatu, f]));
  const movil = () => window.innerWidth <= 760;

  // ---------------------------------------------------------------- temas
  const TEMAS = [
    { id: 'coincide', titulo: 'Registro frente a realidad', campo: 'COINCIDE', nota: '127 de 138 coinciden (92 %). La imagen detecta; la mensura determina.',
      cats: [['SI', '#A5D6A7', 'Coincide'], ['PARCIAL', '#FFB300', 'Coincide en parte'], ['NO', '#D32F2F', 'No coincide']] },
    { id: 'vuln', titulo: 'Vulnerabilidad sísmica', campo: 'VULN_SISMICA', nota: '44 de 104 construcciones (42 %) tienen vulnerabilidad media o alta.',
      cats: [['Alta', '#B71C1C', 'Alta: obra en curso'], ['Media', '#FB8C00', 'Media: existía en 2010 o sin registrar'], ['Baja', '#81C784', 'Baja: posterior a 2010 y registrada'], ['Sin exposición', '#ECECEC', 'Sin edificación habitable']] },
    { id: 'uso', titulo: 'Uso determinado', campo: 'USO_DETERMINADO', nota: 'Determinado con imagen y Street View, y comparado con la Ordenanza 12.998.',
      cats: [['Residencial unifamiliar', '#F6C667', 'Residencial unifamiliar'], ['Residencial en propiedad horizontal', '#D9793A', 'Residencial en propiedad horizontal'], ['Lote urbano vacante', '#ECECEC', 'Lote urbano vacante'],
        ['Remanente en proceso de loteo', '#90CAF9', 'Remanente en proceso de loteo'], ['Rural sin cultivo (con derecho de riego)', '#4CAF50', 'Rural sin cultivo, con riego'], ['Obra en curso', '#D32F2F', 'Obra en curso'], ['Nave / depósito', '#7E57C2', 'Nave o depósito']] },
    { id: 'valor', titulo: 'Valor fiscal por m² (clases)', campo: 'VM2_C', nota: 'Avalúo total dividido por la superficie gráfica, en cinco clases. No se publica el monto de cada parcela. No es valor de mercado.',
      cats: [[1, '#F3E5F5', 'menos de $ 9.000'], [2, '#CE93D8', '$ 9.000 a 30.000'], [3, '#AB47BC', '$ 30.000 a 45.000'], [4, '#7B1FA2', '$ 45.000 a 60.000'], [5, '#4A148C', '$ 60.000 o más']] },
    { id: 'manzana', titulo: 'Manzana', campo: 'NC_MZ', nota: 'Cada manzana agrupa las parcelas con el mismo cuarto grupo de la nomenclatura.',
      cats: [['0081', '#5C9BD5', '0081'], ['0092', '#F2A65A', '0092'], ['0093', '#8CC084', '0093'], ['0100', '#B784C9', '0100'], ['0101', '#E57373', '0101'], ['1400', '#C5B358', '1400 (posicional, 17-99)'], ['8436', '#4DB6AC', '8436 (por coordenadas)']] },
    { id: 'ide', titulo: 'Padrón frente a la IDE', campo: 'CRUCE_IDE', nota: 'Cruce por nomenclatura con las cubiertas de la IDE Mendoza, consultadas el 10/12/2026.',
      cats: [['La IDE la ve construida; el padrón, con mejoras en $ 0', '#D32F2F', 'La IDE la ve construida; el padrón, en $ 0'], ['Construida u obra en curso; ni la IDE ni el padrón la muestran con su nomenclatura', '#7E57C2', 'Construida u obra; no figura en ninguna'],
        ['La IDE y el padrón la ven construida; en la imagen actual no hay edificación', '#FFB300', 'Figura en las dos; hoy no hay edificación'], ['Construida en las tres fuentes', '#C8E6C9', 'Construida según todas las fuentes'], ['Sin construcción', '#ECECEC', 'Sin construcción']] },
    { id: 'subarea', titulo: 'Sub-área de la ordenanza (IDE)', campo: 'IDE_SUBAREA', nota: 'Dato que el informe no tenía. Publicado por la IDE Mendoza, consultado el 10/12/2026.',
      cats: [['Urbano consolidado', '#EF9A9A', 'Urbano consolidado (mínimo 200 m²)'], ['Urbano no consolidado', '#9FA8DA', 'Urbano no consolidado (mínimo 300 m²)'], ['Sin información en la IDE', '#BDBDBD', 'Sin información']] },
  ];
  const expr = (t) => (t.cats ? ['match', typeof t.cats[0][0] === 'number' ? ['to-number', ['get', t.campo], 0] : ['coalesce', ['get', t.campo], ''], ...t.cats.flatMap(([v, c]) => [v, c]), '#BDBDBD']
    : ['case', ['==', ['typeof', ['get', t.campo]], 'number'], ['step', ['to-number', ['get', t.campo], 0], t.colores[0], ...t.cortes.slice(1).flatMap((c, i) => [c, t.colores[i + 1]])], '#BDBDBD']);

  // ---------------------------------------------------------------- mapa
  const IMG = 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const WB = (r) => `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${r}/{z}/{y}/{x}`;
  const BASES = [['esri', 'Imagen satelital (Esri)'], ['argenmap', 'Argenmap (IGN)'], ['ninguna', 'Sin fondo']];
  const style = { version: 8, glyphs: `${BASE}datos/glifos/{fontstack}/{range}.pbf`,
    sources: {
      esri: { type: 'raster', tiles: [IMG], tileSize: 256, maxzoom: 17, attribution: 'Imagen: Esri, Maxar/Vantor, Earthstar Geographics y la comunidad de usuarios SIG' },
      argenmap: { type: 'raster', tiles: ['https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/capabaseargenmap@EPSG%3A3857@png/{z}/{x}/{y}.png'], scheme: 'tms', tileSize: 256, maxzoom: 18,
        attribution: '<a href="https://www.ign.gob.ar/AreaServicios/Argenmap/IntroduccionV2" target="_blank" rel="noopener">Instituto Geográfico Nacional</a> + OpenStreetMap' },
      wayback: { type: 'raster', tiles: [WB(T.tiempo[0][1])], tileSize: 256, maxzoom: 17, attribution: 'Esri World Imagery Wayback (Maxar/Vantor)' },
      parcelas: { type: 'geojson', data: D.parcelas } },
    layers: [
      { id: 'fondo', type: 'background', paint: { 'background-color': '#F3F1EC' } },
      { id: 'b-argenmap', type: 'raster', source: 'argenmap', layout: { visibility: 'none' } },
      { id: 'b-esri', type: 'raster', source: 'esri' },
      { id: 'b-wayback', type: 'raster', source: 'wayback', layout: { visibility: 'none' } }] };
  const SUB = { parcelas: ['par-relleno', 'par-borde'], etiquetas: ['par-nc'] };
  const bajo = [], sobre = [];
  const vis = (c) => ({ visibility: c.on ? 'visible' : 'none' });
  T.capas.filter((c) => c.tipo).forEach((c) => {
    style.sources['c-' + c.id] = { type: 'geojson', data: D[c.id] };
    const b = { source: 'c-' + c.id, layout: vis(c) }, id = 'l-' + c.id;
    SUB[c.id] = [id];
    if (c.tipo === 'fill') {
      SUB[c.id].push(id + '-b');
      (c.id === 'cuenca' ? bajo : sobre).push({ ...b, id, type: 'fill', paint: { 'fill-color': c.color, 'fill-opacity': c.id === 'cuenca' ? 0.25 : 0.4 } },
        { ...b, id: id + '-b', type: 'line', paint: { 'line-color': c.color, 'line-width': 1.6 } });
    } else if (c.tipo === 'circle') {
      sobre.push({ ...b, id, type: 'circle', paint: { 'circle-radius': 5, 'circle-color': c.color, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
    } else {
      const w = { manzanas: 2, zona: 3, limite_urbano: 5, riego_dgi: 3.5, canales_osm: 2.5, lineas_mt: 2.5, calles: 2, radios: 1.6 }[c.id];
      const l = { ...b, id, type: 'line', layout: { ...vis(c), 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': c.color, 'line-width': w } };
      const guion = { zona: [3, 1.5], limite_urbano: [2, 1], lineas_mt: [1.5, 1] }[c.id];
      if (guion) l.paint['line-dasharray'] = guion;
      (c.id === 'radios' ? bajo : sobre).push(l);
    }
  });
  const TEMA0 = TEMAS.find((t) => t.id === q.get('tema')) || TEMAS[0];
  const ninguna = ['in', ['get', 'Nomenclatu'], ['literal', []]];
  style.layers.push(...bajo,
    { id: 'par-relleno', type: 'fill', source: 'parcelas', paint: { 'fill-color': expr(TEMA0), 'fill-opacity': 0.62 } },
    { id: 'par-borde', type: 'line', source: 'parcelas', paint: { 'line-color': '#1F1F1E', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.3, 18, 1.2] } },
    ...sobre,
    { id: 'par-marca', type: 'line', source: 'parcelas', filter: ninguna, paint: { 'line-color': '#FFEB3B', 'line-width': 4 } },
    { id: 'par-marca-2', type: 'line', source: 'parcelas', filter: ninguna, paint: { 'line-color': '#B71C1C', 'line-width': 1.6 } },
    { id: 'par-sel', type: 'line', source: 'parcelas', filter: ninguna, paint: { 'line-color': '#00E5FF', 'line-width': 4 } },
    { id: 'par-3d', type: 'fill-extrusion', source: 'parcelas', layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': expr(TEMA0), 'fill-extrusion-height': 0, 'fill-extrusion-opacity': 0.9 } },
    { id: 'par-nc', type: 'symbol', source: 'parcelas', minzoom: 16.4, paint: { 'text-color': '#1F1F1E', 'text-halo-color': '#fff', 'text-halo-width': 1.6 },
      layout: { visibility: 'none', 'text-field': ['get', 'NC_FORMATO'], 'text-font': ['Open Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 16.4, 8, 19, 13], 'text-max-width': 8, 'text-padding': 1, 'text-allow-overlap': ['step', ['zoom'], false, 18, true] } },
    { id: 'mz-rot', type: 'symbol', source: 'c-manzanas', maxzoom: 17.2, layout: { 'text-field': ['get', 'NC_MZ'], 'text-font': ['Open Sans Bold'], 'text-size': 15 }, paint: { 'text-color': '#2B0A36', 'text-halo-color': '#fff', 'text-halo-width': 2 } });
  SUB.manzanas.push('mz-rot');

  const caja = (fs) => {
    const b = new maplibregl.LngLatBounds();
    const r = (c) => { if (typeof c[0] === 'number') b.extend(c); else c.forEach(r); };
    fs.forEach((f) => r(f.geometry.coordinates));
    return b;
  };
  const ZONA = caja(D.zona.features);
  const mapa = new maplibregl.Map({ container: 'mapa', style, bounds: ZONA, fitBoundsOptions: { padding: 30 }, maxZoom: 20, maxPitch: 70, attributionControl: false });
  mapa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 140 }), 'bottom-left');
  mapa.addControl(new maplibregl.AttributionControl({ compact: movil(), customAttribution: 'Datos: ATM, IDE Mendoza, Irrigación, INDEC, Copernicus y © colaboradores de OpenStreetMap; elaboración propia' }), 'bottom-right');

  let avisado = false;
  const avisoRed = () => { if (avisado) return; avisado = true; el('bases').insertAdjacentHTML('beforebegin', '<p class="aviso">Sin conexión con el servidor de imágenes. Las parcelas, las fichas y las consultas funcionan igual.</p>'); };
  // al cambiar de imagen se cancelan teselas pedidas: no es un error
  mapa.on('error', (e) => { const m = `${e.error && (e.error.name + e.error.message)}`; if (/failed to fetch/i.test(m)) avisoRed(); else if (!/abort/i.test(m)) console.error(e.error); });

  const V = { mapa, T, D, PAR, porNC, nf, q, ZONA, caja, WB, movil };

  // ---------------------------------------------------------------- bases, capas y tema
  el('bases').innerHTML = BASES.map(([id, t], i) => `<label><input type="radio" name="base" value="${id}"${i ? '' : ' checked'}> ${t}</label>`).join('');
  el('bases').addEventListener('change', (e) => ['esri', 'argenmap'].forEach((b) => mapa.setLayoutProperty('b-' + b, 'visibility', b === e.target.value ? 'visible' : 'none')));

  const muestra = (c) => {
    if (c.id === 'parcelas') return '<span class="muestra" style="background:linear-gradient(90deg,#A5D6A7,#FFB300,#D32F2F)"></span>';
    if (c.virtual) return '<span class="muestra" style="font:bold 10px Arial;line-height:14px">N.C.</span>';
    return c.tipo === 'line' ? `<span class="linea" style="border-color:${c.color}"></span>` : `<span class="muestra" style="background:${c.color};opacity:.75"></span>`;
  };
  el('capas').innerHTML = T.capas.map((c) => `<label class="capa" data-id="${c.id}"><input type="checkbox"${c.fija || c.on ? ' checked' : ''}>${muestra(c)}<span class="nombre">${c.titulo}</span></label>`).join('');
  V.mostrar = (id, si) => {
    SUB[id].forEach((l) => mapa.setLayoutProperty(l, 'visibility', si ? 'visible' : 'none'));
    const i = el('capas').querySelector(`[data-id="${id}"] input`);
    if (i) i.checked = si;
  };
  V.visible = (id) => mapa.getLayoutProperty(SUB[id][0], 'visibility') !== 'none';
  el('capas').addEventListener('change', (e) => {
    const id = e.target.closest('.capa').dataset.id;
    V.mostrar(id, e.target.checked);
    if (id === 'etiquetas' && e.target.checked && mapa.getZoom() < 17) mapa.easeTo({ zoom: 18 });
  });

  let tema = TEMA0;
  V.tema = () => tema.id;
  V.color = (e) => { mapa.setPaintProperty('par-relleno', 'fill-color', e); mapa.setPaintProperty('par-3d', 'fill-extrusion-color', e); };
  el('temas').innerHTML = TEMAS.map((t) => `<label><input type="radio" name="tema" value="${t.id}"${t === tema ? ' checked' : ''}> ${t.titulo}</label>`).join('');
  function leyenda(t) {
    const cuenta = (fn) => PAR.filter((f) => fn(f.properties[t.campo])).length;
    let filas;
    if (t.cats) filas = t.cats.map(([v, c, n]) => [c, n, cuenta((x) => x === v)]);
    else {
      filas = t.colores.map((c, i) => {
        const a = t.cortes[i], b = t.cortes[i + 1];
        const n = !b ? `$ ${nf(a)} o más` : a ? `$ ${nf(a)} a ${nf(b)}` : `menos de $ ${nf(b)}`;
        return [c, n, cuenta((x) => x != null && x >= a && (!b || x < b))];
      });
      filas.push(['#BDBDBD', 'Sin dato', cuenta((x) => x == null)]);
    }
    el('leyenda').innerHTML = filas.map(([c, n, k]) => `<div class="fila"><span class="c" style="background:${c}"></span><span>${n}</span><span class="n">${k}</span></div>`).join('') + `<p>${t.nota}</p>`;
  }
  V.ponerTema = (id) => {
    tema = TEMAS.find((t) => t.id === id) || tema;
    V.color(expr(tema));
    leyenda(tema);
    el('temas').querySelector(`input[value="${tema.id}"]`).checked = true;
  };
  leyenda(tema);
  el('temas').addEventListener('change', (e) => { const id = e.target.value; V.cerrarSim(); V.ponerTema(id); });

  // ---------------------------------------------------------------- selección, ficha y búsqueda
  const ficha = el('ficha');
  let actual = null;
  const filtro = (ncs) => ['in', ['get', 'Nomenclatu'], ['literal', ncs]];
  V.marcar = (ncs) => ['par-marca', 'par-marca-2'].forEach((l) => mapa.setFilter(l, filtro(ncs)));
  V.relleno = () => (movil() ? { top: 30, left: 20, right: 20, bottom: Math.round(window.innerHeight * 0.45) } : { top: 50, bottom: 50, left: 60, right: 60 });
  V.abrir = (f, volar) => {
    actual = f;
    mapa.setFilter('par-sel', filtro([f.properties.Nomenclatu]));
    const estaba = !ficha.hidden;
    ficha.hidden = false;
    ficha.innerHTML = F.html(f.properties);
    ficha.scrollTop = 0;
    if (!estaba) mapa.resize();
    if (volar) mapa.fitBounds(caja([f]), { padding: V.relleno(), maxZoom: 18.4, duration: 900 });
  };
  V.cerrarFicha = () => {
    if (ficha.hidden) return;
    ficha.hidden = true;
    actual = null;
    mapa.setFilter('par-sel', filtro([]));
    mapa.resize();
  };
  ficha.addEventListener('click', (e) => {
    const t = e.target.closest('[data-a],[data-v],[data-g]');
    if (!t) return;
    if (t.dataset.a === 'cerrar') V.cerrarFicha();
    else if (t.dataset.v) { const y = ficha.scrollTop; F.poner(t.dataset.v); ficha.innerHTML = F.html(actual.properties); ficha.scrollTop = y; } else ficha.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('activo', x.dataset.g === t.dataset.g));
  });
  const GLOBO = {
    riego_dgi: (x) => `<h4>${x.cauce || 'Cauce'}</h4><table><tr><td>código de cauce</td><td>${x.codcau}</td></tr><tr><td>categoría</td><td>${x.categoria}</td></tr><tr><td>inspección</td><td>${x.inspeccion}</td></tr><tr><td>material</td><td>${x.material}</td></tr></table><p class="fuente">Irrigación, por IDE Mendoza (10/12/2026)</p>`,
    canales_osm: (x) => `<h4>${x.waterway === 'drain' ? 'Desagüe' : 'Canal'}</h4><p>Sin nombre ni código de cauce: es un objeto territorial, no legal.</p><p class="fuente">OpenStreetMap</p>`,
    lineas_mt: (x) => `<h4>Línea de media tensión</h4><p>${x.tension_kv} kV. La capa no trae la franja de servidumbre.</p><p class="fuente">EDEMSA, por IDE Mendoza (10/12/2026)</p>`,
    equipamiento: (x) => `<h4>${x.nombre || x.categoria}</h4><p>${x.categoria}, a ${nf(x.dist_recta_m)} m en línea recta.</p><p class="fuente">OpenStreetMap</p>`,
  };
  mapa.on('click', (e) => {
    const p = e.point;
    const extra = Object.keys(GLOBO).filter(V.visible).map((c) => 'l-' + c);
    const cerca = extra.length ? mapa.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers: extra })[0] : null;
    if (cerca) {
      new maplibregl.Popup({ maxWidth: '300px' }).setLngLat(e.lngLat).setHTML(`<div class="ficha">${GLOBO[cerca.layer.id.slice(2)](cerca.properties)}</div>`).addTo(mapa);
      return;
    }
    const capas = ['par-3d', 'par-relleno'].filter((l) => mapa.getLayoutProperty(l, 'visibility') !== 'none');
    const f = capas.length ? mapa.queryRenderedFeatures(p, { layers: capas })[0] : null;
    if (f) V.abrir(porNC.get(f.properties.Nomenclatu), false);
  });
  mapa.on('mousemove', 'par-relleno', () => { mapa.getCanvas().style.cursor = 'pointer'; });
  mapa.on('mouseleave', 'par-relleno', () => { mapa.getCanvas().style.cursor = ''; });
  V.buscar = (txt) => {
    const s = txt.trim(), dig = s.replace(/\D/g, '');
    if (dig.length === 21) return porNC.get(dig);
    const m = s.match(/^(\d{2,4})\s*[-/ ]\s*(\d{1,6})$/);
    if (m) return PAR.find((f) => f.properties.NC_MZ === m[1].padStart(4, '0') && f.properties.PAR_NUM === Number(m[2]));
    return undefined;
  };
  el('buscar').addEventListener('submit', (e) => {
    e.preventDefault();
    const i = el('nc'), f = V.buscar(i.value);
    i.classList.toggle('mal', !f);
    i.title = f ? '' : 'No está entre las 138 parcelas. Probá con 0100-10 o con los 21 dígitos.';
    if (f) { cerrarMenu(); V.abrir(f, true); } else i.focus();
  });

  // ---------------------------------------------------------------- consultas
  const ed = (p) => ['Edificada', 'En construcción'].includes(p.ESTADO_REAL);
  V.BALDIO_EDIF = PAR.filter((f) => f.properties.USO_REG === 'Baldío' && ed(f.properties)).map((f) => f.properties.Nomenclatu);
  const CONS = [
    { t: 'La IDE la ve construida y el padrón, en $ 0', f: (p) => p.CRUCE_IDE.startsWith('La IDE la ve'), tema: 'ide', n: 'Dos casas con cubierta publicada por la provincia que el padrón sigue valuando solo como terreno.' },
    { t: 'Construida o en obra, con mejoras en $ 0', f: (p) => ed(p) && p.MEJ_C === 0, tema: 'coincide', n: 'Tres construcciones terminadas y una obra en curso (0092-2).' },
    { t: 'Vulnerabilidad media o alta', f: (p) => ['Media', 'Alta'].includes(p.VULN_SISMICA), tema: 'vuln', n: 'El 42 % de las 104 construcciones. Se concentra en las manzanas 0093 y 0081.' },
    { t: 'Diferencias entre registro y realidad', f: (p) => p.COINCIDE !== 'SI', tema: 'coincide', n: '11 de 138 parcelas: 9 no coinciden y 2 coinciden en parte.' },
    { t: 'Con derecho de riego', f: (p) => !!p.RIEGO_CAUCE, tema: 'uso', n: 'Una sola: la parcela rural que quedó dentro del Área Urbana.' },
  ].map((c) => ({ ...c, r: PAR.filter((x) => c.f(x.properties)) }));
  el('consultas').innerHTML = CONS.map((c, i) => `<button data-i="${i}"><span>${c.t}</span><b>${c.r.length}</b></button>`).join('');
  V.limpiarConsulta = () => {
    el('consultas').querySelectorAll('button').forEach((b) => b.classList.remove('activo'));
    el('resultado').innerHTML = '';
    V.marcar([]);
  };
  V.consultar = (i, quieto) => {
    const c = CONS[i];
    V.cerrarSim();
    V.limpiarConsulta();
    V.ponerTema(c.tema);
    V.marcar(c.r.map((f) => f.properties.Nomenclatu));
    el('consultas').children[i].classList.add('activo');
    el('resultado').innerHTML = `<p>${c.n}</p><div class="lista">${c.r.map((f) => `<button data-nc="${f.properties.Nomenclatu}">${f.properties.CORTA}</button>`).join('')}</div>`;
    if (!quieto) mapa.fitBounds(caja(c.r), { padding: V.relleno(), maxZoom: 17.6, duration: 900 });
  };
  el('consultas').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('activo')) V.limpiarConsulta(); else V.consultar(Number(b.dataset.i));
  });
  el('resultado').addEventListener('click', (e) => { if (e.target.dataset.nc) V.abrir(porNC.get(e.target.dataset.nc), true); });

  // ---------------------------------------------------------------- ventanas
  const modal = el('modal');
  const abrirModal = (h) => { cerrarMenu(); el('m-contenido').innerHTML = h; modal.hidden = false; modal.querySelector('.caja').scrollTop = 0; };
  el('m-cerrar').onclick = () => { modal.hidden = true; };
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });
  const enlace = (u, t) => (u ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : t);
  const dl = (l, c = '') => `<dl class="${c}">${l.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('')}</dl>`;
  el('b-nosesabe').onclick = () => abrirModal(`<h2>Lo que no se sabe</h2><p>La autocrítica del trabajo: qué falta y qué cambia por eso.</p>${dl(T.noSeSabe)}`);
  el('b-como').onclick = () => abrirModal('<h2>Cómo se hizo</h2>' + T.como.map(([t, d]) => `<h3>${t}</h3><p>${d}</p>`).join('') +
    '<h2 style="margin-top:22px">Metadatos de cada capa</h2><p>Quién la hizo, de cuándo es, en qué sistema está, cómo se une a la parcela y qué le falta.</p>' +
    '<div class="tabla"><table><tr><th>Capa</th><th>Fuente</th><th>Fecha</th><th>Sistema de referencia</th><th>Cómo se une</th><th>Qué falta</th></tr>' +
    T.capas.filter((c) => c.org).map((c) => `<tr><td><b>${c.titulo}</b></td><td>${enlace(c.url, c.org)}</td><td>${c.fecha}</td><td>${c.src}</td><td>${c.clave}</td><td>${c.falta}</td></tr>`).join('') +
    T.otrosMeta.map(([t, o, u, f, k, x]) => `<tr><td><b>${t}</b></td><td>${enlace(u, o)}</td><td>${f}</td><td>EPSG:3857 en el servicio</td><td>${k}</td><td>${x}</td></tr>`).join('') + '</table></div>');
  el('b-descargas').onclick = () => abrirModal('<h2>Descargas</h2><p>Las capas del visor en GeoJSON (WGS 84). Las parcelas no llevan titulares, matrícula, folio, asiento, padrones, número de puerta ni montos de avalúo.</p>' +
    '<div class="tabla"><table><tr><th>Capa</th><th>Elementos</th><th>Fuente</th><th>Uso</th><th></th></tr>' +
    T.capas.filter((c) => c.archivo).map((c) => `<tr><td>${c.titulo}</td><td>${c.n}</td><td>${c.org}</td><td>${c.lic}</td><td><a href="datos/capas/${c.archivo}.geojson" download>GeoJSON</a></td></tr>`).join('') +
    '</table></div><p>Las imágenes satelitales se ven en línea desde Esri y el IGN. No se guardan ni se descargan desde acá.</p>');
  el('b-informe').onclick = () => abrirModal(T.informe);
  el('b-acerca').onclick = () => abrirModal(`<h2>Acerca de</h2><p>${T.acerca}</p><p>Autor: Luca Valentín Moschella. Visor hecho con MapLibre GL JS (licencia BSD de 3 cláusulas) y la tipografía Open Sans (licencia Apache 2.0).</p><p>No es cartografía oficial. Para cualquier trámite vale el certificado catastral de ATM.</p>`);
  el('b-ayuda').onclick = () => abrirModal(`<h2>Cómo usar el visor</h2><ul class="ayuda-herr">${T.ayuda.map(([t, d]) => `<li><b>${t}:</b> ${d}</li>`).join('')}</ul><h3>Glosario</h3>${dl(T.glosario, 'glosario')}`);

  // ---------------------------------------------------------------- panel y menú
  const nav = document.querySelector('#cabecera nav'), panel = el('panel');
  function cerrarMenu() { nav.classList.remove('abierto'); }
  el('b-menu').onclick = () => nav.classList.toggle('abierto');
  const ponerPanel = (si) => { panel.classList.toggle('oculto', !si); el('b-panel').classList.toggle('activo', si); mapa.resize(); };
  el('b-panel').onclick = () => { ponerPanel(panel.classList.contains('oculto')); cerrarMenu(); };
  el('panel-cerrar').onclick = () => ponerPanel(false);
  if (movil()) ponerPanel(false);
  // una sola tarjeta abierta por vez
  const tarjetas = {};
  V.cerrarSim = () => {};
  V.registrar = (id, cerrar) => { tarjetas[id] = cerrar; };
  V.soloYo = (id) => {
    cerrarMenu();
    if (movil()) { ponerPanel(false); V.cerrarFicha(); }
    Object.entries(tarjetas).forEach(([k, c]) => { if (k !== id) c(); });
  };
  // encuadre que deja libre el lugar de la tarjeta
  V.margen = (t) => (movil() ? { top: 20, left: 15, right: 15, bottom: Math.min(t.offsetHeight + 40, mapa.getContainer().clientHeight * 0.6) }
    : { top: 40, bottom: 40, left: Math.min(t.offsetWidth + 30, mapa.getContainer().clientWidth * 0.55), right: 40 });

  // 'style.load' y no 'load': sin internet las imágenes de fondo fallan y 'load' no llega nunca
  mapa.once('style.load', () => {
    window.visor = V;
    window.dispatchEvent(new CustomEvent('visor:listo', { detail: V }));
    const f = q.get('nc') && V.buscar(q.get('nc'));
    if (f) V.abrir(f, true);
  });
})();
