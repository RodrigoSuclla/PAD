# PAD·Duo — App Android de Repaso (1EST20 · Procesamiento Aleatorio Discreto)

App estilo **Duolingo** creada exclusivamente a partir de las **4 guías oficiales** de la carpeta `Last Dance`:

1. **Guía 1:** Conceptos Básicos, Estacionariedad, SLI y Ergodicidad (`Guia_Conceptos_Basicos_Estacionariedad_SLI_y_Ergodicidad.pdf`)
2. **Guía 2:** Proceso Estocástico de Bernoulli y Modelos Asociados (`Guia_Procesos_Bernoulli_y_Modelos_Asociados.pdf`)
3. **Guía 3:** Proceso Estocástico de Poisson y Modelos Asociados (`Guia_Procesos_Poisson_y_Modelos_Asociados.pdf`)
4. **Guía 4:** Proceso Estocástico Gaussiano y Modelos Asociados (`Guia_Procesos_Gaussianos_y_Modelos_Asociados.pdf`)

## ¿Qué incluye?
- **40 lecciones estructuradas** (10 nodos por guía, **todas desbloqueadas desde el inicio**): Teoría Oficial, Formulario Maestro, Calentamiento (Ejemplos de Diapositivas), Protocolo + E1–E8 + 6 Trampas Clásicas, Niveles I–V y **Nivel VI · Jefe Final (Simulacro EX2)**.
- **220 preguntas interactivas** con renderizado LaTeX nítido (KaTeX) y **6 mecánicas tipo Duolingo**:
  - **Marcar** (Opción múltiple y Verdadero/Falso Cazador de Trampas)
  - **Completar** (Banco de fichas matemáticas LaTeX en fórmulas y pasos)
  - **Escribir** (Respuesta numérica, fracciones, comas decimales o expresiones con **teclado matemático rápido Android**)
  - **Emparejar pares** (Modelo/Concepto ↔ Fórmula/Estructura)
  - **Ordenar pasos** (Demostraciones oficiales y Protocolo de 4 pasos)
- **Gamificación completa:** XP, racha diaria, meta diaria, estrellas y coronas legendarias, cola automática de **Repasar Fallos**, **Simulacro EX2 con temporizador**, **Formulario Maestro con buscador**, modo oscuro, sonidos opcionales y vibración háptica Android.
- **100% offline** una vez instalada en Android (Service Worker + precaché de fuentes KaTeX y los 220 ejercicios).

---

## Cómo ponerla en tu celular Android (3 opciones)

### Opción 1 (La más rápida — 1 minuto, sin instalar Android Studio): Instalar como App PWA en Chrome Android

#### A) Desde tu misma red Wi-Fi (Mac → Android)
1. En la terminal de tu Mac, entra a esta carpeta y levanta el servidor de vista previa:
   ```bash
   cd "App_Repaso_PAD_Android"
   npm run preview
   ```
2. Verás una dirección de red local como `http://192.168.x.x:4173/`.
3. Ábrela en **Google Chrome en tu Android** (conectado al mismo Wi-Fi).

#### B) Publicación gratis con HTTPS (recomendado para instalar el ícono PWA nativo 100% offline)
1. Sube la carpeta `dist/` ya compilada a **Netlify Drop** (`app.netlify.com/drop`) o despliega el proyecto gratis en **Vercel / GitHub Pages**.
2. Abre ese enlace `https://...` en **Chrome en tu celular Android**.
3. Toca el menú **⋮** (arriba a la derecha) → **«Instalar aplicación»** (o **«Agregar a la pantalla de inicio»**).
4. Listo: aparecerá con su ícono **PAD·Duo** en tu Android, en pantalla completa y funcionará **sin internet** (ideal para repasar antes del EX2).

---

### Opción 2: Generar un archivo `.apk` instalable automáticamente en la nube (GitHub Actions)
Esta carpeta ya incluye el proyecto nativo Android de Capacitor (`android/`) y el workflow `.github/workflows/build-android-apk.yml`.
1. Crea un repositorio en GitHub (puede ser privado) y sube el contenido de `App_Repaso_PAD_Android`.
2. Ve a la pestaña **Actions** en GitHub → selecciona **Build Android APK (PAD Duo)** → **Run workflow**.
3. En ~2 minutos descarga el artefacto **`PAD-Duo-1EST20-Android-APK`** (`app-debug.apk`), pásalo a tu Android e instálalo directamente.

---

### Opción 3: Compilar el `.apk` localmente con Android Studio
Si instalas **Android Studio** en tu Mac:
```bash
npm run cap:sync
npm run cap:open
```
En Android Studio ve a **Build → Build Bundle(s) / APK(s) → Build APK(s)** (o conecta tu celular por USB y presiona **Run ▶**).
