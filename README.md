# NuFocus NetSuite — Localización Perú (SDF / GitHub)

Repositorio de migración y optimización de las customizaciones de NuFocus
desde el File Cabinet / SuiteBundler hacia **SuiteCloud Development Framework (SDF)**,
con reescritura a **SuiteScript 2.1** y control de versiones en Git.

---

## Arquitectura

Modelo **base de producto + ajustes por cliente** (dos capas):

- **Capa 1 — `suiteapp-core/`**: el producto NuFocus empaquetado como proyecto
  **SuiteApp**. Contiene la lógica común, objetos custom y los Custom Modules
  reutilizables. Es la fuente única de verdad del producto y se versiona con SemVer.
- **Capa 2 — `clients/`**: un **ACP (Account Customization Project)** por cliente,
  con sus adecuaciones específicas. Cada ACP declara una dependencia al core en su
  `manifest.xml` (`<application id="publisherid.projectid">`) y referencia objetos
  del core como `[appid=..., scriptid=...]` — sin duplicarlos.

> Los ajustes de cliente **no** viven en NuFocus, sino en cada instancia de cliente.
> Se capturan más adelante, cuenta por cuenta, no salen de estos bundles core.

---

## Estructura de carpetas

```
nufocus-netsuite/
├─ .gitignore
├─ README.md
│
├─ _originales/        ← los 9 bundles convertidos, TAL CUAL (baseline, NO editar)
│  ├─ 297240_NuFocus Peruvian Localization - Basic/
│  ├─ 301387_NuFocus - Base Peru Forms/
│  ├─ 342329_NuFocus Peruvian Localization - El.../
│  ├─ 356760_NuFocus Integracion RAET - NetSuite/
│  ├─ 381928_NuFocus Peruvian Localization - FAM/
│  ├─ 406752_NuFocus Peruvian Localization - Letras/
│  ├─ 434702_NuFocus Localization - Control Presupuesto/
│  ├─ 510711_NuFocus Peru Localization - Close Year/
│  └─ 565483_NS PE - Situacion Financiera - Search/
│
├─ suiteapp-core/      ← el producto (Capa 1). Se llena por fases.
│  └─ src/
│     ├─ Objects/
│     ├─ FileCabinet/SuiteApps/com.nufocus.pe/
│     ├─ AccountConfiguration/
│     ├─ Translations/
│     ├─ manifest.xml
│     └─ deploy.xml
│
└─ clients/            ← ACPs por cliente (Capa 2, fase posterior)
```

`_originales/` es solo referencia: documenta el "antes". El trabajo ocurre en
`suiteapp-core/`. Un proyecto SuiteApp guarda archivos bajo
`FileCabinet/SuiteApps/<publisherid.projectid>/`, no bajo `SuiteScripts/`.

---

## Estado de migración

Inventario: **383 scripts de negocio** + **1.330 objetos** en 9 bundles.
Casi todo ya es SuiteScript 2.x; solo **6 archivos en 1.0** requieren reescritura.

| Bundle | Módulo | JS | Objetos | Versión | Fase | Estado |
|---|---|---:|---:|---|:---:|:---:|
| 297240 | **Basic** (fundación) | 222 | 603 | 110×2.1 · 106×2.x · 6×1.0 | 1 | ⬜ |
| 301387 | Base Peru Forms | 0 | 31 | solo objetos | 1 | ⬜ |
| 342329 | Loc. "El…" (electrónica) | 36 | 144 | 27×2.x · 8×2.1 · 1×2.0 | 2 | ⬜ |
| 356760 | Integración RAET | 5 | 11 | 5×2.x | 0/2 | ⬜ |
| 381928 | FAM | 3 | 13 | 3×2.1 | 0 | ⬜ |
| 406752 | Letras | 86 | 372 | 86×2.1 | 2 | ⬜ |
| 434702 | Control Presupuesto | 9 | 32 | 9×2.x | 2 | ⬜ |
| 510711 | Close Year | 22 | 55 | 20×2.x · 2×2.1 | 2 | ⬜ |
| 565483 | Situación Financiera | 0 | 69 | solo objetos | 3 | ⬜ |

Marca `✅` por bundle a medida que se complete su migración a 2.1 + optimización.

### Tipos de script (global)
ScheduledScript 87 · ClientScript 63 · UserEventScript 47 · Suitelet 45 ·
MapReduceScript 44 · WorkflowAction 27 · PluginImpl 5 · Restlet 1

---

## Frentes de trabajo (por impacto)

1. **Scheduled → Map/Reduce.** 87 ScheduledScripts (68 en Basic). Migrar a M/R los
   que procesen volumen, aplicando chequeos de gobernación.
2. **Fijar `@NApiVersion 2.x` → `2.1`.** 167 archivos lo declaran como `2.x`.
   Casi mecánico, pero revisar cada uno por posibles deprecations.
3. **Reescribir los 6 archivos 1.0** (todos en Basic):
   `NS_GlPlugin_PE_WHT_Detractions.js`, `NS_GlPlugin_WHT_Round.js`,
   `NS_Plugin_Compras_Variacion.js`, `NS_Consig_PI.js`,
   `NSActivarCuentaResumSTLT.js`, `NSActivarCuentaInventorySTLT.js`.
   Los tres `GlPlugin/Plugin` son GL/Custom Plugins (reescritura más delicada).
4. **Corregir 2 archivos con nombre corrupto** (en `NS CloseYear`, extensión
   duplicada `.jsns_...`): renombrar a `.js` y corregir el `scriptfile` del objeto.

---

## Fases

- **Fase 0 — Piloto:** FAM o RAET (chicos y limpios). Montar SuiteApp + repo + estándar
  de punta a punta antes de tocar lo grande.
- **Fase 1 — Fundación:** Basic + Base Peru Forms (base de la que dependen los demás).
- **Fase 2 — Módulos funcionales:** Letras, Electrónica, Close Year, Presupuesto, RAET.
- **Fase 3 — Solo objetos:** Situación Financiera.

---

## Quickstart (SuiteCloud CLI for Node.js)

Requiere Node.js LTS. CLI: `@oracle/suitecloud-cli`.

```bash
# Instalar el CLI globalmente
npm install -g @oracle/suitecloud-cli

# Crear el proyecto SuiteApp (Fase 0)
cd suiteapp-core
suitecloud project:create        # tipo SuiteApp, publisherid + projectid

# Vincular la cuenta de desarrollo (genera project.json -> ignorado por git)
suitecloud account:setup

# Validar antes de cualquier deploy
suitecloud project:validate --server

# Completar dependencias en el manifest
suitecloud project:adddependencies
```

> `projectid` sin caracteres especiales (`nufocus`, no `nu_focus`).
> `publisherid` tipo `com.nufocus`.

---

## Estándar de código

Todo refactor debe cumplir: JSDoc 2.1 (`@NApiVersion 2.1`, `@NScriptType`),
`try-catch` en cada Entry Point, `log.error({title, details})`, búsquedas con
columnas mínimas y paginación, chequeo de gobernación antes de bucles/red,
lógica compleja extraída a Custom Modules, y nomenclatura CamelCase /
CONSTANTES en mayúsculas.
