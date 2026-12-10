/* Línea de tiempo: once imágenes de Esri World Imagery Wayback, en vivo (no se guardan copias).
   Resalta las parcelas que el padrón registra como baldío y hoy están construidas o en obra. */
'use strict';
window.addEventListener('visor:listo', ({ detail: V }) => {
  const { mapa, T } = V, caja = document.getElementById('tiempo'), boton = document.getElementById('b-tiempo');
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fecha = (s) => { const [a, m, d] = s.split('-'); return `${Number(d)} ${MES[m - 1]} ${a}`; };
  const ULT = T.tiempo.length - 1;
  let i = 0, reloj = null;
  function poner(k) {
    i = k;
    const [f, r, x] = T.tiempo[k];
    mapa.getSource('wayback').setTiles([V.WB(r)]);
    caja.querySelector('.fecha').textContent = fecha(f);
    caja.querySelector('.txt').textContent = x;
    caja.querySelector('input').value = k;
    caja.querySelectorAll('.marcas button').forEach((b, j) => b.classList.toggle('activo', j === k));
  }
  function parar() {
    clearInterval(reloj);
    reloj = null;
    const b = caja.querySelector('[data-a=play]');
    if (b) b.textContent = '▶ Pasar';
  }
  function abrir() {
    V.soloYo('tiempo');
    V.limpiarConsulta();
    caja.innerHTML = '<div class="cab"><span class="fecha"></span><span class="txt"></span><button data-a="play" class="play">▶ Pasar</button><button class="cerrar" data-a="salir" title="Cerrar">×</button></div>' +
      `<input type="range" min="0" max="${ULT}" step="1" value="0" aria-label="Fecha de la imagen"><div class="marcas">${T.tiempo.map(([f], k) => `<button data-k="${k}">${f.slice(5, 7)}/${f.slice(0, 4)}</button>`).join('')}</div>` +
      `<p class="pie">Con borde amarillo, las ${V.BALDIO_EDIF.length} parcelas que el padrón registra como baldío y hoy tienen una construcción o una obra. Imagen: Esri World Imagery Wayback (Maxar/Vantor), con corrimientos de 1 a 3 m.</p>`;
    caja.hidden = false;
    boton.classList.add('activo');
    mapa.setPaintProperty('par-relleno', 'fill-opacity', 0);
    mapa.setPaintProperty('par-borde', 'line-color', '#FFFFFF');
    mapa.setLayoutProperty('b-wayback', 'visibility', 'visible');
    V.marcar(V.BALDIO_EDIF);
    mapa.resize();
    poner(0);
    mapa.fitBounds(V.ZONA, { padding: 20, duration: 800 });
  }
  function salir() {
    if (caja.hidden) return;
    parar();
    caja.hidden = true;
    boton.classList.remove('activo');
    mapa.setPaintProperty('par-relleno', 'fill-opacity', 0.62);
    mapa.setPaintProperty('par-borde', 'line-color', '#1F1F1E');
    mapa.setLayoutProperty('b-wayback', 'visibility', 'none');
    V.marcar([]);
    mapa.resize();
  }
  V.registrar('tiempo', salir);
  boton.onclick = () => (caja.hidden ? abrir() : salir());
  caja.addEventListener('input', (e) => { parar(); poner(Number(e.target.value)); });
  caja.addEventListener('click', (e) => {
    const { a, k } = e.target.dataset;
    if (a === 'salir') salir();
    else if (k != null) { parar(); poner(Number(k)); } else if (a === 'play') {
      if (reloj) { parar(); return; }
      e.target.textContent = '❚❚ Pausa';
      if (i === ULT) poner(0);
      reloj = setInterval(() => { if (i >= ULT) parar(); else poner(i + 1); }, 2400);
    }
  });
  const n = Number(V.q.get('tiempo'));
  if (n) { abrir(); poner(Math.min(n, ULT + 1) - 1); }
});
