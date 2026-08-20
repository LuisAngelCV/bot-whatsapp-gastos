const { makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const { Boom } = require('@hapi/boom');
const { google } = require('googleapis');
const fs = require('fs');

// ====== CONFIGURACIÓN ======
const GROUP_ID = '120363428529031263@g.us';
const SHEET_ID = '1fAA18xDxqV5IjwyYfr-rVjTnQ2ndTt3txdK2nCh_K4o';
// ============================

const credentials = JSON.parse(fs.readFileSync('./service-account-key.json', 'utf8'));
const auth = new google.auth.GoogleAuth({
  credentials,
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

// Guarda una fila respetando el orden EXACTO de columnas del sheet:
// A: fecha | B: autor | C: concepto | D: tipo | E: valor
async function guardarEnSheet({ concepto, valor, tipo, autor, fecha }) {
  const sheets = google.sheets({ version: 'v4', auth });
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: 'A2',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [[fecha.toLocaleDateString('es-CO'), autor, concepto, tipo, valor]]
    }
  });
}

// Detecta el signo al inicio del mensaje: "+" = Ingreso, "-" = Egreso, sin signo = Egreso (por defecto)
function parsearMensaje(texto) {
  const match = texto.trim().match(/^([+-])?\s*(.+?)\s+([\d.,]+)$/);
  if (!match) return null;

  const [, signo, concepto, valorRaw] = match;
  const valorLimpio = valorRaw.replace(/[.,]/g, '');
  const valor = parseInt(valorLimpio);

  if (isNaN(valor)) return null;

  return {
    concepto: concepto.trim(),
    valor,
    tipo: signo === '+' ? 'Ingreso' : 'Egreso'
  };
}

async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info');
  const sock = makeWASocket({ auth: state, printQRInTerminal: false });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('Escanea este QR:');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'close') {
      const shouldReconnect = new Boom(lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) iniciar();
    } else if (connection === 'open') {
      console.log('✅ Conectado y escuchando el grupo de gastos');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;
    if (msg.key.fromMe) return; // ignora los mensajes que el propio bot envió

    console.log('📩 Mensaje recibido de chat:', msg.key.remoteJid);

    if (msg.key.remoteJid !== GROUP_ID) {
      console.log('⚠️ No es el grupo configurado, se ignora.');
      return;
    }

    const texto = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    const autor = msg.pushName || 'Desconocido';

    console.log('📝 Texto recibido:', JSON.stringify(texto));

    const resultado = parsearMensaje(texto);
    if (!resultado) {
      console.log('⚠️ El mensaje no cumple el formato esperado (ej: "-Mercado 45000" o "+Venta 120000")');
      return;
    }

    console.log('✅ Parseado correctamente:', resultado);

    try {
      await guardarEnSheet({ ...resultado, autor, fecha: new Date() });
      await sock.sendMessage(GROUP_ID, {
        text: `✅ Registrado (${resultado.tipo}): ${resultado.concepto} - $${resultado.valor.toLocaleString('es-CO')}`
      });
      console.log(`💾 Guardado: ${resultado.concepto} - ${resultado.valor} (${autor})`);
    } catch (err) {
      console.error('❌ Error guardando en Sheets:', err.message);
      await sock.sendMessage(GROUP_ID, { text: '❌ Hubo un error al registrar el movimiento.' });
    }
  });
}

iniciar();
