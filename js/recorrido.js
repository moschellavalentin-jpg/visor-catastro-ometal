/* Recorrido guiado: Parte 1 (tres preguntas) y Parte 2 (la propuesta). Cada paso prepara el mapa. */
'use strict';
window.addEventListener('visor:listo', ({ detail: V }) => {
  const { mapa } = V, caja = document.getElementById('recorrido'), boton = document.getElementById('b-recorrido');
  const RURAL = '17-99-11-1400-285453-0000-6';
  const P = [
    { p: 1, t: '138 parcelas en el borde de la ciudad', tema: 'manzana',
      x: 'B° Ometal Los Sauces y loteos vecinos: 10,62 hectáreas donde la ciudad avanzó sobre el oasis regado. La Parte 1 le hace tres preguntas a este catastro.' },
    { p: 1, t: '1. ¿Qué información tiene la parcela?', tema: 'manzana', nc: '0100-10',
      x: 'Se abre la 0100-10. El código va de lo general a lo particular: departamento, distrito, sección, manzana, parcela, subparcela y verificador. Con esa clave se juntan lo físico, lo jurídico y lo económico, que es lo que reúnen el certificado y la cédula catastral.' },
    { p: 1, t: '2. ¿Está al día?', consulta: 3,
      x: 'El 92 % coincide y hay 11 diferencias. El catastro se actualiza por la vía particular (cada mensura) y por la administrativa (relevamientos). El régimen catastral exige el estado parcelario vigente en cada transferencia, así que lo que no se transfiere se desactualiza. La imagen detecta la diferencia; la mensura la determina.' },
    { p: 1, t: '3. ¿Para qué más sirve?', consulta: 2,
      x: 'Para ubicar el riesgo. Con cuatro fuentes unidas a la parcela, 44 de las 104 construcciones (42 %) tienen vulnerabilidad media o alta. Están sobre todo en las manzanas 0093 y 0081.' },
    { p: 2, t: 'Lo que la provincia ya publica', consulta: 0, capas: ['cubiertas_ide'], cerca: ['0101-8', '0092-21'],
      x: 'La IDE Mendoza publica las cubiertas construidas con la misma nomenclatura. Dos casas, 0101-8 y 0092-21, figuran ahí con 309 y 197 m², y el padrón las tiene como baldío, con mejoras en $ 0. El dato existe, pero no volvió al registro.' },
    { p: 2, t: 'La misma clave une a dos organismos', tema: 'uso', nc: RURAL, capas: ['riego_dgi', 'limite_urbano'], todo: true,
      x: 'La parcela rural tiene un derecho de riego con código de cauce 4032. En la red que publica Irrigación, 4032 es la hijuela Los Sauces. Ese derecho es un objeto territorial legal; el trazado del canal, por sí solo, es un objeto territorial.' },
    { p: 2, t: 'Qué falta para un riesgo multifinalitario', tema: 'vuln',
      x: 'Riesgo = amenaza × exposición × vulnerabilidad − capacidad. Buena parte de los datos ya se publica. Faltan los decisivos por parcela: tipo constructivo, año y granizo. En el simulador están en gris.' },
    { p: 2, t: 'La propuesta', tema: 'ide',
      x: 'La IDE y el padrón salen de la misma fuente: uno no controla al otro. Las diferencias las encuentra un relevamiento independiente, como el que halló las naves de 0101-2. La propuesta es integrar lo publicado al registro, con metadatos y por la misma nomenclatura. Así, el catastro que hoy se usa para tributar también serviría para Defensa Civil, la producción, la obra pública y el ordenamiento. No reemplaza a ningún organismo: los articula.' },
  ];
  const TOCADAS = ['cubiertas_ide', 'riego_dgi', 'limite_urbano'];
  let k = -1;
  function ir(i) {
    V.soloYo('recorrido');
    k = Math.max(0, Math.min(P.length - 1, i));
    const s = P[k];
    V.limpiarConsulta();
    V.cerrarFicha();
    TOCADAS.forEach((c) => V.mostrar(c, (s.capas || []).includes(c)));
    caja.hidden = false;
    boton.classList.add('activo');
    caja.innerHTML = `<span class="parte${s.p === 2 ? ' p2' : ''}">${s.p === 1 ? 'Parte 1 · Hasta dónde llegó' : 'Parte 2 · Hasta dónde podría llegar'}</span> <span class="paso">${k + 1} de ${P.length}</span><h3>${s.t}</h3><p>${s.x}</p>` +
      `<div class="botones"><button data-a="ant"${k ? '' : ' disabled'}>← Anterior</button><button data-a="sig" class="principal">${k === P.length - 1 ? 'Terminar' : 'Siguiente →'}</button><button data-a="salir">Salir</button>` +
      `<div class="puntos">${P.map((r, j) => `<span data-j="${j}" class="${j === k ? 'activo' : ''}" title="${r.t}"></span>`).join('')}</div></div>`;
    if (s.consulta != null) V.consultar(s.consulta, true); else V.ponerTema(s.tema);
    const f = s.nc && V.buscar(s.nc);
    if (f) { if (V.movil()) V.marcar([f.properties.Nomenclatu]); else V.abrir(f, false); }
    const b = s.todo ? V.caja([...V.D.zona.features, f]) : s.cerca ? V.caja(s.cerca.map(V.buscar)) : f ? V.caja([f]) : V.ZONA;
    mapa.fitBounds(b, { padding: V.margen(caja), duration: 1200, maxZoom: f || s.cerca ? 17.6 : 17 });
  }
  function salir() {
    if (caja.hidden) return;
    caja.hidden = true;
    boton.classList.remove('activo');
    TOCADAS.forEach((c) => V.mostrar(c, false));
    V.limpiarConsulta();
  }
  V.registrar('recorrido', salir);
  boton.onclick = () => (caja.hidden ? ir(0) : salir());
  caja.addEventListener('click', (e) => {
    const { a, j } = e.target.dataset;
    if (a === 'ant') ir(k - 1);
    else if (a === 'sig') { if (k === P.length - 1) salir(); else ir(k + 1); } else if (a === 'salir') salir();
    else if (j != null) ir(Number(j));
  });
  document.addEventListener('keydown', (e) => {
    if (caja.hidden || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' && k < P.length - 1) ir(k + 1);
    else if (e.key === 'ArrowLeft' && k > 0) ir(k - 1);
    else if (e.key === 'Escape') salir();
  });
  if (V.q.get('paso')) ir(Number(V.q.get('paso')) - 1);
});
