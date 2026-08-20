# Guía de despliegue del bot en Oracle Cloud

Sigue estos pasos en orden, una vez que tu instancia esté "Running" con IP pública asignada.

## 1. Conectarte por SSH a la VM

Desde tu computador (terminal en Mac/Linux, o PowerShell/WSL en Windows), en la carpeta donde guardaste la clave privada descargada:

```bash
chmod 400 ssh-key-*.key
ssh -i ssh-key-*.key ubuntu@TU_IP_PUBLICA
```

Reemplaza `ssh-key-*.key` por el nombre real del archivo, y `TU_IP_PUBLICA` por la IP que ves en el panel de detalles de la instancia en Oracle Cloud.

> Nota: el usuario por defecto en Ubuntu es `ubuntu`. Si en algún momento usas una imagen Oracle Linux, el usuario cambia a `opc`.

## 2. Ejecutar el script de instalación

Una vez conectado por SSH, tienes dos formas de subir el script `setup-servidor.sh`:

**Opción A — copiar y pegar directamente:**
Crea el archivo en la VM con `nano setup-servidor.sh`, pega el contenido, guarda con `Ctrl+O`, `Enter`, `Ctrl+X`.

**Opción B — subirlo desde tu computador (recomendado):**
Desde una terminal en tu computador (no dentro de la VM):
```bash
scp -i ssh-key-*.key setup-servidor.sh ubuntu@TU_IP_PUBLICA:~/
```

Luego, ya dentro de la VM:
```bash
chmod +x setup-servidor.sh
./setup-servidor.sh
```

Esto instala Node.js 20, git, pm2, y las dependencias del bot (Baileys, googleapis, etc.). Toma unos 3-5 minutos.

## 3. Subir tu bot y credenciales de Google

Desde tu computador (no dentro de la VM):

```bash
scp -i ssh-key-*.key bot-whatsapp-sheets.js ubuntu@TU_IP_PUBLICA:~/bot-whatsapp-sheets/
scp -i ssh-key-*.key service-account-key.json ubuntu@TU_IP_PUBLICA:~/bot-whatsapp-sheets/
```

## 4. Iniciar el bot con PM2

Ya dentro de la VM:

```bash
cd ~/bot-whatsapp-sheets
pm2 start bot-whatsapp-sheets.js --name whatsapp-bot
pm2 logs whatsapp-bot
```

Va a aparecer el código QR en la terminal — escanéalo desde WhatsApp (Dispositivos vinculados → Vincular un dispositivo).

> Importante: la primera vez que conectes, Baileys va a crear una carpeta `auth_info` con la sesión guardada. Mientras esa carpeta exista, no vas a tener que volver a escanear el QR en próximos reinicios.

## 5. Dejar el bot corriendo permanentemente

Para que el bot se reinicie automáticamente si la VM se reinicia (por mantenimiento de Oracle, corte de luz, etc.):

```bash
pm2 startup
```
Este comando te va a mostrar una línea que empieza con `sudo env PATH=...` — cópiala y ejecútala tal cual aparece.

Luego:
```bash
pm2 save
```

## 6. Comandos útiles de PM2 para el día a día

```bash
pm2 status              # Ver si el bot está corriendo
pm2 logs whatsapp-bot   # Ver logs en tiempo real
pm2 restart whatsapp-bot # Reiniciar el bot
pm2 stop whatsapp-bot    # Detenerlo
```

## 7. Configurar el Security List para permitir SSH (si aún no lo has hecho)

Si al conectarte por SSH te da timeout, verifica en Oracle Cloud:
- Ve a tu VCN → Security Lists → Default Security List
- Debe existir una regla de entrada (Ingress) que permita el puerto 22 (SSH) desde `0.0.0.0/0`
- Por defecto Oracle la crea automáticamente, pero vale la pena confirmarlo si tienes problemas de conexión
