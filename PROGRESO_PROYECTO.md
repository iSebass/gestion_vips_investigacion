# Registro de Progreso - Sistema de Gestión Investigativa VIPS

Este documento mantiene el historial de decisiones, arquitectura y progreso del desarrollo del sistema. Puede ser utilizado como bitácora para retomar el contexto en cualquier momento y como material de apoyo para reuniones de equipo.

## 📌 Contexto del Proyecto
Desarrollo de una plataforma para administrar la producción investigativa y académica de la institución, gestionar grupos de investigación y hacer seguimiento a semilleros, proyectos y compromisos.

**Arquitectura y Stack Tecnológico Aprobado:**
- **Backend/API:** Python con FastAPI.
- **ORM:** SQLModel (modelos y validaciones con Pydantic integradas).
- **Base de Datos:** PostgreSQL (alojada en Supabase).
- **Autenticación:** Supabase Auth para gestión de roles (RBAC).
- **Almacenamiento de Archivos (Híbrido):** Soportes físicos (PDFs) en Google Drive institucional. La base de datos solo almacenará la columna `url_soporte`.
- **Estrategia para Producción:** Se abandonó la idea de JSONB. En su lugar se optó por un modelo estructurado **"Herencia de Tablas" (Class Table Inheritance)**. Hay una tabla maestra `productos` (campos transversales) y tablas hijas específicas por subtipología (Ej: `gnc_articulos`), garantizando alta normalización y reportes rápidos.
- **Frontend (Futuro):** Next.js con Tailwind CSS (diseño moderno tipo Glassmorphism y dashboard analítico).

---

## 🚀 Fases de Desarrollo

### ✅ Fase 1: Arquitectura Base Normalizada (Refactorización)
**Estado:** Completado
**Detalles de lo realizado:**
- **Purga y Reestructuración:** Se eliminó la estructura inicial para dar paso a un modelo altamente normalizado.
- Se implementaron 4 entidades core en `models.py`:
  - **`Institucion`**: Para mapear UCEVA y otras instituciones aliadas o externas.
  - **`Investigador`**: Relacionado de N:1 con Institución. 
  - **`GrupoInvestigacion`**: Incorporando metadatos robustos (`url_minciencias`, `lineas_de_investigacion`). Renombrado identificador a `codigo_grupo`.
  - **`InvestigadorGrupo`**: Tabla intermedia N:M equipada con `rol`, `horas_dedicacion` y `estado_en_grupo`.
- **Poblado Automático (Seed):** Se migró con éxito la data de **466 investigadores y grupos** desde los archivos JSON, inyectando todo a la base de datos Supabase en vivo.

### ✅ Fase 2: Módulo GNC (Generación de Nuevo Conocimiento)
**Estado:** Completado
**Detalles de lo realizado:**
- **Catálogos:** Se crearon las tablas `tipologias` y `subtipologias` para regir el modelo. Se cargaron exitosamente las listas curadas para GNC, FRH, PASC, DTeI y DP (Depurando el error histórico del Excel original).
- **Modelo Híbrido Estructurado (Class Table Inheritance):**
  - **`productos`**: Tabla transversal con ID, título, fecha y vinculación a Grupo (`grupo_id`).
  - **Hijas GNC:** `gnc_articulos`, `gnc_libros`, `gnc_capitulos`. Se crearon físicamente en BD permitiendo campos independientes.
  - **`autores_productos`**: Tabla intermedia N:M apuntando a la maestra `productos`. Previene conteos duplicados.
- **Poblado GNC:** Se desarrolló e implementó el script `seed_gnc.py` que:
  - Migró exitosamente cientos de artículos, libros y capítulos desde el Excel oficial hacia la arquitectura hija/padre.
  - Creó automáticamente autores no existentes bajo el flag **"Externo"**.

### ⏳ Fase 3: Resto de Tipologías (FRH, DTeI, PASC, DP)
**Estado:** En progreso
**Detalles de lo realizado (FRH y DTeI):**
- **Arquitectura N:M:** Se implementó una relación de Muchos a Muchos entre Grupos y Productos (`grupos_productos`), permitiendo que investigaciones intergrupales se unifiquen en un solo registro de producto con coautorías de distintos grupos.
- **Modelo FRH (Trabajos de Grado):** Se creó la tabla `frh_trabajos_grado` heredando de `productos`. Se implementó script multi-hoja (`seed_frh.py`).
- **Modelo DTeI (Desarrollo Tecnológico):** Se creó la tabla `dtei_productos` con sus campos extra. Se implementó script multi-hoja (`seed_dtei.py`) el cual migró Softwares, Conceptos Técnicos, etc., solventando problemas de codificación.

*En espera:* 
*   **PASC (Apropiación Social):** Se trabajará una vez se defina el dataset final.
*   **DP (Demás Productos):** El usuario se encuentra depurando el dataset, debido al gran volumen de columnas dispares (Emisora, ISBN, DOI, etc.). Se retomará la integración cuando este proceso manual finalice.

### ✅ Fase 4: Frontend (React) e Integración de Google Drive
**Estado:** Completado / En Iteración Constante
**Detalles de lo realizado:**
- **Formularios y Dashboard:** Se montó la estructura base del Frontend y formularios dinámicos para la carga de productos que cambian los campos requeridos según la Tipología/Subtipología seleccionada.
- **Manejo de "Productos Adicionales":** Se implementó una lógica de backend para crear "Entregables Comodín" cuando un investigador sube un Producto Adicional (fuera de compromisos) pero asociado a un Radicado (Proyecto Interno). Esto permite mantener la integridad del modelo relacional.
- **Google Drive Auth (Solución a Cuota de 0 bytes):**
  - **Problema encontrado:** Las Cuentas de Servicio (Service Accounts) en el Google Workspace Institucional (`@uceva.edu.co`) no cuentan con cuota de almacenamiento individual (0 bytes), por lo que las subidas de archivos desde el bot lanzaban `HttpError 403: storageQuotaExceeded`.
  - **Solución implementada:** Se migró de usar Cuenta de Servicio a usar **Autenticación OAuth 2.0 (App de Escritorio)**. El sistema autentica directamente a la cuenta del usuario/administrador vía `client_secret.json`, obteniendo el `token.json` persistente y subiendo archivos sin consumir cuota delegada, usando el Drive del propio usuario.
  - **Nomenclatura de Archivos:** El backend renombra el archivo en el aire con el formato estándar `[TIPOLOGIA]-[RADICADO]-[AÑO].pdf` y guarda el link público en la base de datos (campo `url_soporte`).
