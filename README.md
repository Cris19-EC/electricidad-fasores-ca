# Electricidad, Fasores y CA

Plataforma web interactiva para aprender y practicar **Corriente Alterna (monofásica y trifásica)** desde cero, construida con **React + TypeScript + Vite + Tailwind CSS v4** y verificada con **Vitest**.

> Basada en *Electrotecnia* (4ª ed., Paraninfo) de **Pablo Alcalde San Miguel** — Capítulos 12, 13, 14 y 15.

**Demo en vivo (GitHub Pages):** https://cris19-ec.github.io/electricidad-fasores-ca/

---

## Módulos y correspondencia con el libro

| Pestaña | Capítulo de Alcalde San Miguel | Qué puedes hacer |
| :--- | :--- | :--- |
| **0. Desde Cero** | Cap. 12.1–12.3 | Alternador elemental animado (Fig. 12.7) por los puntos `A–H`, comparativa térmica CC vs. CA (`230 V / 50 Hz`), 3 preguntas esenciales y progreso de **6 misiones interactivas**. |
| **1. Onda y Analizador** | Cap. 12.3 | **Analizador universal de ecuaciones** (sin `eval`): escribe o pega expresiones como `is = √2·sen(2π·1000t)` o `10*cos(2*pi*60*t)`, míralas descompuestas paso a paso, arrastra el fasor (`+Re/+j` ↔ Polos `N–S`), observa `sen²(ωt)` y los 4 instrumentos reales. |
| **2. Circuitos R-L-C** | Caps. 12.4–13.3 y 14.4 | Esquema SVG vivo con amperímetro, vatímetro y voltímetros; Ohmios ↔ Componentes reales (`f, R, L, C` + sintonizar `fr`); presets **Ej. 13.1**, **Ej. 13.6** y **Ej. 14.7** (alerta de sobretensión resonante); potencia instantánea `p(t)=v·i`; **3 triángulos semejantes** (Fig. 13.9) y **curva de respuesta en frecuencia** `I(f)` / `VL(f)`. |
| **3. Paralelo y Complejos** | Caps. 14.1 y 14.3 | Esquema de 2 ramas, paralelogramo de corrientes a escala, resolución en 4 pasos (`a + jb` ↔ `m∠φ`, potencia compleja `S = V·I*`) y diagnóstico exacto de dominancia reactiva (incl. el matiz de la **Fig. 14.1**). |
| **4. Instalaciones, `cos φ` y Cables** | Caps. 13.4–13.6 y 14.2 | **Constructor editable de cargas** (añadir del catálogo o personalizadas), presets **Ej. 14.1** (400 V) y **Ej. 13.4–13.5** (220 V), Triángulo de Boucherot, **Vaso de Energía**, compensación local animada (`μF`, fusibles `1,6·IC`), **calculadora de sección de cable y caída de tensión** (Cu/Al, REBT, **Ej. 13.8**) e impresión/PDF de memoria técnica. |
| **5. Trifásica Y / Δ** | Cap. 15 | 3 ondas desfasadas `120°`, 3 fasores simétricos, conmutador interactivo **Estrella (Y) ↔ Triángulo (Δ)**, slider de desequilibrio de fase 1 para ver la corriente de retorno por el neutro `IN`, relación `P_Δ = 3·P_Y`, y presets **Ej. 15.3** y **Ej. 15.4**. |
| **6. Reto y Práctica** | Caps. 12–15 | **14 preguntas antitrampas** filtrables con salto directo al simulador + **generador infinito de problemas** con respuesta numérica, pista, solución paso a paso y racha de aciertos. |

---

## Extras de experiencia

- **Chuleta y Glosario global** (atajo `G`) con fórmulas y unidades de los Caps. 12–15.
- **Compartir URL** con el estado actual de la pestaña en el hash (`#tab=...`).
- **Atajos de teclado**: `1`–`7` para cambiar de pestaña, `Espacio` para pausar/reanudar animaciones, `G` para abrir la chuleta, `Escape` para cerrar modales.
- **Modo Claro / Oscuro** persistente en `localStorage` con paleta editorial cálida y tipografía matemática tabular.
- **PWA** instalable (`manifest.webmanifest` + `favicon.svg`).
- **Impresión / PDF** limpia (`@media print`) para la memoria técnica de instalaciones y cables.

---

## Arquitectura

```text
src/
├── engine/              # Motor matemático puro y tipado (sin DOM)
│   ├── complex.ts       # Álgebra compleja, polar/rectangular y formato español
│   ├── waveParser.ts    # Analizador seguro de ecuaciones senoidales/cosenoidales
│   ├── rlc.ts           # Serie RLC y barrido de respuesta en frecuencia
│   ├── parallel.ts      # Paralelo de 2 ramas, dominancia reactiva y S = V·I*
│   ├── power.ts         # Boucherot, banco de condensadores y sección de cable REBT
│   ├── threePhase.ts    # Sistemas trifásicos Y/Δ equilibrados y desequilibrados
│   ├── practiceGen.ts   # Generador aleatorio de ejercicios tipo examen
│   └── __tests__/       # Tests unitarios (Vitest) verificados contra el libro
├── data/                # Presets del libro, glosario/chuleta y 14 preguntas quiz
├── components/          # Canvas HiDPI, modal de chuleta, utilidades de UI
├── hooks/               # Persistencia local y redimensionado de canvas
├── modules/             # Las 7 vistas interactivas de la plataforma
└── App.tsx              # Cabecera, navegación, misiones y atajos de teclado
```

---

## Desarrollo local

```bash
npm install
npm run dev       # Servidor local con recarga rápida
npm test          # Ejecuta la suite de tests unitarios (Vitest)
npm run typecheck # Verificación estricta de TypeScript
npm run build     # Compila y valida la versión de producción en dist/
```

En Windows PowerShell con ExecutionPolicy restringida, usa `npm.cmd` en lugar de `npm`.
