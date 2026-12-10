/* Parámetros, metadatos y textos del Panel San Rafael. */
'use strict';
window.PT = (function () {
  const I = 'https://ide.mendoza.gov.ar/server/rest/services/Hosted/', CAM = 'https://geonode-cam.marketsis.com.ar/catalogue/#/dataset/258', e = encodeURIComponent;
  const H = [
    ['sis', 'Sismo', 'Aceleración de la zona sísmica (0,15 g en la 2; 0,25 g en la 3) sobre la de la zona 4.', 'Uniforme dentro de cada zona del reglamento: no distingue suelos.'],
    ['fuego', 'Incendios rurales y forestales', 'Incendios de Defensa Civil a menos de 1 km de cada construcción, por año (2018-2024).', ''],
    ['cauce', 'Cercanía a cauces', 'Parcelas construidas a menos de 200 m de un curso de agua del IGN.', ''],
    ['raf', 'Viento fuerte', 'Días por año con ráfagas de 60 km/h o más (reanálisis 1995-2024).', 'Uniforme en todo el distrito: un punto por distrito.'],
    ['hel', 'Heladas tardías', 'Días bajo cero entre septiembre y noviembre, por año (reanálisis 1995-2024).', 'Uniforme en todo el distrito: un punto por distrito.'],
    ['tecno', 'Tecnológica', 'Parcelas cerca de alta tensión (50 m), estaciones de servicio (100 m), ductos (100 m) o industrias (200 m).', ''],
    ['gra', 'Granizo', 'Frecuencia según la red de granizómetros (2017): alta en 4 distritos y menor en 3. Los otros 11 no tienen dato.', 'Uniforme en todo el distrito. Donde no hay dato, no suma ni resta.'],
  ];
  const GRIS = [
    ['Viento zonda', 'La IDE lo nombra como amenaza del oasis, sin intensidad ni frecuencia.'],
    ['Tormentas eléctricas', 'No se encontró una estadística pública por distrito.'],
    ['Napa freática', 'La capa de pozos de Irrigación no publica el nivel del agua.'],
  ];
  const E = [['pob', 'Población', 'Censo 2022, repartido entre las construcciones del radio.'], ['m2', 'Superficie cubierta', 'La mayor entre la IDE y el padrón.'], ['ha_cult', 'Superficie cultivada', 'Parcelas con uso «propiedad cultivada» en el padrón.']];
  const V = [['ivs', 'Vulnerabilidad social', 'Censo 2022 por radio: NBI, cobertura de salud, edad y materiales.'], ['pnr', 'Construcciones no registradas', 'Con cubierta en la IDE, sin mejoras y sin superficie cubierta en el padrón.']];
  const C = [['c_hosp', 'Cercanía a hospital o clínica', 'Distancia en línea recta.'], ['c_bomb', 'Cercanía a bomberos', 'Distancia en línea recta.'], ['c_pav', 'Cercanía a la red pavimentada', 'Rutas de la IDE y calles con pavimento declarado en OpenStreetMap.']];
  const meta = [
    ['Parcelario y padrón', 'Colegio de Agrimensura (IDE-CAM), con datos de ATM', 'no', CAM, 'Publicada el 07/10/2026', 'Sin fecha de corte, resumen ni licencia. Se pidieron solo campos no personales.'],
    ['Parcelas con riego', 'IDE-CAM, «parcelario_irrigado»', 'no', 'https://geonode-cam.marketsis.com.ar/catalogue/', 'Sin fecha del dato', 'No trae superficie empadronada ni tipo de derecho.'],
    ['Cubiertas construidas', 'Dirección General de Catastro, en IDE Mendoza', 'si', I + 'Cubiertas_San_Rafael/FeatureServer', 'Edición 14/01/2025. Solo el 22 % de los registros trae fecha (21/12/2022)', 'Cubre el 81 % de lo que el padrón registra como construido. Faltan El Sosneado y Punta del Agua.'],
    ['Distritos', 'IDE Mendoza', 'si', I + 'Distritos/FeatureServer', 'Edición 13/01/2025', 'Sin norma de creación de cada límite.'],
    ['Clasificación del territorio', 'IDE Mendoza (2017)', 'si', I + e('Clasificación_del_Territorio') + '/FeatureServer', 'Edición 03/01/2025', 'Es anterior a la Ordenanza 12.998, de 2018. No separa las áreas naturales.'],
    ['Oasis', 'IDE Mendoza', 'si', I + 'Oasis/FeatureServer', 'Edición 29/10/2026', 'Sin método declarado.'],
    ['Zona sísmica', 'IDE Mendoza (límites) e INPRES-CIRSOC 103, tabla 3.1 (valores)', 'si', I + e('Zonificación_Sísmica') + '/FeatureServer', 'Edición 03/01/2025; reglamento de 2018', 'La capa dice 0,18 g para la zona 2 y el reglamento vigente, 0,15 g. Se usó el reglamento.'],
    ['Incendios', 'Defensa Civil, en IDE Mendoza', 'si', I + 'Novedades_Defensa_Civil/FeatureServer', 'Edición 31/07/2025; eventos de 2018 a 2024', 'Registra lo avisado: puede haber menos registros donde vive menos gente.'],
    ['Cursos de agua', 'IGN, en IDE Mendoza', 'si', I + 'Cursos_de_agua/FeatureServer', 'Edición 02/01/2025', 'Escala regional. Sin línea de ribera ni caudales.'],
    ['Alta tensión, ductos, estaciones de servicio e industrias', 'IDE Mendoza', 'si', I + e('Líneas_de_Alta_Tensión') + '/FeatureServer', 'Ediciones entre 2025 y 2026', 'Las distancias de 50, 100 y 200 m son un criterio propio.'],
    ['Heladas y viento', 'Reanálisis ERA5, por Open-Meteo', 'no', 'https://open-meteo.com/en/docs/historical-weather-api', '1995-2024', 'Celdas de varios kilómetros: suaviza los extremos.'],
    ['Granizo', 'M. Peña, centro de operaciones de San Rafael, en Diario UNO', 'no', 'https://www.diariouno.com.ar/san-rafael/hay-cuatro-distritos-cae-granizo-frecuencia-mediciones-31012017_SJG6Ou_zyr', '31/01/2017', 'Mide frecuencia, no daño. En algunos distritos habla de «parte»: acá se aplica al distrito completo.'],
    ['Población y vulnerabilidad social', 'INDEC, Censo 2022, por Source Cooperative; radios de la IDE Mendoza', 'si', 'https://source.coop/nlebovits/censo-argentino', 'Mayo de 2022', 'No baja a la parcela.'],
    ['Salud y bomberos', 'IDE Mendoza', 'si', I + 'Efectores_de_salud/FeatureServer', 'Edición 08/01/2025', 'No indica complejidad ni dotación.'],
    ['Pavimento', 'IDE Mendoza (rutas) y OpenStreetMap (calles)', 'no', 'https://www.openstreetmap.org', 'OpenStreetMap del 10/12/2026', 'Muchas calles urbanas pavimentadas no tienen el dato cargado.'],
    ['Microcuencas de los piedemontes', 'IADIZA, en IDE Mendoza', 'si', I + 'Microcuencas_de_los_piedemontes/FeatureServer', 'Edición 06/01/2026', 'Consultada y no usada: clasifica en alto, medio y bajo, pero no dice qué mide.'],
  ];
  const como = '<h2>Cómo se calcula</h2><p class="formula">Riesgo = amenaza × exposición × vulnerabilidad − capacidad</p>' +
    '<ol><li><b>Cada parcela recibe sus indicadores.</b> Por nomenclatura, cuando la fuente la trae, o por superposición.</li><li><b>Se agregan.</b> Cada distrito, sección o radio toma el promedio, la mediana o la suma de sus parcelas construidas.</li>' +
    '<li><b>Se llevan a una escala de 0 a 1.</b> Es el percentil: 0,8 significa que la unidad supera al 80 % de las de su nivel. El sismo usa la aceleración del reglamento y el granizo, dos escalones.</li>' +
    '<li><b>Se combinan con tus pesos.</b> La amenaza, la exposición, la vulnerabilidad y la capacidad son promedios ponderados. Con la influencia en 0, la exposición o la vulnerabilidad dejan de pesar.</li>' +
    '<li><b>Se normaliza de 0 a 100.</b> El 0 es la unidad más baja del grupo, no ausencia de riesgo.</li></ol>' +
    '<h3>Qué es una construcción no registrada</h3><p>Una parcela con 30 m² o más de cubierta en la IDE que en el padrón no tiene mejoras ni superficie cubierta. Son 378 en el departamento, el 0,8 % de las 46.449 con cubierta publicada. Mirar solo las mejoras en $ 0 daría 7.019, pero sería un error: en la zona rural el padrón valúa en bloque, sin separar terreno y mejoras.</p>' +
    '<p><b>Es un piso.</b> La IDE y el padrón salen de Catastro: no son fuentes independientes. Lo que falta en las dos, como las naves de la parcela 0101-2, solo lo encuentra un relevamiento por imagen o en campo.</p>' +
    '<h3>Robustez</h3><p>Como los pesos son una elección, se probaron 1.000 combinaciones al azar. La robustez dice en qué porcentaje la unidad quedó entre el 20 % más alto. Si es mayor a 90, la zona es crítica casi sin importar los pesos.</p>';
  const limites = '<h2>Limitaciones</h2><dl><dt>Es un orden, no una medida</dt><dd>Sirve para decidir dónde mirar primero. No estima daños ni probabilidades.</dd>' +
    '<dt>Por distrito, la Ciudad queda última</dt><dd>El índice compara condiciones promedio. La Ciudad tiene más gente, pero también más servicios y respuesta. Para ver sus zonas críticas hay que bajar a sección o radio.</dd>' +
    '<dt>No hay antigüedad ni tipo constructivo</dt><dd>En el barrio, la antigüedad se leyó casa por casa en las imágenes. A esta escala no se puede automatizar con datos publicados.</dd>' +
    '<dt>Hay amenazas uniformes</dt><dd>El sismo es igual en toda la zona del reglamento, y el viento, las heladas y el granizo, en todo el distrito. Dentro de un distrito no diferencian un radio de otro.</dd>' +
    '<dt>Faltan datos en algunos distritos</dt><dd>Si menos del 60 % de lo registrado tiene cubierta en la IDE, el porcentaje de no registradas queda sin dato. Ahí la vulnerabilidad usa solo el censo. Esas unidades llevan una †.</dd>' +
    '<dt>La sección no cubre lo rural</dt><dd>La nomenclatura posicional (99) y la de secano (88) no tienen sección. Para esas zonas hay que usar el distrito o el radio.</dd>' +
    '<dt>Las distancias son en línea recta</dt><dd>En el secano y la montaña el recorrido real es bastante más largo.</dd>' +
    '<dt>Hay indicadores que se parecen</dt><dd>La capacidad y los servicios comparten la cercanía al pavimento. Por eso, para buscar alto riesgo con baja capacidad se usa el riesgo sin restar la capacidad.</dd></dl>';
  const clases = { U: 'Urbano', I: 'Interfase', R: 'Rural irrigado', N: 'Rural no irrigado' };
  const valor = ['', 'menos de $ 2.500', '$ 2.500 a 4.000', '$ 4.000 a 5.500', '$ 5.500 a 8.000', '$ 8.000 o más'];
  return { H, GRIS, E, V, C, meta, como, limites, clases, valor };
})();
