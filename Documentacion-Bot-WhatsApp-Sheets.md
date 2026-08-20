# Documentación del Sistema
## Bot de Registro de Gastos e Ingresos vía WhatsApp

**Autor:** Luis Angel Coronado Velasquez
**Fecha:** Agosto 2026
**Versión:** 1.0

---

## 1. Resumen del sistema

El sistema es un bot automatizado que escucha los mensajes de un grupo específico de WhatsApp y registra movimientos financieros (ingresos y egresos) directamente en una hoja de cálculo de Google Sheets, en tiempo real y sin intervención manual.

Los integrantes del grupo escriben mensajes con un formato simple (signo `+` para ingresos, `-` para egresos, seguido de un concepto y un valor), y el bot:

1. Detecta el mensaje
2. Interpreta el tipo de movimiento, el concepto y el monto
3. Lo guarda como una nueva fila en Google Sheets, junto con la fecha y el autor
4. Confirma el registro respondiendo en el mismo grupo

El resultado es una hoja de cálculo que se mantiene actualizada automáticamente, con una fórmula de balance neto (ingresos menos egresos) que se recalcula sola con cada movimiento nuevo.

---

## 2. Arquitectura y componentes

| Componente | Tecnología | Función |
|---|---|---|
| Cliente de WhatsApp | Baileys (Node.js) | Se conecta a WhatsApp Web mediante una sesión vinculada por código QR, escucha mensajes del grupo configurado |
| Lógica de parseo | JavaScript (Node.js) | Interpreta el texto del mensaje mediante expresiones regulares para extraer tipo, concepto y valor |
| Almacenamiento | Google Sheets API | Recibe cada movimiento como una fila nueva mediante una cuenta de servicio (Service Account) |
| Autenticación con Google | Service Account (JSON) | Credenciales que permiten al bot escribir en el Sheet sin intervención humana |
| Gestor de procesos | PM2 | Mantiene el bot corriendo de forma continua, con reinicio automático ante fallos o reinicios del servidor |
| Infraestructura | Google Cloud Platform — VM `e2-micro` (Always Free) | Servidor donde corre el bot 24/7, independiente del computador del usuario |

---

## 3. Requerimientos funcionales

| ID | Requerimiento |
|---|---|
| RF-01 | El sistema debe conectarse a un grupo específico de WhatsApp mediante su ID y escuchar únicamente los mensajes de ese grupo, ignorando cualquier otro chat. |
| RF-02 | El sistema debe reconocer un mensaje como un movimiento financiero válido solo si comienza con el signo `+` (ingreso) o `-` (egreso), seguido de un concepto y un valor numérico. |
| RF-03 | El sistema debe extraer del mensaje: el tipo de movimiento (Ingreso/Egreso), el concepto (texto descriptivo) y el valor numérico, ignorando puntos y comas usados como separadores de miles. |
| RF-04 | El sistema debe registrar automáticamente la fecha del movimiento y el autor (nombre visible en WhatsApp de quien envió el mensaje). |
| RF-05 | El sistema debe almacenar cada movimiento como una nueva fila en una hoja de Google Sheets, respetando el orden de columnas: Fecha, Autor, Concepto, Tipo, Valor. |
| RF-06 | El sistema debe enviar un mensaje de confirmación al grupo de WhatsApp inmediatamente después de registrar un movimiento exitosamente, indicando el tipo, concepto y valor registrado. |
| RF-07 | El sistema debe ignorar silenciosamente (sin registrar ni responder con error) cualquier mensaje que no cumpla con el formato esperado. |
| RF-08 | El sistema debe notificar al grupo si ocurre un error durante el proceso de guardado en Google Sheets. |
| RF-09 | La hoja de cálculo debe calcular automáticamente el balance neto (suma de ingresos menos suma de egresos) mediante una fórmula basada en la columna Tipo. |
| RF-10 | El sistema debe mantener la sesión de WhatsApp vinculada de forma persistente, sin requerir un nuevo escaneo de código QR tras reinicios del servidor. |

---

## 4. Requerimientos no funcionales

| ID | Requerimiento |
|---|---|
| RNF-01 | **Disponibilidad:** el sistema debe operar de forma continua (24/7), alojado en un servidor en la nube independiente del dispositivo personal del usuario. |
| RNF-02 | **Costo:** la infraestructura debe operar dentro de los límites de los niveles gratuitos ("Always Free") de los proveedores de nube utilizados, sin generar cargos recurrentes. |
| RNF-03 | **Resiliencia:** el sistema debe reiniciarse automáticamente ante fallos del proceso o reinicios de la máquina virtual, sin intervención manual (gestionado mediante PM2 y `systemd`). |
| RNF-04 | **Seguridad de credenciales:** las credenciales de acceso a Google Sheets (Service Account) deben almacenarse únicamente en el servidor, y no ser expuestas en el código fuente del bot ni en repositorios públicos. |
| RNF-05 | **Usabilidad:** el formato de entrada de datos (mensaje de WhatsApp) debe ser simple y memorable para usuarios sin conocimientos técnicos (signo + concepto + valor). |
| RNF-06 | **Mantenibilidad:** el código debe estar modularizado en funciones independientes (parseo, guardado, conexión) para facilitar cambios futuros sin reescribir el sistema completo. |
| RNF-07 | **Tolerancia a errores de formato:** mensajes que no cumplan el formato esperado no deben interrumpir el funcionamiento del bot ni generar registros erróneos en la hoja de cálculo. |
| RNF-08 | **Escalabilidad razonable:** la arquitectura debe soportar el volumen de mensajes típico de un grupo familiar o de equipo pequeño (decenas de mensajes diarios) sin degradación de rendimiento. |

