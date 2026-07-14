/**
 * DICCIONARIO HARDCODED DE TIPOLOGÍAS (MinCiencias)
 * Utilizado para popular selects dependientes en el frontend.
 */
const dicTipologias = {
  "Generación de Nuevo Conocimiento": [
    "Artículos de Investigación", 
    "Libros", 
    "Capítulos de Libro", 
    "Patentes", 
    "Variedades Vegetales y Animales"
  ],
  "Desarrollo Tecnológico e Innovación": [
    "Diseño Industrial", 
    "Esquema de Circuito Integrado", 
    "Software", 
    "Planta Piloto", 
    "Prototipo Industrial",
    "Concepto Técnico",
    "Empresa de Base Tecnológica"
  ],
  "Apropiación Social": [
    "Estrategias Pedagógicas", 
    "Comunicación Social del Conocimiento", 
    "Circulación de Conocimiento Especializado",
    "Participación Ciudadana en CTeI"
  ],
  "Formación del Recurso Humano": [
    "Tesis de Doctorado", 
    "Trabajo de Grado de Maestría", 
    "Trabajo de Grado de Pregrado", 
    "Proyectos de I+D",
    "Proyectos de Extensión",
    "Apoyo a Programas de Formación"
  ],
  "Divulgación Pública": [
    "Publicaciones no especializadas", 
    "Producciones de contenido digital", 
    "Desarrollos web",
    "Eventos científicos"
  ]
};

/**
 * MOCK DE GOOGLE APPS SCRIPT PARA DESARROLLO LOCAL
 */
const mockGas = {
  obtenerMetricasDashboard: function() {
    console.warn("Ejecutando mock local de obtenerMetricasDashboard");
    setTimeout(() => {
      renderDashboard({
        totalProductos: 1420,
        investigadoresActivos: 350,
        gruposInvestigacion: 45,
        proyectosCurso: 120
      });
    }, 500);
  }
};

/**
 * SPA LOGIC (Navegación Simple)
 */
document.addEventListener('DOMContentLoaded', () => {
  // Inicialización
  initApp();
});

function initApp() {
  console.log("Iniciando SPA VIPS...");
  
  // Cargar métricas del dashboard
  if (typeof google !== 'undefined' && google.script) {
    // Entorno GAS real
    google.script.run
      .withSuccessHandler(renderDashboard)
      .withFailureHandler(showError)
      .obtenerMetricasDashboard();
  } else {
    // Entorno local
    mockGas.obtenerMetricasDashboard();
  }
    
  // Configurar event listeners de navegación
  setupNavigation();
}

function renderDashboard(metricas) {
  if(document.getElementById('stat-productos')) {
    document.getElementById('stat-productos').innerText = metricas.totalProductos;
    document.getElementById('stat-investigadores').innerText = metricas.investigadoresActivos;
    document.getElementById('stat-grupos').innerText = metricas.gruposInvestigacion;
    document.getElementById('stat-proyectos').innerText = metricas.proyectosCurso;
  }
}

function showError(error) {
  console.error("Error desde Apps Script:", error);
  // Aquí se puede agregar una alerta de Toast de Bootstrap
}

function setupNavigation() {
  const navLinks = document.querySelectorAll('.nav-link[data-page]');
  const pages = document.querySelectorAll('.page-view');
  
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Remover active state de todos los links
      navLinks.forEach(l => l.classList.remove('active'));
      
      // Añadir active state al link clickeado
      link.classList.add('active');
      
      // Ocultar todas las páginas
      pages.forEach(page => {
        page.classList.add('d-none');
        // Quitar fade-in
        page.classList.remove('fade-in');
      });
      
      // Mostrar página objetivo con animación
      const targetId = link.getAttribute('data-page');
      const targetPage = document.getElementById(targetId);
      if (targetPage) {
        targetPage.classList.remove('d-none');
        // Pequeño timeout para permitir que se aplique la clase fade
        setTimeout(() => {
          targetPage.classList.add('fade-in');
        }, 50);
      }
      
      // En móviles, cerrar el sidebar si se hace click
      if(window.innerWidth <= 768) {
         document.getElementById('sidebarMenu').classList.remove('show');
      }
    });
  });
}

// Lógica para togglear el sidebar en móviles
function toggleSidebar() {
  document.getElementById('sidebarMenu').classList.toggle('show');
}
