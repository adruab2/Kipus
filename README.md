# Kipus — Tablero Comunitario de Talleres Educativos y Culturales

Aplicación móvil desarrollada con **React Native** y **Expo** que centraliza talleres educativos, artísticos, tecnológicos y culturales en un único tablero comunitario. Funciona como un mural digital abierto donde cualquier miembro registrado puede publicar sus propios talleres, descubrir actividades cercanas e inscribirse en ellas, respaldado por un sistema de moderación en tres capas y persistencia en la nube con **Supabase**.

---

## Características Principales

### 1. Arquitectura de Roles y Propiedad de Contenido
- **Miembro de la Comunidad (`usuario`):**
  - Explora el tablero público de talleres e inscribe o cancela su participación mediante un modal de confirmación integrado.
  - Publica sus propios talleres con fotografía, fecha, ubicación y bibliografía recomendada.
  - Edita o elimina **únicamente los talleres de su autoría** (validado tanto en la interfaz mediante `creado_por` como en la base de datos mediante políticas *Row-Level Security*).
  - Reporta anuncios que incumplan las normas de la comunidad.
- **Administrador (`admin`):**
  - Supervisa la bandeja de **Moderación** con los talleres reportados u ocultos automáticamente.
  - Puede aprobar y restaurar anuncios al tablero (`Todo en orden`) o eliminarlos definitivamente.
  - Gestiona cuentas de usuario y asignación de roles desde la pestaña **Usuarios**.

### 2. Sistema de Moderación en 3 Capas
1. **Filtro preventivo automático (`src/utils/moderacion.js`):** Valida el título, categoría, sede y descripción antes de enviar datos a Supabase, bloqueando lenguaje ofensivo, spam o contenido prohibido.
2. **Moderación comunitaria con auto-ocultamiento:** Los usuarios pueden reportar publicaciones inapropiadas mediante una función controlada en PostgreSQL (`reportar_evento`). Al acumular **2 reportes**, el anuncio pasa automáticamente a `oculto = true` y sale del tablero público.
3. **Revisión administrativa y trazabilidad:** Cada taller está vinculado al `id` autenticado de su creador (`creado_por`), permitiendo auditoría y restauración desde el panel de administración.

### 3. Funcionalidades Nativas del Dispositivo
- **Cámara y Galería (`expo-image-picker`):** Captura directa de fotografías con la cámara del dispositivo o selección desde la galería con recorte 16:9.
- **Geolocalización GPS y Selector Manual (`expo-location` + `react-native-webview`):**
  - Captura automática de coordenadas GPS actuales con geocodificación inversa.
  - Selector interactivo en mapa (Leaflet / OpenStreetMap) con barra de búsqueda de lugares y ajuste manual de pin.
  - Apertura directa de la ubicación del taller en **Google Maps / Apple Maps** desde la vista de detalle.
- **Notificaciones Locales Instantáneas (`expo-notifications`):**
  - Canal nativo configurado en Android (`kipus-talleres-instantaneo`) con sonido y alerta inmediata (`trigger: null`) al confirmar una inscripción o publicar un nuevo taller.
  - Navegación directa a los detalles del taller (`DetalleEvento`) al pulsar la notificación desde la bandeja del sistema.
  - Complementado con confirmación modal (`ConfirmacionInscripcionModal`) y aviso flotante animado dentro de la interfaz (`BannerNotificacion`).

### 4. Integración de API Externa
- **Open Library Search API:** En los formularios de creación y edición, el botón **«Generar recomendación»** consulta en tiempo real libros relacionados con la categoría del taller para sugerir bibliografía complementaria.

---

## Tecnologías Utilizadas

- **Frontend Móvil:** React Native, Expo SDK, React Navigation (Stack + Bottom Tabs)
- **Backend y Base de Datos:** Supabase (PostgreSQL, Supabase Auth con JWT, Row-Level Security, RPC Functions)
- **Almacenamiento Local / Caché Offline:** AsyncStorage
- **APIs Externas:** Open Library API (`openlibrary.org`), Nominatim / OpenStreetMap

---

## Estructura del Proyecto

```text
Kipus-main/
├── App.js                                    # Navegación principal (Stack + Tabs) y listener de notificaciones
├── src/
│   ├── components/
│   │   ├── BannerNotificacion.js             # Aviso flotante animado dentro de la app
│   │   ├── BotonAccion.js                    # Botón reutilizable con variantes visuales
│   │   ├── ConfirmacionInscripcionModal.js   # Modal de confirmación de inscripción/cancelación
│   │   └── TarjetaEvento.js                  # Tarjeta de taller con acciones según rol y autoría
│   ├── context/
│   │   └── EventoContext.js                  # Estado global, sesión JWT, CRUD Supabase y moderación
│   ├── hooks/
│   │   └── useLibroRecomendado.js            # Hook auxiliar para consultas bibliográficas
│   ├── screens/
│   │   ├── PantallaLogin.js                  # Inicio de sesión
│   │   ├── PantallaRegistro.js               # Registro de nuevos miembros
│   │   ├── PantallaInicio.js                 # Tablero principal, filtros y bandeja de moderación
│   │   ├── PantallaCrearEvento.js            # Publicación de talleres (Cámara, GPS, Mapa, API)
│   │   ├── PantallaEditarEvento.js           # Edición de talleres propios o moderados
│   │   ├── PantallaDetalleEvento.js          # Detalle, mapa externo, inscripción y reporte
│   │   ├── PantallaGestionUsuarios.js        # Administración de perfiles y roles (Admin)
│   │   └── PantallaPerfil.js                 # Datos de cuenta y cierre de sesión
│   ├── services/
│   │   └── supabase.js                       # Cliente configurado de Supabase
│   ├── utils/
│   │   ├── logger.js                         # Trazabilidad y medición de operaciones
│   │   ├── moderacion.js                     # Filtro preventivo de contenido
│   │   └── notificaciones.js                 # Gestión de permisos, canal Android y alertas instantáneas
│   └── theme.js                              # Paleta de colores institucional
├── .env.example                              # Plantilla de variables de entorno
└── package.json
```

---

## Instalación y Ejecución Local

1. **Clonar el repositorio:**
   ```bash
   git clone <URL_DE_TU_REPOSITORIO>
   cd Kipus-main
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto basado en `.env.example`:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=tu_url_de_supabase
   EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anon_de_supabase
   ```

4. **Iniciar el servidor de desarrollo:**
   ```bash
   npx expo start --tunnel -c
   ```
   Escanea el código QR con la aplicación **Expo Go** en tu dispositivo Android o iOS.

---

## Esquema de Base de Datos (Supabase)

- **`perfiles`:** `id` (UUID, FK a `auth.users`), `nombre`, `correo`, `rol` (`'usuario'` | `'admin'`), `creado_en`.
- **`eventos`:** `id` (UUID), `titulo`, `fecha`, `categoria`, `imagen`, `acerca_de`, `consejo`, `ubicacion_nombre`, `latitud`, `longitud`, `creado_por` (UUID), `reportes` (integer), `oculto` (boolean), `creado_en`.
- **`inscripciones`:** `id` (UUID), `usuario_id` (UUID), `evento_id` (UUID), `creado_en`.
- **Función RPC `reportar_evento(p_evento_id uuid)`:** Incrementa de forma atómica el contador de reportes y oculta automáticamente el anuncio al alcanzar 2 reportes.