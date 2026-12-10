/* Ficha de la parcela: decodificador, vista por aspecto y vista bifrontal (Registro de la Propiedad y Catastro). */
'use strict';
window.FICHA = (function () {
  const { SEG, PROB } = window.TX;
  const nf = (x, d = 0) => Number(x).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const VC = ['', 'menos de $ 9.000', '$ 9.000 a 30.000', '$ 30.000 a 45.000', '$ 45.000 a 60.000', '$ 60.000 o más'];
  const MC = ['$ 0', 'baja', 'media baja', 'media', 'media alta', 'alta'];
  const cls = (l, x) => (x == null ? 'sin dato' : l[x]);
  const v = (x, s = '') => (x == null || x === '' ? 'sin dato' : `${x}${s}`);
  const tabla = (f) => `<table>${f.filter(Boolean).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
  const corta = (p) => `${p.NC_MZ}-${p.PAR_NUM}`;
  function otl(p) {
    const L = '<span class="chip legal">legal</span>', O = '<span class="chip obj">objeto territorial</span>';
    return tabla([
      [`Zonificación ${L}`, `${v(p.IDE_ZONA)}. Sub-área: ${v(p.IDE_SUBAREA)}; superficie mínima ${v(p.IDE_SUPMIN)}. FOS ${v(p.IDE_FOS)} y FOT ${v(p.IDE_FOT)} (${v(p.IDE_NORMA)}; dato de la IDE Mendoza).`],
      [`Zona sísmica ${L}`, 'Zona 3, peligrosidad elevada (INPRES-CIRSOC 103). Rige cómo se calcula cualquier obra.'],
      p.RIEGO_CAUCE ? [`Derecho de riego ${L}`, `${p.Tipo_der_r === 'DEFINITIVO' ? 'Definitivo' : v(p.Tipo_der_r)}, ${nf(p.Sup_empad_, 4)} ha empadronadas, código de cauce ${p.RIEGO_CAUCE}.`] : [`Derecho de riego`, 'No figura en la base.'],
      [`Hijuela Los Sauces (cauce 4032) ${O}`, `A ${nf(p.DIST_4032_M)} m. El trazado solo es un objeto territorial. ${PROB} Pasa a ser legal con el padrón o la servidumbre de Irrigación.`],
      [`Línea de media tensión ${O}`, `A ${nf(p.DIST_MT_M)} m. Sería legal con la servidumbre de electroducto, que la capa no trae.`],
      ['Afectación vial', 'No consultada: la tendría Vialidad o el municipio.'],
    ]);
  }
  function aspectos(p) {
    const dif = p.COINCIDE !== 'SI';
    return `<h3>Físico</h3>${tabla([['Superficie registrada', p.SUPERFICIE ? `${nf(p.SUPERFICIE, 2)} m²` : 'sin dato'], ['Superficie gráfica', `${nf(p.SUP_GEOM_M2, 2)} m²`], ['Plano de mensura', v(p.Plano_nro)], ['Lote del plano', v(p.Lote_numer)], ['Calle', v(p.Calle)]])}` +
      `<p class="norma">Ubicación, límites y medidas son los elementos esenciales (Ley 26.209, art. 5).</p>` +
      `<h3>Jurídico</h3>${tabla([['Inscripción en el Registro', p.TIENE_INSCRIPCION ? 'Consta en la base (no se publica)' : 'Sin dato'], ['Titular', 'La base no lo trae']])}` +
      `<h3>Económico</h3>${tabla([['Valor fiscal por m²', cls(VC, p.VM2_C)], ['Avalúo de mejoras', p.MEJ_C ? `Clase ${cls(MC, p.MEJ_C)}` : cls(MC, p.MEJ_C)]])}` +
      `<p class="norma">Se muestran clases, no montos. Es avalúo fiscal, no valor de mercado. La valuación es un elemento complementario (art. 5).</p>` +
      `<h3>Riego</h3>${p.RIEGO_CAUCE ? tabla([['Derecho', v(p.Tipo_der_r)], ['Uso', v(p.Uso_riego)], ['Superficie empadronada', `${nf(p.Sup_empad_, 4)} ha`], ['Código de cauce', p.RIEGO_CAUCE]]) : '<p class="norma">Sin derecho de riego en la base.</p>'}` +
      `<h3>Relevamiento: ¿está al día?</h3>${tabla([['Uso registrado', v(p.USO_REG)], ['Estado real (2026)', v(p.ESTADO_REAL)], ['Coincide', dif ? `<span class="chip alerta">${p.COINCIDE === 'PARCIAL' ? 'En parte' : 'No'}</span> ${p.DIFERENCIA}` : 'Sí'], p.OBS_RELEV && ['Observación', p.OBS_RELEV],
        ['Cubierta en la IDE', p.IDE_CUB_M2 ? `${nf(p.IDE_CUB_M2)} m²${p.IDE_CUB_M2 < 30 ? ' (menos de 30 m²: no se cuenta como casa)' : ''}` : 'Ninguna con esta nomenclatura']])}` +
      `<h3>Riesgo</h3>${tabla([['Vulnerabilidad sísmica', `<b>${p.VULN_SISMICA}</b>`], ['Motivo', v(p.VULN_MOTIVO)], ['Ya existía en 2010', p.EXISTE_2010 === 'SI' ? 'Sí' : 'No'], ['Tipología', v(p.TIPOLOGIA)], ['Personas estimadas', nf(p.PERS_EST, 1)]])}` +
      `<p class="norma">Clasificación relativa con indicadores indirectos; no es una evaluación estructural.</p>` +
      `<h3>Ordenamiento</h3>${tabla([['Uso determinado', v(p.USO_DETERMINADO)], ['Frente a la Ord. 12.998', p.COMPAT_ORD12998 === 'Incompatible' ? 'No coincide con la zona' : v(p.COMPAT_ORD12998)], ['Detalle', v(p.COMPAT_OBS)]])}` +
      `<h3>Objetos territoriales legales sobre la parcela</h3>${otl(p)}`;
  }
  function bifrontal(p) {
    const ins = p.TIENE_INSCRIPCION ? 'consta en la base; no se publica' : 'sin dato';
    return `<div class="bif"><div><h4>Registro de la Propiedad</h4><em>¿De quién es y qué lo grava?</em><dl><dt>Unidad</dt><dd>La matrícula (folio real)</dd><dt>Folio real</dt><dd>${ins}</dd><dt>Matrícula</dt><dd>${ins}</dd><dt>Asiento</dt><dd>${ins}</dd><dt>Documento</dt><dd>La escritura</dd><dt>Profesional</dt><dd>Escribano</dd></dl></div>` +
      `<div><h4>Catastro</h4><em>¿Qué es, dónde está y cuánto mide?</em><dl><dt>Unidad</dt><dd>La parcela (nomenclatura)</dd><dt>Geometría</dt><dd>${nf(p.SUP_GEOM_M2, 2)} m² gráficos</dd><dt>Superficie</dt><dd>${p.SUPERFICIE ? nf(p.SUPERFICIE, 2) + ' m²' : 'sin dato'}</dd><dt>Plano</dt><dd>${v(p.Plano_nro)}</dd><dt>Avalúo</dt><dd>${cls(VC, p.VM2_C)} por m²</dd><dt>Uso</dt><dd>${v(p.USO_REG)}</dd><dt>Profesional</dt><dd>Agrimensor</dd></dl></div></div>` +
      `<p class="nexo">El nexo es el <b>certificado catastral</b>: el escribano lo necesita para la escritura, y sin él no hay inscripción definitiva (Ley 26.209, arts. 11 a 13).</p>` +
      `<p class="norma">La visión bifrontal del inmueble es de Kemelmajer de Carlucci. El certificado lleva: propietario, situación, nomenclatura, superficie, linderos, riego, servidumbres e inscripciones (Dec.-Ley 507/63, art. 24).</p>` +
      `<p class="norma">Los números de folio, matrícula y asiento no se suben al visor público porque permiten llegar al titular. Están en el SIG del trabajo.</p>`;
  }
  let vista = 'aspectos';
  function html(p) {
    const alerta = p.CRUCE_IDE.startsWith('La IDE la ve') ? `<p class="alerta-ficha"><b>La IDE la ve construida (${nf(p.IDE_CUB_M2)} m² de cubierta) y el padrón la tiene como baldío, con mejoras en $ 0.</b> El dato publicado no volvió al registro.</p>` : '';
    return `<button class="cerrar" data-a="cerrar" title="Cerrar la ficha">×</button><h2>Parcela ${corta(p)}</h2><p class="sub">${p.NC_FORMATO}</p>${alerta}${window.NC.html(p)}` +
      `<div class="pest"><button data-v="aspectos" class="${vista === 'aspectos' ? 'activo' : ''}">Por aspecto</button><button data-v="bifrontal" class="${vista === 'bifrontal' ? 'activo' : ''}">Registro y Catastro</button></div>` +
      `<div id="ficha-cuerpo">${vista === 'aspectos' ? aspectos(p) : bifrontal(p)}</div>`;
  }
  return { html, corta, nf, poner: (x) => { vista = x; } };
})();
