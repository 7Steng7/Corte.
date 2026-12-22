# Corte · reportes mensuales con IA (panel web)

Corte prepara solo el reporte mensual de una empresa: calcula las métricas con sus datos, redacta el análisis con IA y revisa que cada cifra del texto coincida con los datos antes de publicarlo.

> **Estado:** versión demo. Panel y API ya recorren todo el flujo, de subir los datos a publicar el reporte; sigue la puesta en producción.

![Inicio: el mes de un vistazo](docs/mockups/escritorio-02-inicio.png)

## El problema

En muchas empresas el reporte del mes se hace a mano: exportar datos, pegarlos en Excel, calcular, graficar y redactar. Toma días y las cifras no siempre coinciden con las del BI.

## Qué hace

### Un reporte que se revisa en minutos

La IA redacta el análisis y cada cifra del texto se compara con el cálculo del mes. Si alguna no coincide, el reporte no se puede aprobar. Al aprobarlo se publica en PDF, en un enlace web y como fuente de datos para Power BI o Looker Studio.

![Reporte del mes con la verificación de cifras](docs/mockups/escritorio-03-reporte.png)

### Métricas a la medida de cada empresa

Cada empresa define sus métricas en un editor visual, sin escribir fórmulas: qué se cuenta, con qué filtros, contra qué meta.

![Editor de métricas](docs/mockups/escritorio-04-metricas.png)

### Preguntas en lenguaje natural

Se le pregunta a los datos como en una reunión. Las respuestas salen de las métricas de la empresa, no de suposiciones de la IA.

![Preguntas a los datos](docs/mockups/escritorio-06-preguntas.png)

### También en el celular

<p>
  <img src="docs/mockups/movil-02-inicio.png" alt="Inicio en el celular" width="240">
  <img src="docs/mockups/movil-03-reporte.png" alt="Reporte en el celular" width="240">
  <img src="docs/mockups/movil-06-preguntas.png" alt="Preguntas en el celular" width="240">
</p>

## Ver la demo

Funciona en el navegador con datos de ejemplo, sin backend. Requiere Node 22.12 o superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

La variable `VITE_DEMO` elige la versión: `true` abre la demo y `false` conecta el panel con la API.

## Tecnología

Este repositorio es el panel web: React · TypeScript · Tailwind CSS. El backend (FastAPI · DuckDB · MongoDB Atlas · Claude) vive en [su propio repositorio](https://github.com/7Steng7/Corte---Backend).

---

Hecho por Sebastian Moreno · [stengdeveloper.online](https://stengdeveloper.online)
