# Zapatería MVP 👟

Aplicación web **mobile-first** para gestionar en tiempo real el inventario y los pedidos entre una **bodega** y varios **locales** de una zapatería. Sustituye el papel y el Excel por un catálogo compartido y pedidos instantáneos.

No requiere instalación ni compilación: es HTML, Tailwind CSS (CDN) y JavaScript puro, con Firebase Firestore como base de datos en tiempo real e ImgBB para las fotos.

## Vistas

| Archivo | Rol | Funciones |
| --- | --- | --- |
| `index.html` | Acceso | Login por clave. Redirige según el rol (local, bodega o jefe). |
| `bodega.html` | Bodega | Agrega zapatos con foto y cantidades por talla (18 a 46, para niños y adultos); recibe pedidos en tiempo real con alerta sonora y cambia su estado. |
| `local.html` | Local / Vendedor | Consulta el catálogo con buscador por marca/color y filtro por talla, hace pedidos por talla y cantidad, pide zapatos no registrados con foto y sigue el estado de sus pedidos. |

**Claves de prueba** (definidas en `js/login.js`):

- Local: `local123`
- Bodega: `bodega123`
- Jefe: `jefe123` (puede alternar entre ambas vistas)

## Estructura del proyecto

```
.
├── index.html            # Página de entrada (login)
├── bodega.html
├── local.html
├── css/
│   └── styles.css        # Estilos personalizados (complementan Tailwind)
├── js/
│   ├── firebase-config.js
│   ├── utils.js          # Helpers + compresión de imagen y subida a ImgBB
│   ├── login.js
│   ├── bodega.js
│   └── local.js
├── assets/
├── README.md
└── .gitignore
```

## Ejecutar en local

Los módulos ES (`<script type="module">`) y las peticiones a Firestore requieren servirse por HTTP; abrir los archivos con `file://` no funciona. Elige una opción:

```bash
# Python 3 (ya instalado en la mayoría de sistemas)
python3 -m http.server 8000

# o con Node.js
npx serve .
```

Luego abre <http://localhost:8000> en el navegador.

## Configuración

- **Firebase:** las credenciales del proyecto están en `js/firebase-config.js`. Para usar otro proyecto de Firebase, reemplaza el objeto `firebaseConfig` y habilita Firestore.
- **ImgBB:** la API key usada para subir fotos está en `js/utils.js` (`IMGBB_KEY`). Cámbiala si usas otra cuenta.
- **Dominio autorizado:** si restringiste la API key por referente en Google Cloud Console, agrega `https://<usuario>.github.io/*` a la lista de sitios permitidos.
- **Seguridad:** las claves de acceso son de prueba y viven en el JavaScript del cliente, por lo que no constituyen autenticación real. La API key de Firebase también es pública por diseño; protege los datos con las **reglas de seguridad de Firestore**.


## Tecnologías

- HTML5 + Tailwind CSS vía CDN
- JavaScript vanilla (ES Modules), sin build step
- Firebase v10+ modular (Firestore con `onSnapshot`)
- API de ImgBB para almacenar fotos (comprimidas en el cliente con Canvas, < 1 MB)

## Despliegue en GitHub Pages

1. Sube el repositorio a GitHub (ver comandos más abajo).
2. Ve a **Settings → Pages**.
3. En **Build and deployment → Source**, elige **Deploy from a branch**.
4. Selecciona la rama **`main`** y la carpeta **`/ (root)`**.
5. Guarda y espera unos minutos. La app quedará en `https://<usuario>.github.io/<repo>/`.

## Modelo de datos (Firestore)

**`zapatos`**: `marca`, `color`, `tallas` (mapa `{"38": 2}`), `fotoUrl`, `creadoEn`, `activo`.

**`pedidos`**: `local`, `zapatoId`, `talla`, `cantidad`, `estado` (`pendiente` | `bajando` | `entregado` | `agotado`), `fotoUrl` (opcional), `creadoEn`, `actualizadoEn`.
