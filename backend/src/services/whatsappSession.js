import makeWASocket, { Browsers, useMultiFileAuthState } from '@whiskeysockets/baileys';
import P from 'pino';
import fs from 'fs';

const SESSION_DIR = './sessions';

// Limpa sessão corrompida antes de começar
function limparSessao() {
  if (fs.existsSync(SESSION_DIR)) {
    fs.rmSync(SESSION_DIR, { recursive: true, force: true });
    console.log('Sessão anterior removida.');
  }
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}

let sock = null;
let currentQR = null;

export function getCurrentQR() {
  return currentQR;
}

export async function connectWhatsApp() {
  if (sock && sock.ws && sock.ws.readyState === 1) {
    console.log('WhatsApp já conectado.');
    return sock;
  }

  // Sempre limpa sessão ao tentar conectar
  limparSessao();
  currentQR = null;
  sock = null;

  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

  sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    logger: P({ level: 'silent' }),
    browser: Browsers.ubuntu('Chrome'),
  });

  sock.ev.on('creds.update', saveCreds);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timeout — escaneie o QR em /api/whatsapp-qr dentro de 2 minutos'));
    }, 120000);

    sock.ev.on('connection.update', (update) => {
      const { connection, qr, lastDisconnect } = update;

      if (qr) {
        currentQR = qr;
        console.log('QR gerado! Acesse /api/whatsapp-qr para escanear.');
      }

      if (connection === 'open') {
        clearTimeout(timeout);
        currentQR = null;
        console.log('WhatsApp conectado!');
        resolve(sock);
      }

      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        console.log(`Conexão fechada. Código: ${code}`);

        // Só rejeita se ainda não resolveu
        clearTimeout(timeout);
        currentQR = null;
        sock = null;
        reject(new Error(`Conexão fechada. Código: ${code}`));
      }
    });
  });
}

export async function sendWhatsAppMessage(phoneNumber, message) {
  try {
    const socket = await connectWhatsApp();

    const jid = phoneNumber.includes('@s.whatsapp.net')
      ? phoneNumber
      : `${phoneNumber}@s.whatsapp.net`;

    await socket.sendMessage(jid, { text: message });
    console.log(`Mensagem enviada para ${phoneNumber}`);
    return true;
  } catch (error) {
    console.error(`Erro ao enviar para ${phoneNumber}:`, error.message);
    return false;
  }
}

export async function disconnectWhatsApp() {
  if (sock) {
    try {
      await sock.logout();
    } catch (_) {}
    sock = null;
    console.log('WhatsApp desconectado.');
  }
}
