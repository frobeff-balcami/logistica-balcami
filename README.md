# App de logística Balcami

Aplicación web simple y responsive para usar desde celular o PC con foco en piso de planta.

## Qué hace

- Lee las **tareas del día** desde Google Sheets.
- Muestra los **faltantes** ordenados por prioridad (más viejos primero).
- Permite cargar **desvíos** con foto y descripción.
- Tiene una **calculadora de metros de alambre**: `peso x 1.27`.
- Está lista para desplegar en **Vercel**.

## Stack

- Next.js 15
- React 19
- Tailwind CSS
- Google Sheets por CSV público para lectura
- Google Apps Script opcional para escritura (marcar tareas / guardar desvíos)

---

## 1) Cómo correrlo en tu compu

### Requisitos
- Node.js 20 o superior
- npm

### Pasos

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abrí:

```bash
http://localhost:3000
```

---

## 2) Cómo conecta Google Sheets

### Lectura
La app lee los Sheets usando la exportación CSV pública:

```text
https://docs.google.com/spreadsheets/d/SHEET_ID/export?format=csv&gid=GID
```

Eso evita OAuth y hace que mañana mismo la puedas usar, siempre que la hoja sea accesible.

### Escritura
Para estas acciones:
- marcar una tarea como hecha
- guardar un desvío centralmente

se usa un **Google Apps Script** como backend liviano.

El archivo ya está en:

```text
google-apps-script/Code.gs
```

---

## 3) Cómo desplegar el backend liviano (Apps Script)

### Opción simple
1. Creá una planilla nueva para desvíos.
2. Abrí **Extensiones > Apps Script**.
3. Pegá el contenido de `google-apps-script/Code.gs`.
4. Cambiá, si hace falta, el ID de la planilla de tareas dentro del script.
5. `Implementar > Nueva implementación > Aplicación web`.
6. Ejecutar como: **vos mismo**.
7. Acceso: **Cualquiera con el enlace**.
8. Copiá la URL final.

### Luego
Pegala en `.env.local`:

```env
NEXT_PUBLIC_APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXXX/exec
```

Con eso ya podés:
- marcar tareas como hechas
- guardar desvíos en una hoja `Desvios`

---

## 4) Cómo desplegar en Vercel

1. Subí esta carpeta a GitHub.
2. Entrá a Vercel.
3. `Add New Project`.
4. Importá el repositorio.
5. Agregá las variables de entorno de `.env.example`.
6. Deploy.

### Variables mínimas

```env
TASKS_SHEET_ID=1XrWrRznjT7geN7kvR_L2yuTnthLAULTyr0JEaQVq7_o
TASKS_GID=0
FALTANTES_SHEET_ID=1gUABUn3h-49DJz92Bt_Y495AyVlBIpiGoXD2dAB8lUg
FALTANTES_GID=0
NEXT_PUBLIC_APPS_SCRIPT_URL=
```

---

## 5) Cómo usarlo desde el celular

Una vez desplegado:
- abrís la URL desde Chrome o Safari
- la podés agregar a pantalla de inicio
- queda casi como una app

---

## 6) Estructura del proyecto

```text
app/
  api/
    tasks/route.ts
    faltantes/route.ts
  globals.css
  layout.tsx
  page.tsx
components/
  AppClient.tsx
lib/
  googleSheets.ts
  types.ts
google-apps-script/
  Code.gs
.env.example
README.md
```

---

## 7) Mejoras concretas para la siguiente versión

1. **Semáforo diario por criticidad**
   - rojo: vencida
   - amarillo: pendiente
   - verde: hecha

2. **Desvío crítico**
   - checkbox o botón para priorizar problemas urgentes

3. **Panel de KPIs rápidos**
   - tareas hechas hoy
   - desvíos cargados hoy
   - faltantes abiertos más viejos

---

## 8) Observación importante

La app ya está armada para tu caso real, pero hay una limitación práctica:

- **Leer** desde Sheets: simple y rápido.
- **Escribir** en Sheets: requiere backend mínimo.

Por eso elegí Apps Script, porque es la forma más liviana, barata y realista para que la uses rápido sin meterte en un backend complejo.
"# logistica-balcami" 
