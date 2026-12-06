# CONTEXTO DEL PROYECTO: App Zapatería (MVP)

## 1. Objetivo General
Crear una aplicación web mobile-first (sin instalación, directo en el navegador) para gestionar en tiempo real el inventario y los pedidos entre una bodega y múltiples locales de una zapatería. El objetivo es eliminar el uso de papel/Excel y agilizar la comunicación.

## 2. Stack Tecnológico (Estricto)
- **Frontend:** HTML5, Tailwind CSS (vía CDN) y JavaScript puro (Vanilla JS).
- **Sin compiladores:** No usar Node.js, React, Vue ni Webpack. Todo debe correr abriendo el HTML en el navegador.
- **Base de Datos:** Firebase (v10+ modular) exclusivamente para Firestore (tiempo real).
- **Almacenamiento de Fotos:** API de ImgBB (las fotos se comprimen en JS y se suben vía fetch; en Firestore solo se guarda la URL).
- **UI/UX:** Mobile-first, en español, colores claros e interfaz táctil.

## 3. Flujo de Usuarios y Vistas
La app cuenta con un login simple de 3 claves (sin correos).

### A. Vista Bodega (`bodega.html`)
- **Acceso:** Clave de Bodega.
- **Funcionalidades:**
  - Botón "Agregar par de zapatos": formulario con foto (comprimida), marca, color, tallas y cantidad.
  - Recibe pedidos de los locales en tiempo real (Firestore `onSnapshot`).
  - Reproduce una alerta de sonido cuando llega un pedido nuevo.
  - Puede cambiar el estado del pedido: "Bajando", "Entregado", "Agotado".

### B. Vista Local/Vendedores (`local.html`)
- **Acceso:** Clave de Local. Al entrar, selecciona de qué local escribe.
- **Funcionalidades:**
  - Ve el catálogo de zapatos subidos por la bodega en tiempo real.
  - Puede hacer un pedido seleccionando un zapato del catálogo, eligiendo talla y cantidad.
  - Botón "Pedir zapato no registrado": abre la cámara, comprime la foto, la sube a ImgBB y crea el pedido.
  - Ve el estado de sus pedidos en tiempo real.

### C. Vista Jefe (`login.html` -> acceso especial)
- **Acceso:** Clave de Jefe.
- **Funcionalidad:** Puede alternar libremente entre la vista de Bodega y la de Local.

## 4. Modelo de Datos (Firestore)
Para que el código sea consistente, usa estas colecciones:

**Colección: `zapatos`**
- `marca` (string)
- `color` (string)
- `tallas` (map/objeto, ej: `{"38": 2, "39": 1}`)
- `fotoUrl` (string)
- `creadoEn` (timestamp)
- `activo` (boolean)

**Colección: `pedidos`**
- `local` (string, ej: "Local 1")
- `zapatoId` (string, referenciado de la colección zapatos)
- `talla` (string)
- `cantidad` (number)
- `estado` (string: "pendiente", "bajando", "entregado", "agotado")
- `fotoUrl` (string, opcional, si es un zapato no registrado)
- `creadoEn` (timestamp)
- `actualizadoEn` (timestamp)

## 5. Reglas de Desarrollo para la IA
- Todo el código debe ser modular usando `<script type="module">`.
- El archivo de configuración de Firebase debe estar aislado en `js/firebase-config.js`.
- Manejo de errores visible para el usuario (usar `alert()` o toasts simples, sin librerías externas).
- La compresión de imágenes debe usar Canvas API y apuntar a < 1MB antes de enviar a ImgBB.