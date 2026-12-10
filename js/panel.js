/* Panel San Rafael: simulador exploratorio por distrito, sección, radio y parcela.
   El cálculo es el mismo que el de la preparación de datos (calc2.py, función riesgo): media ponderada de cada factor, producto, resta de la capacidad y normalización.
   Parámetros: ?nivel=distrito|sec|radio|parcela · ?vista=riesgo|pnr|ivs|serv|valor|equidad|rob · ?esc=base|agro|urbano · ?tresd=1 · ?id= */
'use strict';
(async function () {
  const T = window.PT, el = (i) => document.getElementById(i), q = new URLSearchParams(location.search), movil = () => window.innerWidth <= 760;
  const aviso = (h) => { el('aviso-carga').innerHTML = h; el('aviso-carga').hidden = false; };
  if (location.protocol === 'file:') { aviso('<h2>Así no se abre</h2><p>Usá <b>ABRIR_VISOR.bat</b> y entrá al panel desde el botón «Panel San Rafael».</p>'); return; }
  const BASE = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  const leer = (n) => fetch(`${BASE}datos/panel/${n}`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); });
  let J, COD; const GEO = {}, CTX = {};
  try {
    J = await leer('panel.json');
    COD = await leer('codigos.json');
    await Promise.all(['distrito', 'sec', 'radio'].map(async (k) => { GEO[k] = await leer(k + '.geojson'); }));
    await Promise.all(['respuesta', 'incendios', 'cauces', 'alta_tension', 'zona_sismica'].map(async (k) => { CTX[k] = await leer(k + '.geojson'); }));
  } catch (e) { aviso(`<h2>Faltan datos del panel</h2><p>No se pudo leer ${e.message}.</p>`); return; }
  // parcelas en PMTiles: se leen por partes; si el servidor no entrega partes (ABRIR_VISOR.bat), se baja el archivo una sola vez
  class Fuente {
    constructor(u) { this.u = u; this.todo = null; }
    getKey() { return this.u; }
    async getBytes(a, n, signal) {
      if (!this.todo) {
        // no-store: Chrome falla a veces al guardar pedidos parciales cancelados
        const r = await fetch(this.u, { headers: { Range: `bytes=${a}-${a + n - 1}` }, cache: 'no-store', signal: a ? signal : undefined });
        if (!r.ok) throw new Error(`parcelas: ${r.status}`);
        if (r.status === 206) {
          const d = await r.arrayBuffer();
          // el archivo empieza con «PM»: si no, la parte llegó comprimida y hay que bajarlo entero
          if (a || new Uint16Array(d.slice(0, 2))[0] === 0x4d50) return { data: d };
          this.todo = fetch(this.u).then((x) => x.arrayBuffer());
        } else this.todo = this.todo || r.arrayBuffer();
      }
      return { data: (await this.todo).slice(a, a + n) };
    }
  }
  const PM = `${BASE}datos/panel/parcelas.pmtiles`, prot = new pmtiles.Protocol();
  prot.add(new pmtiles.PMTiles(new Fuente(PM)));
  maplibregl.addProtocol('pmtiles', prot.tile);
  const ZP = 6;   // primer zoom con parcelas; desde el 13 están todas

  const nf = (x, d = 0) => Number(x).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sd = (x, s = '', d = 0) => (x == null ? 'sin dato' : nf(x, d) + s);

  // ---------------------------------------------------------------- estado
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const S = { nivel: ['distrito', 'sec', 'radio'].includes(q.get('nivel')) ? q.get('nivel') : 'radio', vista: q.get('vista') || 'riesgo', P: copia(J.esc[q.get('esc')] || J.esc.base), esc: J.esc[q.get('esc')] ? q.get('esc') : 'base', cl: new Set('UIRN'), oa: 'todo', alto: 'riesgo', tres: false, par: q.get('nivel') === 'parcela', id: null, pid: null, R: {}, RR: {} };
  const U = () => J.niv[S.nivel];
  const IDX = Object.fromEntries(Object.entries(J.niv).map(([k, l]) => [k, new Map(l.map((u) => [u.id, u]))]));
  const pasa = (u) => S.cl.has(u.cl || 'R') && (S.oa === 'todo' || (S.oa === 'si') === u.oa);

  // ---------------------------------------------------------------- cálculo
  function media(n, w) {
    let a = 0, b = 0;
    for (const k in w) if (w[k] > 0 && n[k] != null) { a += n[k] * w[k]; b += w[k]; }
    return b ? a / b : null;
  }
  const alguno = (w) => Object.values(w).some((x) => x > 0);
  function calcular(l, P) {
    const R = {}, X = {};
    let mx = 0;
    if (!alguno(P.H)) return R;
    for (const u of l) {
      if (!u.ok) continue;
      const a = media(u.n, P.H);
      if (a == null) continue;
      const f = (g, w) => { if (!alguno(P[g])) return 1; const m = media(u.n, P[g]); return 1 - w + w * (m == null ? 1 : m); };
      X[u.id] = a * f('E', P.wE) * f('V', P.wV);
      mx = Math.max(mx, X[u.id]);
    }
    let lo = Infinity, hi = -Infinity;
    for (const u of l) {
      if (X[u.id] == null) continue;
      const z = (mx > 0 ? X[u.id] / mx : 0) - P.wC * (alguno(P.C) ? media(u.n, P.C) || 0 : 0);
      R[u.id] = z; lo = Math.min(lo, z); hi = Math.max(hi, z);
    }
    for (const k in R) R[k] = hi > lo ? (100 * (R[k] - lo)) / (hi - lo) : 0;
    return R;
  }
  window.panelCalc = { calcular, J };   // para el control automático

  // ---------------------------------------------------------------- vistas
  const RJ = ['#FFF3E0', '#FFCC80', '#FB8C00', '#D84315', '#7F0000'], VI = ['#F3E5F5', '#CE93D8', '#AB47BC', '#7B1FA2', '#4A148C'], VE = ['#E0F2F1', '#80CBC4', '#26A69A', '#00796B', '#004D40'];
  const SIN = '#C9C9C9';
  const EQ = { des: ['#B71C1C', 'Vulnerabilidad social alta y más sin registrar'], bv: ['#1565C0', 'Tierra de bajo valor fiscal, buenos servicios'], av: ['#8E24AA', 'Tierra de alto valor fiscal, pocos servicios'], rc: ['#F9A825', 'Riesgo alto y poca capacidad, con pesos base'] };
  const VISTAS = {
    riesgo: { t: 'Riesgo simulado', col: RJ, v: (u) => S.R[u.id], et: ['Más bajo', 'Bajo', 'Medio', 'Alto', 'Más alto'], quint: true, nota: 'Quintos de las unidades del nivel elegido, con los pesos del simulador.' },
    rob: { t: 'Robustez (1.000 simulaciones)', col: RJ, v: (u) => (u.ok ? u.rob : null), cor: [10, 30, 60, 90], et: ['menos de 10 %', '10 a 30 %', '30 a 60 %', '60 a 90 %', '90 % o más'], nota: 'En qué porcentaje de 1.000 simulaciones con pesos al azar queda entre el 20 % más alto. No depende de los controles.' },
    pnr: { t: '% de construcciones no registradas', col: VI, v: (u) => u.pnr, cor: [0.001, 0.8, 2, 5], et: ['ninguna', 'hasta 0,8 %', '0,8 a 2 %', '2 a 5 %', '5 % o más'], nota: 'Es un piso: la IDE y el padrón salen de la misma fuente. Gris: la IDE no cubre lo suficiente.' },
    ivs: { t: 'Vulnerabilidad social', col: RJ, v: (u) => u.ivs, quint: true, et: ['Más baja', 'Baja', 'Media', 'Alta', 'Más alta'], nota: 'Índice con cinco variables del Censo 2022.' },
    serv: { t: 'Servicios', col: VE, v: (u) => u.serv, quint: true, et: ['Menos servicios', 'Pocos', 'Medios', 'Buenos', 'Más servicios'], nota: 'Promedio de cloaca, cercanía a un centro de salud y cercanía al pavimento.' },
    valor: { t: 'Valor fiscal de la tierra por m²', col: VI, v: (u) => u.vc, cor: [2, 3, 4, 5], et: T.valor.slice(1), nota: 'Clase de la mediana de cada unidad, solo con parcelas urbanas y de interfase.' },
    zonif: { t: 'Zonificación', zon: true, nota: 'Clasificación del territorio de la IDE Mendoza. En cada unidad, la que predomina.' },
    equidad: { t: 'Puntos críticos de equidad', cat: true, nota: 'Compara tercios de las unidades del nivel. Si cumple más de una condición, se pinta la primera.' },
  };
  const ZC = { U: '#E57373', I: '#FFB74D', R: '#81C784', N: '#D7CCC8' };
  if (!VISTAS[S.vista]) S.vista = 'riesgo';
  function cortes(V, l) {
    if (!V.quint) return V.cor;
    const x = l.map(V.v).filter((y) => y != null).sort((a, b) => a - b);
    return [0.2, 0.4, 0.6, 0.8].map((p) => x[Math.min(x.length - 1, Math.floor(p * x.length))]);
  }
  function colorDe(V, u, c) {
    if (V.zon) return ZC[u.cl] || SIN;
    if (V.cat) { const k = Object.keys(EQ).find((y) => u.q.includes(y)); return !u.ok ? SIN : k ? EQ[k][0] : '#F2F2F2'; }
    const x = V.v(u);
    return x == null || c[0] == null ? SIN : V.col[c.filter((y) => x >= y).length];
  }

  // ---------------------------------------------------------------- mapa
  const caja = (fs) => { const b = new maplibregl.LngLatBounds(), r = (c) => { if (typeof c[0] === 'number') b.extend(c); else c.forEach(r); }; fs.forEach((f) => r(f.geometry.coordinates)); return b; };
  const OASIS = new maplibregl.LngLatBounds([-68.62, -35.02], [-67.6, -34.48]);
  const src = { esri: { type: 'raster', tiles: ['https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 17, attribution: 'Imagen: Esri, Maxar/Vantor, Earthstar Geographics' },
    argenmap: { type: 'raster', tiles: ['https://wms.ign.gob.ar/geoserver/gwc/service/tms/1.0.0/capabaseargenmap@EPSG%3A3857@png/{z}/{x}/{y}.png'], scheme: 'tms', tileSize: 256, maxzoom: 16, attribution: '<a href="https://www.ign.gob.ar/AreaServicios/Argenmap/IntroduccionV2" target="_blank" rel="noopener">Instituto Geográfico Nacional</a> + OpenStreetMap' } };
  Object.keys(GEO).forEach((k) => { GEO[k].features.forEach((f) => { f.properties = { id: f.properties.id, c: SIN, h: 0, o: 0.72 }; }); src['n-' + k] = { type: 'geojson', data: GEO[k] }; });
  Object.keys(CTX).forEach((k) => { src['x-' + k] = { type: 'geojson', data: CTX[k] }; });
  src.parcelas = { type: 'vector', url: `pmtiles://${PM}`, attribution: 'Parcelas: ATM, por IDE-CAM' };
  const no = { visibility: 'none' };
  const GROSOR = { distrito: [7, 2, 10, 3.5, 14, 5], sec: [9, 0.6, 11, 1.6, 14, 4], radio: [8, 0.5, 10, 1, 12, 2.4, 14, 4] };
  const capas = [{ id: 'fondo', type: 'background', paint: { 'background-color': '#F3F1EC' } }, { id: 'b-argenmap', type: 'raster', source: 'argenmap', paint: { 'raster-opacity': 0.75 } }, { id: 'b-esri', type: 'raster', source: 'esri', layout: no }];
  Object.keys(GEO).forEach((k) => capas.push({ id: 'r-' + k, type: 'fill', source: 'n-' + k, layout: no, paint: { 'fill-color': ['get', 'c'], 'fill-opacity': ['get', 'o'] } }, { id: 'l-' + k, type: 'line', source: 'n-' + k, layout: no, paint: { 'line-color': '#2B0A36', 'line-width': ['interpolate', ['linear'], ['zoom'], ...GROSOR[k]] } }));
  const PS = { source: 'parcelas', 'source-layer': 'parcelas', minzoom: ZP };
  capas.push({ id: 'p-relleno', type: 'fill', ...PS, paint: { 'fill-color': SIN, 'fill-opacity': 0.72 } }, { id: 'p-borde', type: 'line', ...PS, paint: { 'line-color': '#3A2E40', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.12, 13, 0.15, 16, 0.8, 19, 1.6], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 11, 0.4, 12, 0.22, 13, 0.5, 14.5, 1] } }, { id: 'p-distrito', type: 'line', source: 'n-distrito', layout: no, paint: { 'line-color': '#1F1F1E', 'line-width': 1 } }, { id: 'p-sel', type: 'line', ...PS, filter: ['==', ['get', 'n'], ''], paint: { 'line-color': '#00B8D4', 'line-width': 4 } },
    { id: 'x-zona_sismica', type: 'line', source: 'x-zona_sismica', layout: no, paint: { 'line-color': '#000', 'line-width': 2.5, 'line-dasharray': [3, 2] } }, { id: 'x-zs-t', type: 'symbol', source: 'x-zona_sismica', layout: { ...no, 'text-field': ['concat', 'Zona sísmica ', ['get', 'zona']], 'text-font': ['Open Sans Bold'], 'text-size': 14 }, paint: { 'text-color': '#000', 'text-halo-color': '#fff', 'text-halo-width': 2 } },
    { id: 'x-cauces', type: 'line', source: 'x-cauces', layout: no, paint: { 'line-color': '#1E88E5', 'line-width': 1.3 } }, { id: 'x-alta_tension', type: 'line', source: 'x-alta_tension', layout: no, paint: { 'line-color': '#C62828', 'line-width': 2, 'line-dasharray': [2, 1] } },
    { id: 'x-incendios', type: 'circle', source: 'x-incendios', layout: no, paint: { 'circle-radius': 3, 'circle-color': '#E65100', 'circle-stroke-color': '#fff', 'circle-stroke-width': 0.7 } },
    { id: 'sel', type: 'line', source: 'n-radio', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#00B8D4', 'line-width': 4 } });
  Object.keys(GEO).forEach((k) => capas.push({ id: 'e-' + k, type: 'fill-extrusion', source: 'n-' + k, layout: no, paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.88 } }));
  capas.push({ id: 'x-respuesta', type: 'circle', source: 'x-respuesta', layout: no, paint: { 'circle-radius': 7, 'circle-color': ['match', ['get', 't'], 'salud', '#00897B', '#C62828'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  const mapa = new maplibregl.Map({ container: 'mapa', style: { version: 8, glyphs: `${BASE}datos/glifos/{fontstack}/{range}.pbf`, sources: src, layers: capas }, bounds: OASIS, fitBoundsOptions: { padding: 10 }, maxPitch: 70, attributionControl: false });
  mapa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 140 }), 'bottom-left');
  mapa.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Datos: ATM por IDE-CAM, IDE Mendoza, Defensa Civil, INDEC, ERA5 y © colaboradores de OpenStreetMap; elaboración propia' }), 'bottom-right');
  mapa.on('error', (e) => { const m = `${e.error && (e.error.name + e.error.message)}`; if (!/abort|failed to fetch/i.test(m)) console.error(e.error); });
  const ver = (id, si) => mapa.setLayoutProperty(id, 'visibility', si ? 'visible' : 'none');

  // ---------------------------------------------------------------- pintar
  const ALTO = { distrito: 45000, sec: 1100, radio: 2600 };
  function pintar() {
    const l = U();
    S.R = calcular(l, S.P);
    const V = VISTAS[S.vista], c = V.cat || V.zon ? null : cortes(V, l), hm = S.alto === 'pnr' ? Math.max(...l.map((u) => u.pnr || 0)) : 100;
    GEO[S.nivel].features.forEach((f) => {
      const u = IDX[S.nivel].get(f.properties.id), si = pasa(u);
      f.properties.c = colorDe(V, u, c);
      f.properties.o = si ? (f.properties.c === SIN ? 0.45 : 0.74) : 0.04;
      f.properties.h = si && u.ok ? (ALTO[S.nivel] * ((S.alto === 'pnr' ? u.pnr : S.R[u.id]) || 0)) / (hm || 1) : 0;
    });
    mapa.getSource('n-' + S.nivel).setData(GEO[S.nivel]);
    parcelas(V);
    // una sola unidad a la vez: con «Parcela» no se dibujan los agregados, y al revés
    Object.keys(GEO).forEach((k) => { const a = k === S.nivel && !S.par; ver('r-' + k, a && !S.tres); ver('l-' + k, a); ver('e-' + k, a && S.tres); });
    el('titulo-mapa').innerHTML = `<b>Unidad: ${NV[S.par ? 'parcela' : S.nivel][2]}</b><span>${V.t}${S.vista === 'riesgo' ? `, ${pesos()}` : ''}${S.par && !['pnr', 'valor', 'zonif'].includes(S.vista) ? '<i> · color de su radio censal</i>' : ''}</span>`;
    const nada = !alguno(S.P.H);
    el('vacio').hidden = !(nada && S.vista === 'riesgo');
    if (nada) el('vacio').innerHTML = '<b>No hay ninguna amenaza encendida.</b> Sin amenaza no hay riesgo que calcular. Prendé al menos una en el simulador.';
    leyenda(V, c, l);
    ranking();
    if (S.id || S.pid) ficha();
  }
  // color de cada parcela según la vista: propio (sin registrar, valor, zonificación) o el de su radio censal
  const XC = { 1: '#D32F2F', 0: '#E6E0EA', 2: SIN };
  function parcelas(V) {
    ['p-relleno', 'p-borde', 'p-distrito', 'p-sel'].forEach((l) => ver(l, S.par));
    if (!S.par) return;
    S.RR = S.nivel === 'radio' ? S.R : calcular(J.niv.radio, S.P);
    let e;
    if (S.vista === 'pnr') e = ['match', ['get', 'x'], 1, XC[1], 2, XC[2], XC[0]];
    else if (S.vista === 'valor') e = ['match', ['get', 'v'], 1, VI[0], 2, VI[1], 3, VI[2], 4, VI[3], 5, VI[4], SIN];
    else if (S.vista === 'zonif') e = ['match', ['get', 'z'], 1, ZC.U, 2, ZC.I, 3, ZC.R, 4, ZC.N, SIN];
    else {
      const g = S.R, l = J.niv.radio;
      S.R = S.RR;
      const c = V.cat ? null : cortes(V, l);
      e = ['match', ['get', 'r'], ...l.flatMap((u) => [Number(u.id.slice(5)), colorDe(V, u, c)]), SIN];
      S.R = g;
    }
    mapa.setPaintProperty('p-relleno', 'fill-color', e);
    const z = [...S.cl].map((k) => 'UIRN'.indexOf(k) + 1), f = ['all', ['in', ['get', 'z'], ['literal', S.cl.has('R') ? [...z, 0] : z]]];
    if (S.oa !== 'todo') f.push([S.oa === 'si' ? '>=' : '<', ['get', 'o'], 256]);
    ['p-relleno', 'p-borde'].forEach((l) => mapa.setFilter(l, f));
  }
  // qué parcelas se ven a esta escala
  const tesela = () => Math.floor(mapa.getZoom());
  function escala() {
    const z = tesela(), x = (COD.esc || {})[z];
    if (z < ZP) return 'Acercate un poco: a esta escala no se dibujan parcelas.';
    if (!x) return 'Se ven todas las parcelas.';
    return `A esta escala se ven las de ${x[0] >= 1 ? `${nf(x[0], x[0] % 1 ? 1 : 0)} ha` : `${nf(x[0] * 10000)} m²`} o más: ${nf(x[1])} de 82.303, el ${nf(Math.min(x[2], 99.9), 1)} % de la superficie parcelada${S.vista === 'pnr' ? `, con ${nf(x[3])} de las 378 sin registrar` : ''}. Acercate para ver el resto.`;
  }
  function leyenda(V, c, l) {
    const f = l.filter(pasa);
    if (S.par) {
      const P = S.vista === 'pnr' ? [[XC[1], 'Sin registrar, a verificar'], [XC[0], 'Registrada o sin construcción publicada'], [XC[2], 'No se sabe: la IDE cubre poco el radio']] : S.vista === 'valor' ? VI.map((x, i) => [x, T.valorP[i + 1]]) : S.vista === 'zonif' ? Object.entries(ZC).map(([k, x]) => [x, T.clases[k]]) : V.cat ? Object.values(EQ) : V.col.map((x, i) => [x, V.et[i]]);
      const N = { pnr: 'Cubierta en la IDE, sin mejoras y sin superficie cubierta en el padrón. Es un indicio: falta verificarlo en el lugar.', valor: 'Avalúo total por m² de cada parcela, en clases. No se publica el monto.', zonif: 'Clasificación del territorio de la IDE Mendoza.' }[S.vista] || 'Cada parcela lleva el color de su radio censal: no es un valor propio.';
      el('leyenda').innerHTML = P.map(([a, t]) => `<div class="fila"><span class="c" style="background:${a}"></span><span>${t}</span></div>`).join('') + (['pnr', 'zonif'].includes(S.vista) ? '' : `<div class="fila"><span class="c" style="background:${SIN}"></span><span>Sin dato</span></div>`) + `<p>${N}</p><p><b>${escala()}</b></p>${tesela() < 13 ? '<p>En blanco: sin parcela publicada, o más chica que eso. La capa de IDE-CAM cubre cerca de la mitad del departamento.</p>' : ''}`;
      return;
    }
    if (V.zon) { el('leyenda').innerHTML = Object.entries(ZC).map(([k, x]) => `<div class="fila"><span class="c" style="background:${x}"></span><span>${T.clases[k]}</span><span class="n">${f.filter((u) => u.cl === k).length}</span></div>`).join('') + `<p>${V.nota}</p>`; return; }
    const filas = V.cat ? Object.entries(EQ).map(([k, [col, t]]) => [col, t, f.filter((u) => u.q.includes(k)).length]) : V.col.map((col, i) => [col, V.et[i], f.filter((u) => colorDe(V, u, c) === col).length]);
    const s = f.filter((u) => colorDe(V, u, c) === SIN).length;
    el('leyenda').innerHTML = filas.map(([a, t, n]) => `<div class="fila"><span class="c" style="background:${a}"></span><span>${t}</span><span class="n">${n}</span></div>`).join('') + `<div class="fila"><span class="c" style="background:${SIN}"></span><span>Sin dato o menos de 20 construcciones</span><span class="n">${s}</span></div><p>${V.nota}</p>`;
  }

  // ---------------------------------------------------------------- ranking
  const pesos = () => ({ base: 'con pesos base', agro: 'con los pesos del escenario agroclimático', urbano: 'con los pesos del escenario urbano', uno: 'con todos los pesos en 1', cero: 'con todos los pesos en 0' }[S.esc] || 'con tus pesos');
  const marca = (u) => (u.ok && u.n.pnr == null ? ' †' : '');
  function ranking() {
    const l = U().filter((u) => pasa(u) && S.R[u.id] != null).sort((a, b) => S.R[b.id] - S.R[a.id]);
    S.orden = l.map((u) => u.id);
    const n = { distrito: 18, sec: 15, radio: 20 }[S.nivel];
    el('s-rank').innerHTML = `<h2>Zonas críticas ${pesos()}</h2><p class="nota">${S.par ? 'Las parcelas no tienen un riesgo propio: acá se ordenan sus radios censales. ' : ''}${l.length} unidades con los filtros actuales. Tocá una para verla en el mapa.</p>` + (l.length ? `<table class="rank"><tr><th></th><th>Unidad</th><th>Índice</th><th title="Porcentaje de 1.000 simulaciones en que queda entre el 20 % más alto">Robustez</th></tr>` +
      l.slice(0, n).map((u, i) => `<tr data-id="${u.id}"><td class="n">${i + 1}</td><td><b>${u.nom}${marca(u)}</b>${S.nivel === 'distrito' ? '' : `<br><span class="nota">${u.dis} · ${T.clases[u.cl] || ''}</span>`}<div class="barra"><i style="width:${S.R[u.id]}%"></i></div></td><td class="n">${nf(S.R[u.id])}</td><td class="n">${nf(u.rob)} %</td></tr>`).join('') + '</table><p class="nota">† Sin dato de construcciones no registradas: la vulnerabilidad usa solo el censo.</p>' : '<p>No hay unidades para ordenar. Revisá las amenazas y los filtros.</p>');
  }

  // ---------------------------------------------------------------- ficha
  function elegir(id, volar) {
    S.id = id;
    S.pid = null;
    mapa.setFilter('p-sel', ['==', ['get', 'n'], '']);
    mapa.getLayer('sel') && mapa.removeLayer('sel');
    mapa.addLayer({ id: 'sel', type: 'line', source: 'n-' + S.nivel, filter: ['==', ['get', 'id'], id], paint: { 'line-color': '#00B8D4', 'line-width': 4 } });
    solapa('ficha');
    ficha();
    if (volar) { const f = GEO[S.nivel].features.find((x) => x.properties.id === id); mapa.fitBounds(caja([f]), { padding: 60, maxZoom: 14.5, duration: 900 }); }
  }
  function elegirParcela(x) {
    S.pid = x;
    S.id = null;
    if (mapa.getLayer('sel')) mapa.setFilter('sel', ['==', ['get', 'id'], '']);
    mapa.setFilter('p-sel', ['==', ['get', 'n'], x.n]);
    solapa('ficha');
    ficha();
  }
  function fichaParcela(x) {
    const rid = `50105${String(x.r).padStart(4, '0')}`, u = IDX.radio.get(rid), b = (k) => Math.floor(x.o / k) % 2 === 1, d = window.NCD.decodificar(x.n), c = d.g.find((y) => y.nombre === 'Distrito');
    const o = [['Zona sísmica', `${b(128) ? '3' : b(64) ? '2' : 'sin dato'}`, 1], ['Clasificación y zona', [T.clases['UIRN'[x.z - 1]], COD.zonas[x.t], COD.sub[x.s]].filter(Boolean).join('. ') || 'sin dato', 1], ['Derecho de riego', b(1) ? 'sí' : 'no figura en el padrón', b(1) ? 1 : null], b(32) && ['Área natural protegida', 'sí', 1], b(2) && ['Cauce de riego', 'a menos de 15 m', 0], b(16) && ['Curso de agua natural', 'a menos de 200 m', 0], b(4) && ['Media tensión', 'a menos de 10 m', 0], b(8) && ['Alta tensión', 'a menos de 50 m', 0]].filter(Boolean);
    el('s-ficha').innerHTML = `<h2>Parcela</h2><p class="nota">${window.NCD.formato(x.n)}</p>${x.x === 1 ? '<p class="alerta-ficha"><b>Sin registrar, a verificar.</b> Tiene cubierta en la IDE y, en el padrón, ni mejoras ni superficie cubierta. Es un indicio, no una prueba.</p>' : ''}${window.NCD.html(x.n)}` +
      `<h3>Resumen</h3><table><tr><td>Distrito donde está</td><td>${COD.dis[x.d] || 'sin dato'}${c && COD.dis[x.d] && !c.exp.startsWith('Distrito') && !c.exp.startsWith(COD.dis[x.d]) ? ' (el código dice otro)' : ''}</td></tr><tr><td>Edificada</td><td>${x.e ? 'sí' : 'no consta'}</td></tr><tr><td>Sin registrar</td><td>${['no', 'sí, a verificar', 'no se sabe: la IDE cubre poco este radio'][x.x]}</td></tr><tr><td>Valor fiscal por m²</td><td>${T.valorP[x.v]}</td></tr></table>` +
      `<h3>Riesgo de su radio</h3><table><tr><td>${u ? u.nom : 'Radio'}</td><td>${u && S.RR[rid] != null ? `<b>${nf(S.RR[rid])}</b> de 100, ${pesos()}` : 'sin cálculo'}</td></tr>${u && u.ok ? `<tr><td>Robustez</td><td>entre los más altos en el ${nf(u.rob)} % de 1.000 simulaciones</td></tr>` : ''}</table><p class="nota">Es un valor del radio censal, no de esta parcela.</p>` +
      `<h3>Objetos territoriales que la afectan</h3><table>${o.map(([a, t, l]) => `<tr><td>${a}${l == null ? '' : ` <span class="chip ${l ? 'legal' : 'obj'}">${l ? 'legal' : 'indicio'}</span>`}</td><td>${t}</td></tr>`).join('')}</table><p class="nota">«Indicio» es una cercanía: para que sea una restricción legal falta la servidumbre o la línea de ribera.</p>`;
  }
  function ficha() {
    if (S.pid) { fichaParcela(S.pid); return; }
    const u = IDX[S.nivel].get(S.id);
    if (!u) { el('s-ficha').innerHTML = `<p>${S.par ? 'Tocá una parcela del mapa.' : 'Tocá una zona del mapa o del ranking. Para ver parcelas, elegí la unidad «Parcela».'}</p>`; return; }
    const tb = (f) => `<table>${f.filter(Boolean).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`, k = u.crudo, pu = S.orden.indexOf(u.id);
    el('s-ficha').innerHTML = `<h2>${u.nom}</h2><p class="nota">${S.nivel === 'distrito' ? '' : u.dis + ' · '}predomina ${(T.clases[u.cl] || 'sin clase').toLowerCase()} · ${u.oa ? 'oasis' : 'zona no irrigada'}</p>` +
      (u.q.length ? u.q.map((x) => `<p class="alerta-ficha">${EQ[x][1]}</p>`).join('') : '') +
      `<h3>Resultado</h3>${tb([[`Índice ${pesos()}`, S.R[u.id] == null ? 'sin cálculo' : `<b>${nf(S.R[u.id])}</b> de 100 (puesto ${pu + 1} de ${S.orden.length})`], ['Robustez', u.ok ? `entre los más altos en el ${nf(u.rob)} % de 1.000 simulaciones` : 'sin dato']])}` +
      `<h3>Exposición</h3>${tb([['Parcelas', nf(u.par)], ['Construidas (IDE o padrón)', nf(u.ed)], ['Superficie cubierta', `${nf(u.m2)} m²`], ['Población estimada', nf(u.pob)], ['Superficie cultivada', `${nf(u.ha)} ha`]])}` +
      `<h3>Vulnerabilidad</h3>${tb([['Construcciones no registradas', u.pnr == null ? `${nf(u.nr)} detectadas; porcentaje sin dato (la IDE cubre el ${nf(u.cob || 0)} % de lo registrado)` : `${nf(u.nr)} (${nf(u.pnr, 1)} %)`], ['Vulnerabilidad social', sd(u.ivs, ' (de 0 a 1)', 2)]])}` +
      `<h3>Amenazas</h3>${tb([['Aceleración sísmica', `${nf(k.sis, 2)} g`], ['Incendios a menos de 1 km', `${nf(k.fuego, 1)} por año`], ['A menos de 200 m de un cauce', `${nf(k.cauce, 1)} % de lo construido`], ['Ráfagas de 60 km/h o más', `${nf(k.raf, 1)} días por año`], ['Heladas tardías', `${nf(k.hel, 1)} días por año`], ['Cerca de una fuente tecnológica', `${nf(k.tecno, 1)} % de lo construido`], ['Granizo', k.gra ? `frecuencia ${k.gra}` : 'sin dato']])}` +
      `<h3>Capacidad y servicios</h3>${tb([['Hospital o clínica', `${nf(u.dh, 1)} km`], ['Bomberos', `${nf(u.db, 1)} km`], ['Red pavimentada', `${nf(u.dp, 1)} km`], ['Hogares con cloaca', sd(u.clo, ' %')], ['Valor fiscal de la tierra', u.vc ? `${T.valor[u.vc]} por m²` : 'sin dato urbano']])}` +
      `<h3>Objetos territoriales que la afectan</h3>${tb([['Parcelas con riego', `${nf(u.rie)} %`], ['Construidas a menos de 15 m de un cauce de riego', `${nf(k.hij)} %`], ['Construidas a menos de 10 m de media tensión', `${nf(k.mt)} %`], ['Área natural protegida', k.anp ? `${nf(k.anp, 1)} %` : 'no']])}` +
      '<p class="nota">El riego empadronado, la zona sísmica y la clasificación tienen una norma o un acto que los respalda. La cercanía a una línea o a un cauce es un indicio: falta la franja de servidumbre.</p>';
  }

  // ---------------------------------------------------------------- simulador
  function simulador() {
    const fila = (g, [id, t, s, un, fu, co]) => `<div class="par"><div class="l"><input type="checkbox" data-g="${g}" data-k="${id}"${S.P[g][id] > 0 ? ' checked' : ''} aria-label="Usar ${t}"><b>${t}</b><input type="range" min="0" max="1" step="0.1" value="${S.P[g][id]}" data-g="${g}" data-k="${id}" aria-label="Peso de ${t}"><output>${nf(S.P[g][id], 1)}</output></div><small>${fu ? `<span class="dato-f">${fu} · cobertura: ${co}.</span><br>` : ''}${s}${un ? ` <span class="unif">${un}</span>` : ''}</small></div>`;
    const glob = (k, t) => `<div class="par"><div class="l"><span></span><b>${t}</b><input type="range" min="0" max="1" step="0.1" value="${S.P[k]}" data-w="${k}" aria-label="${t}"><output>${nf(S.P[k], 1)}</output></div></div>`;
    el('s-sim').innerHTML = '<p class="formula">Riesgo = amenaza × exposición × vulnerabilidad − capacidad</p><div class="esc">' + [['base', 'Base'], ['agro', 'Agroclimático'], ['urbano', 'Urbano'], ['uno', 'Todo en 1'], ['cero', 'Todo en 0']].map(([k, t]) => `<button data-e="${k}" class="${S.esc === k ? 'activo' : ''}">${t}</button>`).join('') + '</div>' +
      '<p class="nota">El escenario base usa las amenazas que tienen dato en todo el departamento.</p><h2>Amenaza</h2>' + T.H.map((x) => fila('H', x)).join('') + T.GRIS.map(([t, s]) => `<div class="par gris"><div class="l"><input type="checkbox" disabled aria-label="${t}, sin dato"><b>${t}</b><span>sin dato público</span></div><small>${s}</small></div>`).join('') +
      '<h2>Exposición</h2>' + glob('wE', 'Influencia') + T.E.map((x) => fila('E', x)).join('') + '<h2>Vulnerabilidad</h2>' + glob('wV', 'Influencia') + T.V.map((x) => fila('V', x)).join('') + '<p class="nota">Sin antigüedad de las construcciones: a esta escala no se puede obtener con datos publicados.</p>' +
      '<h2>Capacidad (resta)</h2>' + glob('wC', 'Influencia') + T.C.map((x) => fila('C', x)).join('');
  }
  function escenario(k) {
    S.esc = k;
    if (J.esc[k]) S.P = copia(J.esc[k]);
    else { const x = k === 'uno' ? 1 : 0; ['H', 'E', 'V', 'C'].forEach((g) => Object.keys(S.P[g]).forEach((i) => { S.P[g][i] = x; })); S.P.wE = S.P.wV = S.P.wC = x; }
    simulador();
    if (S.vista !== 'riesgo') poner('riesgo');
    pintar();
  }
  el('s-sim').addEventListener('click', (e) => { if (e.target.dataset.e) escenario(e.target.dataset.e); });
  el('s-sim').addEventListener('input', (e) => {
    const t = e.target, { g, k, w } = t.dataset;
    if (w) { S.P[w] = Number(t.value); t.nextElementSibling.textContent = nf(S.P[w], 1); } else if (g) {
      S.P[g][k] = t.type === 'checkbox' ? (t.checked ? 1 : 0) : Number(t.value);
      const l = t.closest('.l');
      l.querySelector('[type=checkbox]').checked = S.P[g][k] > 0;
      l.querySelector('[type=range]').value = S.P[g][k];
      l.querySelector('output').textContent = nf(S.P[g][k], 1);
    } else return;
    S.esc = '';
    el('s-sim').querySelectorAll('.esc button').forEach((b) => b.classList.remove('activo'));
    if (S.vista !== 'riesgo') poner('riesgo');
    pintar();
  });

  // ---------------------------------------------------------------- controles de la izquierda
  const NV = { distrito: ['Distrito', '18 distritos.', 'Distrito'], sec: ['Sección', '63 secciones urbanas. La nomenclatura rural posicional no tiene sección.', 'Sección catastral'], radio: ['Radio', '286 radios censales con parcelas.', 'Radio censal'], parcela: ['Parcela', '82.303 parcelas. De lejos se ven las rurales grandes; las urbanas aparecen al acercarte. La línea fina es el límite de distrito.', 'Parcela'] };
  function nivel(k, quieto) {
    S.par = k === 'parcela';
    S.nivel = S.par ? 'radio' : k; S.id = null; S.pid = null;   // el riesgo de una parcela es el de su radio
    if (S.par && S.tres) { S.tres = false; el('t-si').checked = false; mapa.easeTo({ pitch: 0, bearing: 0, duration: 0 }); }
    el('tresd').classList.toggle('apagado', S.par);
    ['t-si', 't-alto'].forEach((i) => { el(i).disabled = S.par; });
    el('t-nota').hidden = !S.par;
    mapa.setFilter('p-sel', ['==', ['get', 'n'], '']);
    el('nivel').innerHTML = Object.entries(NV).map(([i, [t]]) => `<button data-n="${i}" class="${i === k ? 'activo' : ''}">${t}</button>`).join('');
    el('nivel-nota').textContent = NV[k][1];
    if (mapa.getLayer('sel')) mapa.setFilter('sel', ['==', ['get', 'id'], '']);
    pintar(); ficha();
    if (!quieto && !(S.par && mapa.getZoom() >= 12)) mapa.fitBounds(k === 'distrito' || S.par ? caja(GEO.distrito.features) : OASIS, { padding: 20, duration: 900 });
  }
  el('nivel').addEventListener('click', (e) => { if (e.target.dataset.n) nivel(e.target.dataset.n); });
  function poner(v) { S.vista = v; const r = el('vista').querySelector(`[value="${v}"]`); if (r) r.checked = true; el('sello').hidden = !['riesgo', 'rob'].includes(v); }
  el('vista').innerHTML = Object.entries(VISTAS).map(([k, v]) => `<label><input type="radio" name="vista" value="${k}"> ${v.t}</label>`).join('');
  el('vista').addEventListener('change', (e) => { poner(e.target.value); pintar(); });
  el('filtros').innerHTML = '<div class="fila">' + Object.entries(T.clases).map(([k, t]) => `<label><input type="checkbox" data-c="${k}" checked> ${t}</label>`).join('') + '</div><label>Riego: <select id="f-oa"><option value="todo">todo el departamento</option><option value="si">solo oasis</option><option value="no">solo no irrigado</option></select></label><p class="nota">Cada unidad se clasifica por lo que predomina en sus parcelas. Con «Parcela», se usa la clase de cada una.</p>';
  el('filtros').addEventListener('change', (e) => { const c = e.target.dataset.c; if (c) { if (e.target.checked) S.cl.add(c); else S.cl.delete(c); } else S.oa = e.target.value; pintar(); });
  el('tresd').innerHTML = '<label><input type="checkbox" id="t-si"> Levantar las zonas</label><label>Altura según: <select id="t-alto"><option value="riesgo">riesgo simulado</option><option value="pnr">% no registradas</option></select></label><p class="nota" id="t-nota" hidden>El 3D es por distrito, sección o radio.</p>';
  function tres(si) { S.tres = si; el('t-si').checked = si; pintar(); if (si && S.nivel === 'distrito') mapa.fitBounds(caja(GEO.distrito.features), { pitch: 50, bearing: 15, padding: 10, duration: 1000 }); else mapa.easeTo(si ? { pitch: 55, bearing: 20, duration: 1000 } : { pitch: 0, bearing: 0, duration: 700 }); }
  el('tresd').addEventListener('change', (e) => { if (e.target.id === 't-si') tres(e.target.checked); else { S.alto = e.target.value; if (!S.tres) tres(true); else pintar(); } });
  const CAP = [['respuesta', 'Hospitales, clínicas y bomberos', '#00897B'], ['incendios', 'Incendios 2018-2024 (Defensa Civil)', '#E65100'], ['cauces', 'Cursos de agua', '#1E88E5'], ['alta_tension', 'Alta tensión', '#C62828'], ['zona_sismica', 'Zonas sísmicas', '#000'], ['esri', 'Fondo satelital', '#555']];
  el('capas').innerHTML = CAP.map(([k, t, c]) => `<label class="capa"><input type="checkbox" data-x="${k}"><span class="linea" style="border-color:${c}"></span><span class="nombre">${t}</span></label>`).join('');
  el('acercar').onclick = () => { const id = S.nivel === 'radio' ? S.id : null, c = S.id ? caja([GEO[S.nivel].features.find((f) => f.properties.id === S.id)]).getCenter() : mapa.getZoom() > 10.5 ? mapa.getCenter() : [-68.3695, -34.6275]; if (!S.par) { nivel('parcela', true); if (id) elegir(id, false); } if (movil()) lado('panel', false); mapa.flyTo({ center: c, zoom: Math.max(mapa.getZoom(), 15), duration: 1400 }); };
  el('capas').addEventListener('change', (e) => {
    const k = e.target.dataset.x, si = e.target.checked;
    if (k === 'esri') { ver('b-esri', si); ver('b-argenmap', !si); return; }
    ver('x-' + k, si);
    if (k === 'zona_sismica') ver('x-zs-t', si);
  });
  mapa.on('click', (e) => {
    const r = mapa.getLayoutProperty('x-respuesta', 'visibility') !== 'none' && mapa.queryRenderedFeatures(e.point, { layers: ['x-respuesta'] })[0];
    if (r) { new maplibregl.Popup().setLngLat(e.lngLat).setHTML(`<div class="ficha"><h4>${r.properties.nombre}</h4><p class="fuente">IDE Mendoza</p></div>`).addTo(mapa); return; }
    const x = S.par && mapa.queryRenderedFeatures(e.point, { layers: ['p-relleno'] })[0];
    if (x) { if (movil()) { lado('derecha', true); mapa.easeTo({ center: e.lngLat, offset: [0, -0.32 * mapa.getContainer().clientHeight], duration: 500 }); } elegirParcela({ ...x.properties }); return; }
    if (S.par) return;
    const f = mapa.queryRenderedFeatures(e.point, { layers: [(S.tres ? 'e-' : 'r-') + S.nivel] })[0];
    if (f) { if (movil()) lado('derecha', true); elegir(f.properties.id, false); }
  });

  el('s-ficha').addEventListener('click', (e) => { const t = e.target.closest('[data-g]'); if (t) el('s-ficha').querySelectorAll('[data-g]').forEach((y) => y.classList.toggle('activo', y.dataset.g === t.dataset.g)); });
  let za = null;
  mapa.on('zoom', () => { const z = tesela(); if (S.par && z !== za) { za = z; const V = VISTAS[S.vista]; leyenda(V, V.cat || V.zon ? null : cortes(V, U()), U()); } });

  // ---------------------------------------------------------------- solapas, ventanas y menú
  function solapa(k) { el('solapas').querySelectorAll('button').forEach((b) => b.classList.toggle('activo', b.dataset.s === k)); ['sim', 'rank', 'ficha'].forEach((x) => { el('s-' + x).hidden = x !== k; }); el('derecha').scrollTop = 0; }
  el('solapas').addEventListener('click', (e) => { if (e.target.dataset.s) solapa(e.target.dataset.s); });
  el('s-rank').addEventListener('click', (e) => { const r = e.target.closest('[data-id]'); if (r) elegir(r.dataset.id, true); });
  const modal = el('modal'), nav = document.querySelector('#cabecera nav');
  const abrir = (h) => { nav.classList.remove('abierto'); el('m-contenido').innerHTML = h; modal.hidden = false; modal.querySelector('.caja').scrollTop = 0; };
  el('m-cerrar').onclick = () => { modal.hidden = true; };
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; const b = e.target.closest('[data-ir]'); if (b) { modal.hidden = true; if (S.par || S.nivel !== 'radio') nivel('radio', true); poner('equidad'); pintar(); elegir(b.dataset.ir, true); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });
  el('b-como').onclick = () => abrir(T.como);
  el('b-limites').onclick = () => abrir(T.limites);
  el('f-meta').onclick = () => el('b-meta').click();
  el('b-meta').onclick = () => abrir('<h2>Metadatos</h2><p>Todas las fuentes se consultaron el 10/12/2026. <span class="ofi si">oficial</span> la publica un organismo del Estado. <span class="ofi no">no oficial</span> la publica un colegio profesional, una comunidad, un medio o un modelo global.</p><div class="tabla"><table><tr><th>Dato</th><th>Fuente</th><th></th><th>Fecha</th><th>Qué le falta</th></tr>' +
    T.meta.map(([a, b, o, u, f, x]) => `<tr><td><b>${a}</b></td><td><a href="${u}" target="_blank" rel="noopener">${b}</a></td><td><span class="ofi ${o}">${o === 'si' ? 'oficial' : 'no oficial'}</span></td><td>${f}</td><td>${x}</td></tr>`).join('') + '</table></div>');
  el('b-desc').onclick = () => abrir('<h2>Descargas</h2><p>Sin titulares, matrículas, folios, padrones, número de puerta ni montos de avalúo.</p><ul>' + [['parcelas.pmtiles', 'Las 82.303 parcelas, con atributos públicos (PMTiles, 24 MB)'], ['codigos.json', 'Códigos de distrito, zona y sub-área de las parcelas (JSON)'], ['panel.json', 'Indicadores y pesos de las 367 unidades (JSON)'], ['distrito.geojson', 'Distritos (GeoJSON)'], ['sec.geojson', 'Secciones (GeoJSON)'], ['radio.geojson', 'Radios (GeoJSON)'], ['incendios.geojson', 'Incendios 2018-2024, Defensa Civil (GeoJSON)']].map(([f, t]) => `<li><a href="datos/panel/${f}" download>${t}</a></li>`).join('') + '</ul><p>Los indicadores se unen a la geometría por el campo «id».</p>');
  el('b-equidad').onclick = () => {
    const R = J.niv.radio.filter((u) => u.ok), X = { des: 'Más vulnerabilidad social y más construcciones fuera del registro (al menos dos). Son los lugares donde actualizar también sirve para que el Estado los vea.', bv: 'La tierra está entre el tercio de menor valor fiscal y tiene servicios del tercio más alto. Conviene revisar si el valor unitario quedó atrasado.', av: 'La tierra está entre el tercio de mayor valor fiscal y los servicios, entre el tercio más bajo. Pagan sobre un valor alto con menos infraestructura.', rc: 'Con pesos base, están en el tercio de mayor riesgo, sin restar la capacidad, y en el de menor capacidad. La mayoría son rurales.' };
    const z = IDX.radio.get('501052406');
    abrir('<h2>Equidad: dónde mirar primero</h2>' + `<div class="crit" style="border-left:5px solid #B71C1C"><h3 style="color:#B71C1C">El caso más claro: el radio 24-06</h3><p>Tiene ${nf(z.nr)} construcciones sin registrar, juntas en tres manzanas. Es el ${nf(z.pnr, 1)} % de las que tienen cubierta publicada ahí, la tasa más alta entre los 208 radios con dato suficiente. Y es uno de los tres radios que el informe (sección 11.2) marca con entre 9 y 16 % de hogares con NBI y la mitad o más de la población sin cobertura de salud. En este radio, la cifra es 9,4 % y 56 %.</p><p><b>El mayor atraso del catastro está en un radio socialmente vulnerable.</b> Ese es el argumento de equidad: el 93 % de los hogares de ese radio ya tiene cloaca, pero en el catastro esas 36 parcelas siguen como baldío.</p><p class="nota">En el conjunto hay una tendencia, pero es débil. En el tercio de radios más vulnerables no está registrado el 1,05 %, y en el menos vulnerable, el 0,63 %. Sin el 24-06, el primero baja a 0,76 %.</p><div class="lista"><button data-ir="501052406">Ver el radio 24-06</button></div></div>` + '<h3>Cuatro cruces</h3><p>Se hacen por radio censal. Cada uno compara tercios, así que siempre va a haber un tercio alto y uno bajo: sirven para priorizar, no para acusar.</p>' + Object.entries(EQ).map(([k, [c, t]]) => { const l = R.filter((u) => u.q.includes(k)).sort((a, b) => b.pob - a.pob); return `<div class="crit"><h3 style="color:${c === '#F9A825' ? '#8A5A00' : c}">${t}</h3><p>${l.length} radios, ${nf(l.reduce((s, u) => s + u.pob, 0))} habitantes. ${X[k]}</p><div class="lista">${l.slice(0, 10).map((u) => `<button data-ir="${u.id}">${u.nom.replace('Radio ', '')} · ${u.dis}</button>`).join('')}${l.length > 10 ? `<span class="nota">y ${l.length - 10} más en el mapa</span>` : ''}</div></div>`; }).join('') +
      '<h3>Qué dice sobre la distribución</h3><p>Las 378 construcciones no registradas equivalen a cerca del 0,5 % del avalúo de mejoras del departamento. Incorporarlas no cambia la recaudación total, pero sí la equidad donde se concentran: el radio 24-06 reúne 36, en tres manzanas contiguas. El problema de fondo es la diferencia de servicios y de capacidad entre la ciudad y los distritos, y eso recién se ve al unir el catastro con el censo y el equipamiento.</p>');
  };
  function lado(id, si) { el(id).classList.toggle('oculto', !si); el(id === 'panel' ? 'b-izq' : 'b-der').classList.toggle('activo', si); if (movil() && si) { const o = id === 'panel' ? 'derecha' : 'panel'; el(o).classList.add('oculto'); } mapa.resize(); }
  el('b-izq').onclick = () => { nav.classList.remove('abierto'); lado('panel', el('panel').classList.contains('oculto')); };
  el('b-der').onclick = () => { nav.classList.remove('abierto'); lado('derecha', el('derecha').classList.contains('oculto')); };
  el('c-izq').onclick = () => lado('panel', false);
  el('c-der').onclick = () => lado('derecha', false);
  el('b-menu').onclick = () => nav.classList.toggle('abierto');
  if (movil()) { lado('panel', false); lado('derecha', false); }

  mapa.once('style.load', () => {
    simulador();
    poner(S.vista);
    nivel(S.par ? 'parcela' : S.nivel, !S.par && S.nivel !== 'distrito');
    ficha();
    if (q.get('tresd') && !S.par) tres(true);
    if (q.get('id') && IDX[S.nivel].has(q.get('id'))) elegir(q.get('id'), true);
    if (q.get('solapa')) solapa(q.get('solapa'));
    window.panelAPI = { S, pintar, escenario, nivel, mapa, elegirParcela, poner };
  });
})();
