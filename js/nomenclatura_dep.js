/* Decodificador de nomenclatura para todo el departamento. Misma lógica y colores que el de la zona de estudio (nomenclatura.js), con los cinco tipos que aparecen. */
'use strict';
(function (raiz) {
  const C = { dep: '#6A1B9A', dis: '#1565C0', sec: '#00796B', mz: '#B45309', par: '#C2185B', sub: '#546E7A', dv: '#212121' };
  const PROB = '<span class="etq prob">[Probable]</span>';
  const DIS = { '01': 'Ciudad', '02': '25 de Mayo', '03': 'Las Paredes', '04': 'El Cerrito', '05': 'Cuadro Nacional', '06': 'Goudge', '07': 'La Llave', '08': 'Monte Comán', '09': 'Real del Padre', 10: 'Villa Atuel', 11: 'Cañada Seca', 12: 'Las Malvinas', 13: 'Rama Caída', 14: 'Cuadro Benegas', 15: 'Jaime Prats', 16: 'Punta del Agua', 17: 'El Sosneado', 26: 'El Nihuil' };
  const miles = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, '.');
  const num = (s) => String(parseInt(s, 10));
  // las coordenadas tienen que caer dentro del departamento: así no se confunde con el distrito 26 (El Nihuil)
  function tipo(s) {
    const e = Number(s.slice(2, 9)), n = Number(s.slice(9, 16));
    if (e >= 2395000 && e <= 2705000 && n >= 6015000 && n <= 6400000) return 'cuip';
    if (s.slice(2, 4) === '99') return s.slice(4, 6) === '00' ? 'rural' : 'suburbana';
    return s.slice(4, 6) === '88' ? 'secano' : 'urbana';
  }
  function decodificar(s) {
    const t = tipo(s), g = [], add = (txt, color, nombre, exp) => g.push({ txt, color, nombre, exp });
    const sub = () => add(s.slice(16, 20), C.sub, 'Subparcela', Number(s.slice(16, 20)) ? `${PROB} Unidad ${num(s.slice(16, 20))} de una propiedad horizontal.` : 'Cero: no identifica una unidad de propiedad horizontal.');
    const dv = () => add(s.slice(20), C.dv, 'Dígito verificador', 'Control: sirve para detectar un error de tipeo.');
    add(s.slice(0, 2), C.dep, 'Departamento', s.slice(0, 2) === '17' ? 'San Rafael.' : 'El código es de otro departamento, aunque la capa la incluye en San Rafael.');
    if (t === 'cuip') {
      add(s.slice(2, 9), C.dis, 'Coordenada Este', `${miles(s.slice(2, 9))} m, en Gauss-Krüger, Faja 2.`);
      add(s.slice(9, 16), C.mz, 'Coordenada Norte', `${miles(s.slice(9, 16))} m.`);
      sub(); dv();
      return { t, g, nombre: 'Por coordenadas (CUIP, desde 2020)', exp: 'No hay distrito, sección ni manzana: el código es el lugar donde está la parcela.' };
    }
    if (t === 'rural' || t === 'suburbana') {
      add('99', C.dis, 'Tipo posicional', 'No es un distrito. Avisa que la parcela se numera por su posición.');
      add(s.slice(4, 6), C.sec, t === 'rural' ? 'Rural' : 'Sección', t === 'rural' ? 'El 00 indica una parcela rural.' : `${PROB} Sección ${s.slice(4, 6)}. En el cuadro del apunte, el 99 con sección corresponde a una suburbana.`);
      add(s.slice(6, 10), C.mz, 'Lámina y detalle', `${t === 'rural' ? '' : PROB + ' '}Lámina ${s.slice(6, 8)}, detalle ${s.slice(8, 10)}. No es una manzana.`);
      add(s.slice(10, 16), C.par, 'Posición en la lámina', `${s.slice(10, 13)} hacia el norte y ${s.slice(13, 16)} hacia el este, desde el vértice de la lámina.`);
      sub(); dv();
      return { t, g, nombre: t === 'rural' ? 'Rural, posicional (17-99-00)' : 'Posicional con sección (17-99)', exp: 'Se usa en la zona bajo riego y sus bordes. No cuenta parcelas: las ubica en una lámina.' };
    }
    const d = DIS[s.slice(2, 4)];
    add(s.slice(2, 4), C.dis, 'Distrito', d ? `${d}. Los distritos los fija el municipio por ordenanza.` : `Distrito ${s.slice(2, 4)}.`);
    if (t === 'secano') {
      add('88', C.sec, 'Secano', 'Indica una parcela sin derecho de riego.');
      add(s.slice(6, 10), C.mz, 'Manzana', `${PROB} No identifica una manzana urbana.`);
      add(s.slice(10, 16), C.par, 'Parcela', 'Número de la parcela.');
      sub(); dv();
      return { t, g, nombre: 'Secano (tercer par 88)', exp: 'Corresponde a las tierras sin riego, fuera del oasis.' };
    }
    add(s.slice(4, 6), C.sec, 'Sección', `Sección ${s.slice(4, 6)}: la divide Catastro (ATM).`);
    add(s.slice(6, 10), C.mz, 'Manzana', `Manzana ${s.slice(6, 10)} de esa sección.`);
    add(s.slice(10, 16), C.par, 'Parcela', `Parcela ${num(s.slice(10, 16))} de la manzana.`);
    sub(); dv();
    return { t, g, nombre: 'Urbana, por manzana', exp: 'Va de lo general a lo particular: departamento, distrito, sección, manzana y parcela.' };
  }
  const formato = (s) => { const d = decodificar(s); return d.g.map((x) => x.txt).join('-'); };
  function html(s) {
    const d = decodificar(s);
    return `<div class="nc">${d.g.map((x, i) => `<button type="button" data-g="${i}" style="background:${x.color}" title="${x.nombre}">${x.txt}</button>`).join('')}</div><p class="nc-tipo"><b>${d.nombre}.</b> ${d.exp}</p>` +
      `<ul class="nc-lista">${d.g.map((x, i) => `<li data-g="${i}"><code style="color:${x.color}">${x.txt}</code><span><b>${x.nombre}.</b> ${x.exp}</span></li>`).join('')}</ul>`;
  }
  const api = { tipo, decodificar, formato, html };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.NCD = api;
})(typeof window !== 'undefined' ? window : globalThis);
