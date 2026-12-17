# Brava | Workwear — Catálogo corporativo web

Sitio estático del catálogo corporativo **Brava | Workwear · Colección White Diamond**, con navegación por diapositivas animadas (GSAP), visor de prendas Frente / Espalda / Lateral, guía de selección interactiva, guía de tallas y botón de descarga del catálogo en PDF.

No necesita compilación: es HTML, CSS y JavaScript puro, listo para GitHub + Netlify.

---

## Estructura

```
brava-workwear/
├── index.html                  ← todo el contenido del sitio (16 diapositivas)
├── 404.html
├── netlify.toml                ← configuración de Netlify (publica la raíz, cabeceras y caché)
├── robots.txt
├── site.webmanifest
├── README.md
└── assets/
    ├── css/
    │   ├── fonts.css           ← @font-face de Galano Grotesque + respaldo
    │   └── main.css            ← estilos y layouts
    ├── js/
    │   └── main.js             ← navegación, transiciones e interacciones
    ├── vendor/                 ← GSAP 3 (core, Observer, ScrollTrigger, SplitText)
    ├── fonts/                  ← aquí van los .woff2 de Galano (ver abajo)
    ├── pdf/
    │   └── Brava-Workwear-Catalogo-Corporativo.pdf
    └── img/
        ├── brand/              ← logotipos, favicon, imagen para redes (og-image.jpg)
        ├── icons/              ← íconos de tecnología
        ├── lifestyle/          ← fotografías de ambiente
        ├── products/           ← renders frente / espalda / lateral (WebP con transparencia)
        └── details/            ← acercamientos y botones
```

## Publicar en GitHub y Netlify

1. Crea un repositorio nuevo en GitHub (por ejemplo `brava-workwear-catalogo`).
2. Sube el contenido de esta carpeta (la raíz del repo debe contener `index.html` y `netlify.toml`):
   ```bash
   cd brava-workwear
   git init
   git add .
   git commit -m "Catálogo web Brava Workwear"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/brava-workwear-catalogo.git
   git push -u origin main
   ```
   También puedes arrastrar los archivos en github.com → *Add file → Upload files*.
3. En Netlify: **Add new site → Import an existing project → GitHub** y elige el repositorio.
4. Deja *Build command* vacío y *Publish directory* en `.` (ya viene en `netlify.toml`). Clic en **Deploy**.
5. Cada `git push` a `main` vuelve a publicar el sitio automáticamente.

## Tipografía Galano Grotesque

Galano Grotesque es una fuente comercial (René Bieder), así que **no se incluye**. Para activarla:

1. Consigue la licencia **web** de Galano Grotesque.
2. Copia estos archivos a `assets/fonts/` (respeta los nombres):
   - `GalanoGrotesque-Regular.woff2`
   - `GalanoGrotesque-Medium.woff2`
   - `GalanoGrotesque-SemiBold.woff2`
   - `GalanoGrotesque-Bold.woff2`
   - `GalanoGrotesque-ExtraBold.woff2`
3. Sube los cambios. No hay que tocar código.

Mientras no estén los archivos, el sitio usa Galano si el visitante la tiene instalada y, si no, **Outfit** (licencia OFL, incluida), una geométrica de proporciones parecidas. En la consola del navegador verás avisos 404 de esos cinco archivos hasta que los agregues; son inofensivos.

## Cómo funciona

- **Escritorio (≥1101 px de ancho y ≥620 px de alto):** modo presentación a pantalla completa. Navega con la rueda del mouse, el trackpad, las flechas del teclado, Re Pág / Av Pág, la barra de navegación lateral, los botones ↑ ↓ o el menú. Cada diapositiva tiene su propia URL (`/#polo-pro`, `/#guia-de-tallas`, etc.).
- **Móvil y tablet:** scroll vertical natural con animaciones de entrada al aparecer cada bloque.
- Respeta *prefers-reduced-motion* (las animaciones se desactivan si el usuario lo pide en su sistema).
- Las imágenes de cada diapositiva se cargan cuando la visitas (o la anterior/siguiente), para que la carga inicial sea ligera.

## Editar contenido

- **Textos:** directamente en `index.html`; cada diapositiva es un `<section class="slide">`.
- **Catálogo PDF:** reemplaza `assets/pdf/Brava-Workwear-Catalogo-Corporativo.pdf` conservando el nombre.
- **Imágenes:** reemplaza el archivo en `assets/img/...` con el mismo nombre. Para productos usa WebP o PNG con fondo transparente.
- **Animaciones:** los elementos con `data-a="lines" | "fade" | "clip" | "pop" | "stagger"` se animan al entrar; la lógica vive en `assets/js/main.js`.

## Probar localmente

```bash
cd brava-workwear
python3 -m http.server 8080
# abre http://localhost:8080
```

## Créditos técnicos

- [GSAP](https://gsap.com) 3 — animaciones (licencia estándar sin costo de GreenSock).
- Outfit — tipografía de respaldo (SIL Open Font License, ver `assets/fonts/OFL-Outfit.txt`).
