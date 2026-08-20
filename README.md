# Bot de Registro de Gastos e Ingresos vía WhatsApp

Bot que escucha los mensajes de un grupo de WhatsApp y registra automáticamente movimientos financieros (ingresos y egresos) en una hoja de Google Sheets, en tiempo real.

## ¿Cómo funciona?

Los integrantes del grupo escriben mensajes con un formato simple:

```
-Mercado 45000        → se registra como Egreso
+Venta producto 120000 → se registra como Ingreso
```

El bot detecta el signo, interpreta el concepto y el valor, guarda la fila en Google Sheets (con fecha y autor incluidos), y responde en el grupo confirmando el registro.

## Stack técnico

- **Node.js** + **[Baileys](https://github.com/WhiskeySockets/Baileys)** — cliente de WhatsApp Web
- **Google Sheets API** (vía Service Account) — almacenamiento
- **PM2** — gestión de procesos y arranque automático
- Desplegado en una VM `e2-micro` de **Google Cloud Platform** (Always Free tier)

## Estructura del repositorio

```
├── bot-whatsapp-sheets.js       # Código principal del bot
├── setup-servidor.sh            # Script de instalación del servidor (Node, PM2, dependencias)
├── GUIA-DESPLIEGUE.md           # Guía paso a paso de despliegue en la nube
├── Documentacion-Bot-WhatsApp-Sheets.md  # Documentación técnica (requerimientos, arquitectura, retroalimentación)
└── .gitignore
```

## Instalación local

```bash
git clone <url-del-repo>
cd bot-whatsapp-sheets
npm install @whiskeysockets/baileys qrcode-terminal @hapi/boom googleapis
```

Necesitas además:

1. Un archivo `service-account-key.json` con las credenciales de una cuenta de servicio de Google Cloud con acceso a Google Sheets API (no incluido en este repo por seguridad — ver `.gitignore`).
2. Editar en `bot-whatsapp-sheets.js` las constantes `GROUP_ID` (ID del grupo de WhatsApp) y `SHEET_ID` (ID de tu Google Sheet).

## Despliegue en producción

Ver [`GUIA-DESPLIEGUE.md`](./GUIA-DESPLIEGUE.md) para el proceso completo de despliegue en una VM de Google Cloud, incluyendo conexión SSH, instalación de dependencias y configuración de PM2 para mantener el bot corriendo 24/7.

## Documentación técnica

Ver [`Documentacion-Bot-WhatsApp-Sheets.md`](./Documentacion-Bot-WhatsApp-Sheets.md) para requerimientos funcionales, no funcionales, arquitectura completa y retroalimentación del proceso de desarrollo.

## Visualización de datos

El Google Sheet resultante se conecta a **Power BI** (conector nativo de Google Sheets) para generar dashboards de ingresos/egresos por mes y por concepto.

## Aviso importante sobre Baileys

Baileys se conecta a WhatsApp mediante ingeniería inversa de su protocolo — **no es la API oficial de Meta**. Este proyecto está pensado para uso personal/grupal de bajo volumen. Se recomienda usar un número de teléfono dedicado (no el personal) para minimizar riesgos. Para uso comercial a gran escala, evaluar la [WhatsApp Business Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api) oficial.

## Licencia

Uso personal / educativo.