---

## 5. Flujo de funcionamiento

```
Usuario escribe en el grupo de WhatsApp
        │
        ▼
Baileys recibe el mensaje (messages.upsert)
        │
        ▼
¿Es del grupo configurado?  ──No──▶  Se ignora
        │ Sí
        ▼
parsearMensaje() interpreta el texto
        │
        ▼
¿Cumple el formato (+/- concepto valor)?  ──No──▶  Se ignora (log de advertencia)
        │ Sí
        ▼
guardarEnSheet() escribe la fila en Google Sheets
   (Fecha | Autor | Concepto | Tipo | Valor)
        │
        ▼
El bot responde en el grupo confirmando el registro
        │
        ▼
Google Sheets recalcula el balance neto automáticamente
```

---

## 6. Infraestructura desplegada

- **Proveedor:** Google Cloud Platform
- **Servicio:** Compute Engine
- **Tipo de máquina:** `e2-micro` (1 GB RAM, hasta 2 vCPU compartidas) — elegible para el nivel "Always Free"
- **Región:** `us-central1` (Iowa, EE. UU.) — región requerida para que el `e2-micro` califique como gratuito
- **Sistema operativo:** Ubuntu 24.04 LTS
- **Gestor de procesos:** PM2, configurado con arranque automático vía `systemd`

> **Nota:** inicialmente se intentó desplegar en Oracle Cloud Infrastructure (OCI) utilizando el nivel gratuito Ampere (`VM.Standard.A1.Flex`), pero no fue posible completar la creación de la instancia debido a falta de capacidad disponible en la región Colombia Central (Bogotá) al momento del despliegue. Se migró a Google Cloud como alternativa, donde el proceso se completó sin inconvenientes de disponibilidad.

---

## 7. Retroalimentación del proceso

### Lo que funcionó bien

- **El diseño de la lógica del bot fue sólido desde el inicio.** La arquitectura (Baileys → parseo → Sheets) es simple, modular, y fácil de razonar. Separar `parsearMensaje` de `guardarEnSheet` facilitó detectar y corregir errores puntuales sin tocar el resto del sistema.
- **El formato de entrada (`+`/`-`) resultó ser la decisión correcta.** Es memorable para los usuarios del grupo, evita ambigüedad, y da control total sobre qué se registra — decidiste correctamente priorizar el control explícito sobre la comodidad de omitir el signo, lo cual reduce el riesgo de registros no deseados.
- **La resolución de bugs fue metódica.** Cada vez que surgió un problema (la variable `tipo` no declarada, el desalineamiento de columnas en el Sheet, la fórmula regional), se identificó la causa raíz antes de aplicar una corrección, en vez de parchar síntomas.
- **Buena capacidad de adaptación ante obstáculos de infraestructura.** Cuando Oracle Cloud presentó problemas repetidos de capacidad (Ampere sin disponibilidad, E2.1.Micro no habilitado en la cuenta), la decisión de cambiar a Google Cloud en vez de seguir insistiendo indefinidamente fue acertada y ahorró tiempo.

### Puntos de aprendizaje para futuros proyectos

- **La configuración de infraestructura en la nube (VCN, subredes, gateways, tablas de rutas) consumió la mayor parte del tiempo invertido hoy**, no el desarrollo del bot en sí. Para proyectos similares, vale la pena considerar plataformas más simplificadas (Railway, Render, un VPS económico con configuración de red mínima) cuando el objetivo es un bot liviano, reservando Oracle/GCP "puros" para proyectos que sí necesiten control granular de red.
- **Los datos históricos cargados manualmente antes del ajuste de columnas quedaron con inconsistencias** (valores en la columna equivocada, campo "Tipo" vacío) que requieren corrección manual — vale la pena, en el futuro, probar el formato final con datos de prueba antes de empezar a usarlo con datos reales del grupo.
- **Las credenciales sensibles (clave SSH de Oracle, clave del Service Account de Google) se perdieron una vez cada una** por no descargarlas en un lugar accesible desde varios dispositivos. Recomendación a futuro: guardar este tipo de archivos en un gestor de contraseñas o carpeta cifrada en la nube (Google Drive, Bitwarden, etc.) apenas se generan, ya que la mayoría de proveedores no permiten volver a descargarlas.
- **Sin automatización de scraping de datos (mencionado en el contexto del proyecto paralelo de análisis de fútbol),** este bot resuelve el problema de captura de datos financieros, pero el mismo patrón (mensaje → parseo → almacenamiento estructurado) podría reutilizarse como plantilla para otros flujos de captura de datos manuales que quieras automatizar en el futuro.

### Estado final

El sistema quedó completamente funcional y desplegado en producción: conectado a WhatsApp, escribiendo en Google Sheets, con balance automático, y configurado para sobrevivir reinicios del servidor sin intervención manual.
