# NODO · Sistema de diseño editorial de hardware

Dirección visual y sistema de tokens de **NODO**, tienda online chilena de accesorios para Mac con compatibilidad verificada modelo por modelo. Los tokens viven en [`styles/tokens.css`](styles/tokens.css) y la escala tipográfica en [`styles/text.css`](styles/text.css).

## 1. Concepto

- **Galería + Obsidiana + Aluminio estudio**: alternancia de alto contraste entre bandas oscuras en negro obsidiana (`#0d0e11`), páginas claras en blanco galería (`#f5f5f3`) y recuadros de fotografía/visor 3D en gris aluminio neutro frío (`#e4e7ec`).
- **La etiqueta de prueba es la firma**: cada afirmación de compatibilidad lleva su etiqueta técnica en `Martian Mono` (`PROBADO`, `SEGÚN FICHA`, `CON CONDICIÓN`, `POR VERIFICAR`) con fuente y fecha verificable.
- **Veracidad estricta**: sin escasez artificial, sin reseñas fabricadas y sin reclamos de compatibilidad universal.

## 2. Paleta y contraste (WCAG AA/AAA)

| Token | Valor | Rol | Contraste |
| --- | --- | --- | --- |
| `--p-bg` | `#f5f5f3` | Fondo principal galería | Tinta `#0d0e11` **17.7:1** |
| `--p-surface` | `#e9ebef` | Superficies elevadas / estados activos | Tinta **16.1:1** |
| `--n-studio` | `#e4e7ec` | Fondo estudio para fotos WebP y escenario 3D | Fusión `multiply` limpia |
| `--n-paper` | `#ffffff` | Campos, tarjetas, popups y cajones | Tinta **19.3:1** |
| `--p-ink` | `#0d0e11` | Tinta principal y botones primarios sobre claro | — |
| `--p-muted` | `#52565e` | Texto secundario sobre claro | **7.0:1** sobre `--p-bg` |
| `--p-accent` | `#1d6376` | Etiquetas verificadas e indicador técnico | Blanco **6.54:1** |
| `--n-accent-text` | `#165161` | Enlaces y etiquetas pequeñas sobre claro | **8.12:1** sobre `--p-bg` |
| `--p-inv-bg` | `#0d0e11` | Bandas oscuras (`ScrollWorld`, compatibilidad, cierre y footer) | Tinta `#f5f5f3` **17.7:1** |
| `--p-inv-surface` | `#15171c` | Paneles dentro de banda oscura | — |
| `--p-inv-muted` | `#989da8` | Texto secundario en banda oscura | **6.62:1** sobre `--p-inv-bg` |
| `--n-accent-text` (oscuro) | `#74c4d8` | Acento técnico dentro de `[data-band="dark"]` | **9.75:1** sobre `--p-inv-bg` |

## 3. Tipografía y geometría

- **Display**: `Sora` (pesos `500`, `600`, `700`) con tracking compacto (`-0.035em` a `-0.05em`).
- **Cuerpo**: `Figtree` (`400`, `500`, `600`) con cifras tabulares (`tabular-nums`) en precios y totales.
- **Técnico / etiquetas**: `Martian Mono` (`400`, `500`) en mayúsculas con tracking `0.08em`.
- **Radios arquitectónicos afilados**: botones `2px` (`--r-btn`), etiquetas `2px` (`--r-tag`), tarjetas y recuadros `4px` (`--r-sm`).

## 4. Ritmo, movimiento y plataforma móvil

- **Scroll-World nativo**: 0 KB de librerías de scroll, `IntersectionObserver` + `rAF` pasivo al scrollear y carga por cercanía de clips MP4 con respaldo de pósters WebP.
- **Header contextual**: fijo y translúcido oscuro sobre el Scroll-World en `/`, con transición a superficie clara al entrar en `#catalogo`.
- **Microinteracciones compuestas**: solo `transform`, `opacity` y `clip-path`, respuesta táctil `:active { transform: scale(0.97) }`, `@media (hover: hover) and (pointer: fine)` en todos los hover, `prefers-reduced-motion: reduce` respetado, `viewport-fit=cover`, inputs ≥ 16px y objetivos táctiles ≥ 44px.
