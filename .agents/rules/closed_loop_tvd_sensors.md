---
trigger: always_on
description: Protocolo de Bucle Cerrado y Sensores TVD (Test, Validation, Diagnostics) obligatorio para certificar tareas. Prohíbe dar por completado cualquier código sin ejecución real de tests.
---
# 🔄 PROTOCOLO DE BUCLE CERRADO & SENSORES TVD (TEST, VALIDATION & DIAGNOSTICS)

> **PRINCIPIO INVIOLABLE**: Ninguna tarea, subtarea o cambio de código se considera terminado sin haber atravesado el bucle cerrado de sensores y haber arrojado evidencia ejecutable de éxito (cero errores, cero regresiones). Queda terminantemente prohibido el "eyeballing" o dar por buena una solución sin correr sus pruebas.

---

## 🎯 1. LA FILOSOFÍA DEL SENSOR
Un cambio de software es una hipótesis no validada hasta que un sensor físico/lógico emite una lectura concluyente. Todo agente o subagente debe operar bajo el ciclo:
1. **Inspección Previa**: Comprender los contratos y fallos antes de tocar código.
2. **Edición Quirúrgica**: Modificar exclusivamente lo necesario sin efectos secundarios.
3. **Pase por Sensores (TVD)**: Ejecutar los comandos de verificación correspondientes al stack del proyecto.
4. **Cierre Basado en Evidencia**: Incluir la salida real del sensor en el reporte final.

---

## 🔬 2. MATRIZ DE SENSORES TVD POR DOMINIO

### A. Dominio Software Fullstack & Web (Node / TS / React / Next / Vite)
* **Sensor de Tipos**: `npm run typecheck` o `npx tsc --noEmit` (0 errores de tipado estricto).
* **Sensor de Tests**: `npm test` o `npx vitest run` o `npx jest` (100% pruebas en verde).
* **Sensor de Build & Bundler**: `npm run build` para asegurar que las rutas y assets empaquetan limpiamente.
* **Sensor de Navegador Real (Frontend/E2E)**: En cambios visuales o interactivos, verificar en navegador con DevTools MCP o Playwright (`browser_navigate`, captura visual y 0 errores en consola).

### B. Dominio 3D, Simulación y Video (Godot 4.3 LTS & Blender 4.5)
* **Sensor de Escena Godot**: Comprobación en modo headless:
  ```powershell
  godot --headless --editor --quit
  ```
  Asegurar que todas las escenas `.tscn` y scripts GDScript/C# compilan sin referencias perdidas ni cyclic dependencies.
* **Sensor de Automatización Blender**:
  ```powershell
  blender -b -P script_validacion.py
  ```
  Salida con código de retorno `0` y verificación de mallas/materiales PBR generados.

### C. Dominio Python Científico, Biomedicina & AI
* **Sensor de Dependencias y Módulos**:
  ```powershell
  py-science.ps1 -c "import <modulo>; print('Sensor OK')"
  ```
* **Sensor Unitario de Tensores / Mallas**: `pytest` comprobando dimensiones de tensores (`torch`), mallas poliédricas (`pyvista`, `vtk`) o inferencias (`ultralytics`).

### D. Dominio Auditoría de Seguridad & Reversing
* **Sensor de Fugas**: Verificación de `.env` y variables sin tokens en duro antes de cualquier commit.
* **Sensor Estático**: Ejecución de análisis estático y pruebas de regresión en APIs tocadas.

---

## 🛑 3. PROTOCOLO DE FALLO TEMPRANO (STOP-ON-FAIL)
- Si un sensor emite un código de salida distinto de `0` o registra un error en consola:
  1. El agente **NO** debe ocultar el error ni alterar los tests existentes para que pasen ficticiamente.
  2. Debe analizar el stack trace real.
  3. Corregir la causa raíz en la implementación.
  4. Relanzar el sensor hasta obtener pase limpio.

---

## 📋 4. REGISTRO EN EL INFORME FINAL
En el Phase Gate o en el reporte de subagente, el bloque `## 3. Verification Record` debe clasificar con honestidad radical:
- **Deep Verification**: Pruebas reales ejecutadas con el comando exacto y su resultado.
- **Shallow Verification**: Lo que solo se revisó visualmente.
- **Unverified aspects**: Todo aspecto pendiente o no probado de forma automatizada.
