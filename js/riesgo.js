/* Simulador: riesgo = amenaza × exposición × vulnerabilidad − capacidad.
   El peso de cada factor es un exponente: 0 lo anula, 1 lo deja igual y 2 lo acentúa. El de la capacidad multiplica lo que se resta.
   Los valores de 0 a 1 son supuestos para probar el modelo. No modifica los resultados del trabajo. */
'use strict';
window.addEventListener('visor:listo', ({ detail: V }) => {
  const { mapa, PAR, nf } = V, caja = document.getElementById('riesgo'), boton = document.getElementById('b-riesgo'), sello = document.getElementById('sello');
  const P = PAR.map((f) => f.properties);
  const maximo = (c) => Math.max(...P.map((p) => Number(p[c]) || 0));
  const M = { cub: maximo('IDE_CUB_M2') };
  const expuesta = (p) => p.VULN_SISMICA !== 'Sin exposición';
  // [id, nombre, fuente, valor de 0 a 1 (null = no publicado por parcela), encendido al abrir]
  const G = {
    A: ['Amenaza', [
      ['sismo', 'Zona sísmica 3', 'IDE Mendoza e INPRES-CIRSOC 103. Igual en las 138.', () => 0.75, true],
      ['alud', 'Aluvional, moderada', 'Cuenca calculada en el trabajo. Igual en las 138.', () => 0.5, true],
      ['viento', 'Zonda, heladas y olas de calor', 'IDE Mendoza: una lista para todo el oasis, sin intensidad.', () => 0.5, false],
      ['mt', 'Cercanía a la media tensión', 'IDE Mendoza (EDEMSA). Cambia por parcela.', (p) => Math.max(0, 1 - p.DIST_MT_M / 100), false],
      ['granizo', 'Granizo', 'Lo tendría Contingencias Climáticas; se difunde por distrito.', null]]],
    E: ['Exposición', [
      ['pers', 'Personas estimadas', 'Censo 2022: 2,8 por vivienda.', (p) => Math.min(1, p.PERS_EST / 2.8), true],
      ['cub', 'Superficie cubierta', 'IDE Mendoza, por nomenclatura.', (p) => Math.sqrt(p.IDE_CUB_M2 / M.cub), true],
      ['mej', 'Avalúo de mejoras', 'ATM, por nomenclatura, en cinco clases.', (p) => (p.MEJ_C || 0) / 5, false]]],
    V: ['Vulnerabilidad', [
      ['vs', 'Antigüedad y registro de la obra', 'Clasificación del trabajo, indirecta.', (p) => ({ Alta: 1, Media: 0.66, Baja: 0.33 }[p.VULN_SISMICA] || 0), true],
      ['ivs', 'Vulnerabilidad social', 'Censo 2022, radio 23-01. Igual en las 138.', () => 0.19, false],
      ['tipo', 'Tipo constructivo', 'Estaría en el formulario de mejoras y en el plano conforme a obra.', null],
      ['anio', 'Año de construcción', 'Estaría en el final de obra municipal.', null]]],
    C: ['Capacidad', [
      ['resp', 'Hospital y bomberos a 7 u 8 minutos', 'OpenStreetMap y OSRM. Igual en las 138.', () => 0.5, true]]],
  };
  const peso = { A: 1, E: 1, V: 1, C: 0.1 };
  const on = {};
  Object.values(G).forEach(([, l]) => l.forEach(([id, , , fn, d]) => { on[id] = !!fn && !!d; }));
  const COL = ['#FFF3E0', '#FFCC80', '#FB8C00', '#D84315', '#7F0000'];
  const media = (g, p) => { const l = G[g][1].filter(([id, , , fn]) => fn && on[id]); return l.length ? l.reduce((s, x) => s + x[3](p), 0) / l.length : null; };
  const factor = (g, p) => { const x = media(g, p); return x == null ? 1 : x ** peso[g]; };
  const dec = (g) => (g === 'C' ? 2 : 1);
  let antes = null;
  function calcular() {
    // sin recortar en cero, para que restar capacidad no empate a las parcelas más bajas
    const r = P.map((p) => (expuesta(p) ? factor('A', p) * factor('E', p) * factor('V', p) - peso.C * (media('C', p) || 0) : null));
    const ord = r.filter((x) => x != null).sort((a, b) => a - b);
    const cortes = [0.2, 0.4, 0.6, 0.8].map((x) => ord[Math.floor(x * (ord.length - 1))]);
    const clase = (x) => cortes.filter((y) => x > y + 1e-12).length;
    V.color(['match', ['get', 'Nomenclatu'], ...P.flatMap((p, i) => [p.Nomenclatu, r[i] == null ? '#ECECEC' : COL[clase(r[i])]]), '#ECECEC']);
    const top = P.map((p, i) => [p, r[i]]).filter((x) => x[1] != null).sort((a, b) => b[1] - a[1]).slice(0, 8);
    caja.querySelector('.salida').innerHTML = `<h4>Las ocho más altas con estos pesos</h4><div class="lista">${top.map(([p]) => `<button data-nc="${p.Nomenclatu}">${p.CORTA}</button>`).join('')}</div><p class="nota">` +
      (on.mt ? 'La cercanía a la media tensión hace que la amenaza cambie de una parcela a otra.' : '<b>La amenaza vale lo mismo en las 138 parcelas:</b> mové su peso y el orden no cambia. Las diferencias salen de la exposición y la vulnerabilidad.') + '</p>';
    document.getElementById('leyenda').innerHTML = '<b>SIMULACIÓN</b>' + COL.map((k, i) => `<div class="fila"><span class="c" style="background:${k}"></span><span>${['Más bajo', 'Bajo', 'Medio', 'Alto', 'Más alto'][i]}</span></div>`).join('') +
      '<div class="fila"><span class="c" style="background:#ECECEC"></span><span>Sin construcción expuesta</span></div><p>Orden relativo entre las 104 construcciones.</p>';
    V.orden = top.map(([p]) => p.CORTA);
  }
  function dibujar() {
    caja.innerHTML = '<h3>Simulador de riesgo</h3><p class="rotulo"><b>SIMULACIÓN.</b> Los valores son supuestos para probar el modelo. No cambia los resultados del trabajo ni sirve para decidir sobre una casa.</p>' +
      '<p><b>Riesgo = amenaza × exposición × vulnerabilidad − capacidad</b></p>' +
      Object.entries(G).map(([g, [t, l]]) => `<h4>${t}</h4><label class="desliza"><input type="range" data-p="${g}" min="0" max="${g === 'C' ? 0.5 : 2}" step="${g === 'C' ? 0.05 : 0.1}" value="${peso[g]}" aria-label="Peso de la ${t.toLowerCase()}"><output>${nf(peso[g], dec(g))}</output></label>` +
        l.map(([id, n, s, fn]) => `<label class="dato${fn ? '' : ' gris'}"><input type="checkbox" data-d="${id}"${on[id] ? ' checked' : ''}${fn ? '' : ' disabled'}> ${n}<small>${fn ? s : `No publicado por parcela. ${s}`}</small></label>`).join('')).join('') +
      '<div class="salida"></div><div class="botones"><button data-a="salir">Cerrar</button></div>';
  }
  function abrir() {
    V.soloYo('riesgo');
    V.limpiarConsulta();
    antes = V.tema();
    dibujar();
    caja.hidden = false;
    caja.scrollTop = 0;
    sello.hidden = false;
    boton.classList.add('activo');
    calcular();
    mapa.fitBounds(V.ZONA, { padding: V.margen(caja), duration: 800 });
  }
  function salir() {
    if (caja.hidden) return;
    caja.hidden = true;
    sello.hidden = true;
    boton.classList.remove('activo');
    V.ponerTema(antes);
  }
  V.cerrarSim = salir;
  V.registrar('riesgo', salir);
  boton.onclick = () => (caja.hidden ? abrir() : salir());
  caja.addEventListener('input', (e) => {
    const { p, d } = e.target.dataset;
    if (p) { peso[p] = Number(e.target.value); e.target.nextElementSibling.textContent = nf(peso[p], dec(p)); }
    if (d) on[d] = e.target.checked;
    calcular();
  });
  caja.addEventListener('click', (e) => {
    if (e.target.dataset.a === 'salir') salir();
    else if (e.target.dataset.nc) V.abrir(V.porNC.get(e.target.dataset.nc), false);
  });
  if (V.q.get('sim')) abrir();
});
