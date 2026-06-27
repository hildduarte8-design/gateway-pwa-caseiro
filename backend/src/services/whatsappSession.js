import makeWASocket, { Browsers, useMultiFileAuthState } from '@whiskeysockets/baileys';
import P from 'pino';
import fs from 'fs';

const SESSION_DIR = './sessions';

if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}

let sock = null;
let isConnecting = false;

export async function connectWhatsApp() {
  if (sock && sock.ws && sock.ws.readyState === 1) {
    console.log('WhatsApp já conectado.');
    return sock;
  }

  if (isConnecting) {
    console.log('Conexão em progresso...');
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        if (sock && sock.ws && sock.ws.readyState === 1) {
          clearInterval(interval);
          resolve(sock);
        }
      }, 500);
    });
  }

  isConnecting = true;

  try {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: true,
      logger: P({ level: 'silent' }),
      browser: Browsers.ubuntu('Chrome'),
    });

    sock.ev.on('creds.update', saveCreds);

    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout ao conectar')), 60000);

      sock.ev.on('connection.update', (update) => {
        const { connection } = update;

        if (connection === 'open') {
          clearTimeout(timeout);
          console.log('WhatsApp conectado!');
          isConnecting = false;
          resolve();
        }

        if (connection === 'close') {
          clearTimeout(timeout);
          console.log('Conexão fechada.');
          sock = null;
          isConnecting = false;
          reject(new Error('Conexão fechada antes de abrir'));
        }
      });
    });

    return sock;
  } catch (error) {
    console.error('Erro ao conectar WhatsApp:', error.message);
    isConnecting = false;
    throw error;
  }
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
      sock = null;
      console.log('WhatsApp desconectado.');
    } catch (error) {
      sock = null;
    }
  }
}
