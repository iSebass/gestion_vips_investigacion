/**
 * Sistema VIPS - Backend Google Apps Script
 * Sirve la aplicación web SPA (Single Page Application)
 */

function doGet(e) {
  // Retorna el archivo Index.html evaluado
  var html = HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('VIPS - UCEVA')
    .setFaviconUrl('https://www.uceva.edu.co/wp-content/uploads/2020/08/cropped-favicon-32x32.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  
  // Opción X-Frame-Options para permitir incrustar en sitios específicos si es necesario
  html.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return html;
}

/**
 * Función auxiliar para incluir archivos HTML dentro de otros (como CSS o JS)
 * @param {string} filename Nombre del archivo a incluir
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Ejemplo de función backend llamada desde el frontend
 * Retorna las métricas iniciales del dashboard
 */
function obtenerMetricasDashboard() {
  // Aquí se conectarían las hojas de Google Sheets para leer datos reales
  // Para la maqueta, retornamos datos dummy
  return {
    totalProductos: 1420,
    investigadoresActivos: 350,
    gruposInvestigacion: 45,
    proyectosCurso: 120
  };
}
