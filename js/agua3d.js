/* Dos tarjetas: el agua (canales, hijuelas, desagües y cuenca) y las parcelas en altura según su avalúo. */
'use strict';
window.addEventListener('visor:listo', ({ detail: V }) => {
  const { mapa, nf } = V;

  // ---------------------------------------------------------------- agua
  const agua = document.getElementById('agua'), bA = document.getElementById('b-agua');
  const CAPAS = ['cuenca', 'riego_dgi', 'canales_osm'];
  const rural = V.PAR.find((x) => x.properties.RIEGO_CAUCE);
  const verCuenca = () => mapa.fitBounds(V.caja(V.D.cuenca.features), { padding: V.margen(agua), duration: 1000 });
  function abrirA() {
    V.soloYo('agua');
    V.limpiarConsulta();
    agua.innerHTML = '<h3>El agua</h3><p>El terreno baja alrededor del 1 % hacia el este. La cuenca de aporte tiene 1,76 km² y llega 3,6 km al oeste. Con una lluvia diaria de 52 mm, la esperable cada 10 años, escurrirían hacia el área entre 27.000 y 46.000 m³.</p>' +
      '<p class="rotulo">Es una estimación con un modelo de elevación de 30 m. No es un estudio hidráulico.</p>' +
      `<h4>Un canal, dos miradas</h4><p>OpenStreetMap dibuja líneas sin nombre. Irrigación publica la hijuela Los Sauces con código <b>4032</b>, el mismo que figura en el derecho de riego de la parcela rural, a ${nf(rural.properties.DIST_4032_M)} m.</p>` +
      '<p>El trazado es un objeto territorial. Se vuelve legal con la servidumbre o el padrón de Irrigación.</p>' +
      '<div class="botones"><button data-a="cuenca">Ver la cuenca</button><button data-a="rural" class="principal">Ver la parcela con riego</button><button data-a="salir">Cerrar</button></div>';
    agua.hidden = false;
    bA.classList.add('activo');
    CAPAS.forEach((c) => V.mostrar(c, true));
    verCuenca();
  }
  function cerrarA() {
    if (agua.hidden) return;
    agua.hidden = true;
    bA.classList.remove('activo');
    CAPAS.forEach((c) => V.mostrar(c, false));
    V.marcar([]);
  }
  V.registrar('agua', cerrarA);
  bA.onclick = () => (agua.hidden ? abrirA() : cerrarA());
  agua.addEventListener('click', (e) => {
    const a = e.target.dataset.a;
    if (a === 'salir') cerrarA();
    else if (a === 'cuenca') verCuenca();
    else if (a === 'rural') {
      V.marcar([rural.properties.Nomenclatu]);
      if (!V.movil()) V.abrir(rural, false);
      mapa.fitBounds(V.ZONA, { padding: V.margen(agua), duration: 1000 });
    }
  });

  // ---------------------------------------------------------------- 3D
  const t3 = document.getElementById('tresd'), b3 = document.getElementById('b-3d');
  const MODOS = {
    mej: ['Avalúo de mejoras', 'MEJ_C', 'Las parcelas con mejoras en $ 0 quedan al ras del suelo. Las rojas están construidas según la IDE y, aun así, no se levantan.'],
    vm2: ['Valor fiscal por m²', 'VM2_C', 'Los lotes chicos con mucha construcción quedan más altos. El remanente y la parcela rural, casi planos.'],
  };
  let modo = 'mej', temaPrevio = null;
  function pintar() {
    const [, campo, nota] = MODOS[modo];
    const m = Math.max(...V.PAR.map((f) => Number(f.properties[campo]) || 0));
    mapa.setPaintProperty('par-3d', 'fill-extrusion-height', ['*', 70, ['/', ['to-number', ['get', campo], 0], m]]);
    t3.innerHTML = `<h3>Parcelas en altura</h3><div class="pest">${Object.entries(MODOS).map(([k, x]) => `<button data-m="${k}" class="${k === modo ? 'activo' : ''}">${x[0]}</button>`).join('')}</div><p>${nota}</p>` +
      `<p class="nota">La altura muestra la clase de avalúo, de 1 a 5, no los metros del edificio. El color sigue el tema elegido en el panel.</p><div class="botones"><button data-a="salir">Cerrar</button></div>`;
  }
  function abrir3() {
    V.soloYo('tresd');
    V.limpiarConsulta();
    temaPrevio = V.tema();
    V.ponerTema('ide');
    pintar();
    t3.hidden = false;
    b3.classList.add('activo');
    mapa.setLayoutProperty('par-3d', 'visibility', 'visible');
    mapa.setLayoutProperty('par-relleno', 'visibility', 'none');
    mapa.easeTo({ center: V.ZONA.getCenter(), zoom: V.movil() ? 15 : 16.5, pitch: 55, bearing: 130, duration: 1400 });
  }
  function cerrar3() {
    if (t3.hidden) return;
    t3.hidden = true;
    b3.classList.remove('activo');
    mapa.setLayoutProperty('par-3d', 'visibility', 'none');
    mapa.setLayoutProperty('par-relleno', 'visibility', 'visible');
    V.ponerTema(temaPrevio);
    mapa.easeTo({ pitch: 0, bearing: 0, duration: 800 });
  }
  V.registrar('tresd', cerrar3);
  b3.onclick = () => (t3.hidden ? abrir3() : cerrar3());
  t3.addEventListener('click', (e) => {
    if (e.target.dataset.m) { modo = e.target.dataset.m; pintar(); } else if (e.target.dataset.a === 'salir') cerrar3();
  });

  if (V.q.get('agua')) abrirA();
  if (V.q.get('tresd')) abrir3();
});
