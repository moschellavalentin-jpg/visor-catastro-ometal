# Catastro Ometal · visor

Visor web de 138 parcelas del B° Ometal Los Sauces y loteos vecinos (San Rafael, Mendoza). Trabajo final de Catastro Territorial, Ingeniería en Agrimensura, Universidad Juan Agustín Maza.

**En línea:** https://moschellavalentin-jpg.github.io/visor-catastro-ometal/

## Qué tiene

- **Decodificador de nomenclatura:** un clic en cualquier parcela separa y explica los 21 dígitos, incluidos los casos 17-99 (posicional) y 17-25 (por coordenadas).
- **Ficha de la parcela:** por aspecto, o partida en Registro de la Propiedad y Catastro, con el certificado catastral como nexo.
- **Temas y consultas:** registro frente a realidad, vulnerabilidad sísmica, uso, valor fiscal por m², manzana, cruce con la IDE Mendoza y sub-área de la ordenanza.
- **Línea de tiempo:** once imágenes de 2010 a 2025, en línea desde Esri World Imagery Wayback.
- **Simulador de riesgo:** amenaza × exposición × vulnerabilidad − capacidad. Es una simulación con valores supuestos. En gris, los datos que no se publican por parcela.
- **Agua y 3D:** cauces y cuenca de aporte; parcelas en altura según su avalúo.
- **Metadatos, autocrítica y descargas** de cada capa.

## Panel San Rafael

`panel.html` lleva la idea a todo el departamento: 82.303 parcelas, agregadas por distrito, sección y radio censal, con un simulador exploratorio de riesgo, ranking de zonas críticas, filtros, 3D, análisis de equidad y metadatos. Los pesos son una elección y el resultado es un orden relativo. Las amenazas sin dato público aparecen en gris.

Con la unidad «Parcela» se ve cada una (`datos/panel/parcelas.pmtiles`, generado con GDAL). De lejos aparecen las rurales grandes y, al acercarse, las urbanas; desde el zoom 13 están todas. Cada ficha tiene su nomenclatura decodificada, la zona, si está edificada o sin registrar, la clase de valor y los objetos territoriales que la afectan. El riesgo es el de su radio censal: no se calcula por parcela.

## Datos

Consultados el 10/12/2026. **Oficiales:** IDE Mendoza, INDEC (Censo 2022) e IGN. **No oficiales:** parcelario y padrón de ATM por IDE-CAM (Colegio de Agrimensura), OpenStreetMap (ODbL), ERA5, Copernicus DEM y dos notas de prensa sobre granizo (Lucha Antigranizo, 2017, y Contingencias Climáticas, 2026; la segunda no entra en el cálculo). La fuente, la fecha y el sistema de referencia de cada capa están en «Cómo se hizo» y, para el panel, en «Metadatos».

No se publican titulares, matrícula, folio, asiento, padrones, número de puerta ni montos de avalúo. Tampoco fotos de Street View ni copias de imágenes satelitales.

## Sin instalar nada

Descargar el repositorio y abrir `ABRIR_VISOR.bat` (Windows). Las imágenes de fondo necesitan internet; las parcelas y las fichas, no.

Trabajo académico: no es cartografía oficial ni reemplaza al certificado catastral. Usa MapLibre GL JS y PMTiles (BSD de 3 cláusulas) y Open Sans (Apache 2.0). Luca Valentín Moschella.
