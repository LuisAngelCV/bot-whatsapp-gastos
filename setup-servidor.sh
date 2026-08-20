#!/bin/bash
# ============================================
# Script de instalación inicial - Bot WhatsApp a Google Sheets
# Para Ubuntu 24.04 en Oracle Cloud (VM.Standard.A1.Flex)
# ============================================
# Uso: copia este archivo a la VM y ejecútalo con:
#   chmod +x setup-servidor.sh
#   ./setup-servidor.sh
# ============================================

set -e  # Detener el script si algún comando falla

echo "🔄 Actualizando el sistema..."
sudo apt update && sudo apt upgrade -y

echo "📦 Instalando dependencias base (git, build tools)..."
sudo apt install -y git build-essential curl

echo "⬇️  Instalando Node.js 20 LTS..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

echo "✅ Verificando versiones instaladas..."
node -v
npm -v

echo "🚀 Instalando PM2 (gestor de procesos para mantener el bot corriendo 24/7)..."
sudo npm install -g pm2

echo "📁 Creando carpeta del proyecto..."
mkdir -p ~/bot-whatsapp-sheets
cd ~/bot-whatsapp-sheets

echo "📦 Inicializando proyecto Node..."
npm init -y

echo "📦 Instalando dependencias del bot..."
npm install @whiskeysockets/baileys qrcode-terminal @hapi/boom googleapis

echo ""
echo "✅ ¡Servidor listo!"
echo ""
echo "Próximos pasos:"
echo "1. Sube tu archivo bot-whatsapp-sheets.js a esta carpeta (~/bot-whatsapp-sheets)"
echo "2. Sube tu archivo service-account-key.json a la misma carpeta"
echo "3. Corre el bot con: pm2 start bot-whatsapp-sheets.js --name whatsapp-bot"
echo "4. Escanea el QR que aparece en la terminal con WhatsApp"
echo "5. Configura pm2 para que arranque solo al reiniciar la VM:"
echo "   pm2 startup"
echo "   pm2 save"
echo ""
