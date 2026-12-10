/* Textos, catálogo de capas y metadatos del visor. Las cifras salen del informe y del GeoPackage del trabajo. */
'use strict';
const IDE = 'https://ide.mendoza.gov.ar/server/rest/services/Hosted/';
const SEG = '<span class="etq seg">[Seguro]</span>', PROB = '<span class="etq prob">[Probable]</span>', SUP = '<span class="etq sup">[Suposición]</span>';
window.TX = {
  SEG, PROB, SUP,
  // ---------------------------------------------------------------- capas y metadatos
  capas: [
    { id: 'parcelas', titulo: 'Parcelas', fija: true, archivo: 'parcelas', n: 138, org: 'ATM, Dirección General de Catastro; relevamiento y análisis propios',
      fecha: 'Archivo del 12/08/2026 (la base no documenta su fecha de corte)', src: 'EPSG:5344 (POSGAR 2007 / Faja 2)', clave: 'Nomenclatura de 21 dígitos',
      falta: 'Tipo constructivo, año de la construcción, titulares (no se incluyen) y padrón municipal en 116 de 138 parcelas.', lic: 'Datos de ATM con cita de la fuente; campos derivados de elaboración propia.' },
    { id: 'etiquetas', titulo: 'Etiquetas con la nomenclatura', color: '#2B0A36', virtual: true, on: false },
    { id: 'manzanas', titulo: 'Manzanas', tipo: 'line', color: '#2B0A36', on: true, archivo: 'manzanas', n: 7, org: 'Elaboración propia sobre el parcelario de ATM', fecha: '2026', src: 'EPSG:5344',
      clave: 'Grupo «manzana» de la nomenclatura', falta: 'Es una agrupación por código, no un objeto registrado por sí mismo.', lic: 'Elaboración propia, con cita.' },
    { id: 'zona', titulo: 'Área de estudio', tipo: 'line', color: '#00A33C', on: true, archivo: 'zona', n: 1, org: 'Elaboración propia (KMZ)', fecha: '2026', src: 'WGS 84, reproyectado a EPSG:5344', clave: 'Superposición espacial',
      falta: 'Sigue ejes de calle: no es un límite legal.', lic: 'Elaboración propia, con cita.' },
    { id: 'limite_urbano', titulo: 'Límite del Área Urbana (tramo)', tipo: 'line', color: '#D81B60', on: false, archivo: 'limite_urbano', n: 2, org: 'Ordenanza 12.998 (San Rafael), art. 4', fecha: 'Norma de 2018; ejes de calle consultados en 2026',
      src: 'EPSG:5344', clave: 'Superposición espacial', falta: 'El texto legal describe el límite por ejes de calle. Acá se dibujó solo el tramo del entorno, sobre ejes de OpenStreetMap.', lic: '© colaboradores de OpenStreetMap (ODbL) y texto legal.' },
    { id: 'cubiertas_ide', titulo: 'Cubiertas construidas (IDE Mendoza)', tipo: 'fill', color: '#FF6F00', on: false, archivo: 'cubiertas_ide', n: 236, org: 'IDE Mendoza, capa «Cubiertas_San_Rafael»', url: IDE + 'Cubiertas_San_Rafael/FeatureServer',
      fecha: 'Consulta: 10/12/2026. Última edición del servicio: 14/01/2025. La fecha de captura no está en la capa.', src: 'EPSG:3857 en el servicio', clave: 'Nomenclatura de 21 dígitos',
      falta: 'Los campos «autoridad», «zona» y «última actualización» vienen vacíos. No trae tipo constructivo, plantas ni año. No registra las naves de 0101-2.', lic: 'La capa no declara licencia: uso académico con cita de la fuente.' },
    { id: 'riego_dgi', titulo: 'Red de riego (Irrigación, por IDE)', tipo: 'line', color: '#0277BD', on: false, archivo: 'riego_dgi', n: 16, org: 'Departamento General de Irrigación, en IDE Mendoza («Red_de_Riego_DGI»)', url: IDE + 'Red_de_Riego_DGI/FeatureServer',
      fecha: 'Consulta: 10/12/2026. Última edición: 29/12/2025; cada tramo trae su fecha.', src: 'EPSG:3857 en el servicio', clave: 'Código de cauce (el 4032 figura también en el riego de la parcela rural)',
      falta: 'No trae el ancho de la servidumbre ni la lista de parcelas que sirve cada cauce.', lic: 'La capa no declara licencia: uso académico con cita de la fuente.' },
    { id: 'canales_osm', titulo: 'Canales y desagües (OpenStreetMap)', tipo: 'line', color: '#26A69A', on: false, archivo: 'canales_osm', n: 14, org: 'OpenStreetMap', fecha: 'Consulta de octubre de 2026', src: 'WGS 84', clave: 'Superposición espacial',
      falta: 'Sin nombre ni código de cauce. Es un objeto territorial, no legal.', lic: '© colaboradores de OpenStreetMap, ODbL 1.0.' },
    { id: 'cuenca', titulo: 'Cuenca de aporte (1,76 km²)', tipo: 'fill', color: '#5C6BC0', on: false, archivo: 'cuenca', n: 1, org: 'Elaboración propia sobre Copernicus DEM GLO-30 (método D8)', fecha: '2026', src: 'EPSG:5344', clave: 'Superposición espacial',
      falta: 'El modelo de 30 m no ve cordones, alcantarillas ni acequias.', lic: 'Copernicus DEM © DLR y Airbus, provisto por la Unión Europea y la ESA.' },
    { id: 'lineas_mt', titulo: 'Líneas de media tensión (IDE Mendoza)', tipo: 'line', color: '#C62828', on: false, archivo: 'lineas_mt', n: 31, org: 'EDEMSA, en IDE Mendoza', url: IDE + encodeURIComponent('Líneas_eléctricas_Media_Tensión_EDEMSA') + '/FeatureServer',
      fecha: 'Consulta: 10/12/2026. Última edición: 24/02/2026.', src: 'EPSG:3857 en el servicio', clave: 'Superposición espacial', falta: 'No trae la franja de seguridad ni la servidumbre.', lic: 'La capa no declara licencia: uso académico con cita de la fuente.' },
    { id: 'calles', titulo: 'Calles', tipo: 'line', color: '#8D8D8D', on: false, archivo: 'calles', n: 57, org: 'OpenStreetMap', fecha: 'Consulta de octubre de 2026', src: 'WGS 84', clave: 'Superposición espacial',
      falta: 'El pavimento solo figura en dos avenidas; no trae jurisdicción.', lic: '© colaboradores de OpenStreetMap, ODbL 1.0.' },
    { id: 'equipamiento', titulo: 'Equipamiento (5 km)', tipo: 'circle', color: '#00695C', on: false, archivo: 'equipamiento', n: 143, org: 'OpenStreetMap; rutas con OSRM', fecha: 'Consulta de octubre de 2026', src: 'WGS 84', clave: 'Distancia',
      falta: 'OpenStreetMap no registra todos los establecimientos.', lic: '© colaboradores de OpenStreetMap, ODbL 1.0.' },
    { id: 'radios', titulo: 'Radios censales 2022', tipo: 'line', color: '#6D4C41', on: false, archivo: 'radios', n: 34, org: 'INDEC, Censo 2022; cartografía de Rodríguez y De Grande (CONICET)', fecha: 'Mayo de 2022', src: 'EPSG:5344', clave: 'Radio censal: no baja a la parcela',
      falta: 'El dato social es del radio: las 138 parcelas comparten el mismo valor.', lic: 'INDEC, con cita de la fuente.' },
  ],
  otrosMeta: [
    ['Zona, sub-área, FOS y FOT por parcela', 'IDE Mendoza, «parcelas_indicadores_urbanos_san_rafael_v2»', IDE + 'parcelas_indicadores_urbanos_san_rafael_v2/FeatureServer', 'Consulta: 10/12/2026. Última edición: 20/08/2026.', 'Nomenclatura', 'Una de las 138 parcelas no tiene sub-área. Muchos campos dicen «sin información disponible».'],
    ['Zona sísmica', 'IDE Mendoza, «Zonificación_Sísmica», e INPRES-CIRSOC 103 (2018), anexo A', IDE + encodeURIComponent('Zonificación_Sísmica') + '/FeatureServer', 'Consulta: 10/12/2026. Última edición: 03/01/2025.', 'Superposición espacial', 'El reglamento reparte el departamento entre zona 2 y zona 3. El área cae en la 3. No hay microzonificación publicada para San Rafael.'],
    ['Amenazas climáticas de los oasis', 'IDE Mendoza, «Amenazas_climáticas_de_los_oasis_»', IDE + encodeURIComponent('Amenazas_climáticas_de_los_oasis_') + '/FeatureServer', 'Consulta: 10/12/2026. Última edición: 16/04/2025.', 'Superposición espacial', 'Es una lista (escasez hídrica, zonda, granizo, heladas, olas de calor) para todo el oasis, sin intensidad ni frecuencia.'],
    ['Serie de imágenes 2010–2025', 'Esri World Imagery Wayback (Maxar/Vantor), en línea', 'https://livingatlas.arcgis.com/wayback/', 'Once fechas de toma', 'Superposición espacial', 'Corrimientos de 1 a 3,2 m entre imágenes. El visor no guarda copias.'],
  ],
  // ---------------------------------------------------------------- lo que no se sabe
  noSeSabe: [
    ['De qué está hecha cada casa', 'Ni el padrón ni la IDE publican el tipo constructivo. Por eso la vulnerabilidad del trabajo es indirecta: usa si la casa ya existía en 2010 y si la obra está registrada. No es una evaluación estructural.'],
    ['De qué año es', 'En 39 parcelas la construcción ya estaba en la imagen de noviembre de 2010, pero no se sabe si es anterior al código sismorresistente de 1987.'],
    ['Cuánto granizo cae en cada parcela', 'Los daños se denuncian ante Contingencias Climáticas y se difunden por distrito o departamento. La IDE solo dice que el granizo es una amenaza del oasis.'],
    ['Si la amenaza cambia de una parcela a otra', 'En 10 hectáreas, la zona sísmica y la lluvia son las mismas para todos. No hay microzonificación sísmica ni freatímetros publicados para este sector.'],
    ['De cuándo son las cubiertas de la IDE', 'La capa trae vacío el campo de última actualización. Se sabe cuándo se editó el servicio (14/01/2025), no cuándo se tomó el dato.'],
    ['Por qué no coinciden las fuentes', 'La IDE ve construidas 0101-8 y 0092-21, y el padrón las tiene con mejoras en $ 0. Al revés, la IDE no registra las naves de 0101-2. Sin una mensura o una inspección, la imagen detecta, pero no determina.'],
    ['Qué franja afecta cada cauce o línea', 'Hay trazados de hijuelas y de media tensión, pero no el ancho de la servidumbre. Sin ese dato no se puede decir qué parte de una parcela está restringida.'],
    ['Lo que el trabajo no había mirado', 'La IDE Mendoza no se consultó durante el trabajo integrador. La sub-área de la ordenanza, que en el informe quedó sin determinar, estaba publicada ahí: 75 parcelas en urbano no consolidado, 62 en consolidado y 1 sin información.'],
  ],
  como: [
    ['Un identificador', 'Todo se une por la nomenclatura de 21 dígitos: el parcelario, el padrón, el relevamiento, el riesgo y también dos capas de la IDE Mendoza. Donde no hay nomenclatura, se une por superposición en el mismo marco de referencia, POSGAR 2007 / Faja 2.'],
    ['Registro frente a realidad', 'Cada una de las 138 parcelas se miró sobre la imagen actual y sobre once imágenes de 2010 a 2025. Coinciden 127 (92 %) y 11 tienen alguna diferencia.'],
    ['Vulnerabilidad', 'Alta: obra en curso. Media: ya existía en 2010 o no está registrada. Baja: posterior a 2010 y registrada. El resultado es 44 de 104 construcciones (42 %) con vulnerabilidad media o alta.'],
    ['Cruce con la IDE', 'Se sumó la superficie de las cubiertas que llevan la nomenclatura de la parcela y caen dentro de ella. Por debajo de 30 m² no se cuenta, porque son bordes corridos de la casa vecina. El cruce no modifica ningún resultado del trabajo.'],
  ],
  glosario: [
    ['Nomenclatura', 'Código único de la parcela. En Mendoza tiene 21 dígitos.'], ['CUIP', 'Nomenclatura desde 2020: usa las coordenadas del baricentro de la parcela.'],
    ['Estado parcelario', 'Ubicación, límites y medidas de la parcela (Ley 26.209, art. 5).'], ['Certificado catastral', 'Documento que acredita el estado parcelario. Sin él no hay escritura ni inscripción definitiva.'],
    ['Objeto territorial', 'Porción del territorio con condiciones homogéneas, por ejemplo el trazado de un canal.'], ['Objeto territorial legal', 'Objeto territorial con causa jurídica, por ejemplo una zona fijada por ordenanza.'],
    ['FOS y FOT', 'Cuánto del terreno se puede ocupar y cuánto se puede construir en total.'], ['IDE', 'Infraestructura de datos espaciales: datos, estándares, metadatos y acuerdos para compartirlos.'],
  ],
  // ---------------------------------------------------------------- línea de tiempo: versión de Wayback que muestra cada fecha de toma
  tiempo: [
    ['2010-11-09', 4222, 'Solo está construido el frente sobre Servando Butti. Unas 39 parcelas edificadas (28 %).'],
    ['2011-11-27', 10768, 'Aparecen las primeras viviendas sobre Av. Roca.'],
    ['2017-05-16', 18063, 'Unas 25 casas nuevas en el interior, en las manzanas 0100, 0101 y 0081. La casa de 0101-17 ya está.'],
    ['2018-08-28', 15045, 'Sigue el crecimiento dentro del loteo 17-67255.'],
    ['2019-08-17', 1049, 'Empieza la etapa de mayor densificación.'],
    ['2020-05-07', 51313, 'La manzana 0100 se completa sobre Platero y Casnati.'],
    ['2021-02-18', 47471, 'Marcas de máquina sobre el remanente 0092-22.'],
    ['2022-04-07', 64776, 'La esquina de Champagnat y Cayetano Silva todavía está vacía.'],
    ['2022-10-03', 32553, 'Empieza la obra de 0092-21, en esa esquina.'],
    ['2024-04-23', 49999, 'El barrio consolidado contrasta con el remanente y la parcela rural.'],
    ['2025-04-07', 3692, 'Es la última imagen del archivo. Para 2026, seis parcelas registradas como baldío tienen una construcción o una obra.'],
  ],
  acerca: 'Este visor acompaña el trabajo final de Catastro Territorial (Ingeniería en Agrimensura, Universidad Juan Agustín Maza). La Parte 1 muestra hasta dónde llegó el Trabajo Integrador. La Parte 2 es una propuesta: hasta dónde podría llegar el mismo catastro si los datos que ya se publican volvieran al registro.',
};
window.TX.informe = '<h2>Informe</h2><p>El informe completo se entrega a la cátedra. No está en este sitio porque incluye fotos de Google Street View y mosaicos de Google y Esri, que no se pueden volver a publicar.</p>' +
  '<h3>Parte 1: hasta dónde llegó el trabajo</h3><dl><dt>¿Qué información tiene la parcela?</dt><dd>Identificación, aspectos físico, jurídico y económico, y riego.</dd><dt>¿Está al día?</dt><dd>Coincide el 92 % y hay 11 diferencias. En la manzana 0100, el SIG difiere 0,11 % del catastro; las mediciones sobre imagen, entre 1 y 3 %.</dd><dt>¿Para qué más sirve?</dt><dd>Para ubicar el riesgo: el 42 % de lo construido tiene vulnerabilidad media o alta.</dd></dl>' +
  '<h3>Parte 2: hasta dónde podría llegar</h3><p>Mendoza publica buena parte de su información catastral, pero sale de la misma fuente que el registro y no lo controla. Las diferencias las encuentra un relevamiento independiente: en la zona de estudio, las naves de 0101-2 no figuran ni en la IDE ni en el padrón. Además, lo publicado casi no tiene metadatos y faltan los datos decisivos.</p><p>En la zona rural, las mejoras figuran en $ 0 por el método de valuación y no por falta de registro (apunte de la materia, sección 3.2.4).</p><p>Es una propuesta, no un análisis nuevo.</p>';
window.TX.ayuda = [
  ['Clic en una parcela', 'abre su ficha, con la nomenclatura separada y explicada'], ['Tema de las parcelas', 'cambia lo que muestran los colores'], ['Consultas', 'marcan las parcelas que cumplen una condición; otro clic las apaga'],
  ['N.C.', 'busca por manzana y parcela (0100-10) o por los 21 dígitos'], ['2010–2026', 'cambia la imagen de fondo por fecha'], ['Simulador', 'combina los factores del riesgo con los pesos que elijas'], ['3D', 'levanta cada parcela según su avalúo'],
];
