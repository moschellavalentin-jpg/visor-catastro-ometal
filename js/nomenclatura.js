/* Decodificador: separa los 21 dígitos según el tipo de nomenclatura y explica cada grupo. */
'use strict';
window.NC = (function () {
  const C = { dep: '#6A1B9A', dis: '#1565C0', sec: '#00796B', mz: '#B45309', par: '#C2185B', sub: '#546E7A', dv: '#212121' };
  const { SEG, PROB } = window.TX;
  const n0 = (s) => String(parseInt(s, 10));
  function decodificar(p) {
    const s = p.Nomenclatu, g = [];
    const add = (txt, color, nombre, exp) => g.push({ txt, color, nombre, exp });
    const dv = () => add(s.slice(20), C.dv, 'Dígito verificador', 'Control: sirve para detectar un error de tipeo en el código.');
    if (s.slice(2, 4) === '99') {
      add(s.slice(0, 2), C.dep, 'Departamento', 'San Rafael.');
      add('99', C.dis, 'Tipo posicional', 'No es un distrito. El 99 avisa que la parcela se numera por su posición, como en la zona bajo riego.');
      add(s.slice(4, 6), C.sec, 'Tercer par', `${PROB} Sección o distrito. En el cuadro del apunte, 99-00 es rural y 99 con sección es suburbana: este código lleva 11, aunque el uso registrado es rural.`);
      add(s.slice(6, 10), C.mz, 'Lámina y detalle', `${PROB} Lámina ${s.slice(6, 8)}, detalle ${s.slice(8, 10)}. No es una manzana.`);
      add(s.slice(10, 16), C.par, 'Posición en la lámina', `${s.slice(10, 13)} hacia el norte y ${s.slice(13, 16)} hacia el este, en pasos de 10 m desde el vértice de la lámina. Se verificó con las 1.682 nomenclaturas 17-99 de la ciudad.`);
      add(s.slice(16, 20), C.sub, 'Subparcela', 'Cero: no está en propiedad horizontal.');
      dv();
      return { g, tipo: 'Posicional (17-99)', exp: 'La parcela era parte del oasis regado y conserva esa numeración, aunque hoy está rodeada por la ciudad y dentro del Área Urbana.' };
    }
    if (s.slice(2, 9) >= '1400000' && s.slice(2, 4) !== '99' && s[9] === '6') {
      const e = s.slice(2, 9), n = s.slice(9, 16);
      const m = (x) => x.replace(/(\d)(?=(\d{3})+$)/g, '$1.');
      add(s.slice(0, 2), C.dep, 'Departamento', 'San Rafael.');
      add(e, C.dis, 'Coordenada Este', `${m(e)} m en Gauss-Krüger, Faja 2. El centroide medido en el SIG da ${p.CENT_E.toLocaleString('es-AR')} m.`);
      add(n, C.mz, 'Coordenada Norte', `${m(n)} m. El centroide medido en el SIG da ${p.CENT_N.toLocaleString('es-AR')} m.`);
      add(s.slice(16, 20), C.sub, 'Subparcela', n0(s.slice(16, 20)) === '0' ? 'Cero: no está en propiedad horizontal.' : `${PROB} Unidad ${n0(s.slice(16, 20))}: un valor distinto de cero indica propiedad horizontal.`);
      dv();
      return { g, tipo: 'Por coordenadas (CUIP, desde 2020)', exp: 'No hay distrito, sección ni manzana: el código es el lugar. Los «25-57-8436» que muestra el formato con guiones son pedazos de las dos coordenadas.' };
    }
    add(s.slice(0, 2), C.dep, 'Departamento', 'San Rafael.');
    add(s.slice(2, 4), C.dis, 'Distrito', 'Ciudad. Los distritos los fija el municipio por ordenanza.');
    add(s.slice(4, 6), C.sec, 'Sección', `Sección ${s.slice(4, 6)}: la divide Catastro (ATM).`);
    add(s.slice(6, 10), C.mz, 'Manzana', `Manzana ${s.slice(6, 10)} de esa sección.`);
    add(s.slice(10, 16), C.par, 'Parcela', `Parcela ${n0(s.slice(10, 16))} de la manzana, con numeración correlativa.`);
    add(s.slice(16, 20), C.sub, 'Subparcela', p.USO_REG === 'Propiedad horizontal' ? 'Cero: es la parcela madre. Cada unidad tendría su número (Dec.-Ley 507/63, art. 10).' : 'Cero: no está en propiedad horizontal.');
    dv();
    return { g, tipo: 'Urbana, por manzana', exp: `${SEG} Va de lo general a lo particular: departamento, distrito, sección, manzana y parcela.` };
  }
  function html(p) {
    const d = decodificar(p);
    return `<div class="nc">${d.g.map((x, i) => `<button type="button" data-g="${i}" style="background:${x.color}" title="${x.nombre}">${x.txt}</button>`).join('')}</div>` +
      `<p class="nc-tipo"><b>${d.tipo}.</b> ${d.exp}</p>` +
      `<ul class="nc-lista">${d.g.map((x, i) => `<li data-g="${i}"><code style="color:${x.color}">${x.txt}</code><span><b>${x.nombre}.</b> ${x.exp}</span></li>`).join('')}</ul>`;
  }
  return { decodificar, html };
})();
