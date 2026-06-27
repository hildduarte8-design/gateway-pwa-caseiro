import { Baileys, Browsers } from '@whiskeysockets/baileys';
import P from 'pino';
import path from 'path';
import fs from 'fs';

const SESSION_DIR = './sessions';

// Garantir que a pasta de sessões existe
if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}

let sock = null;
let isConnecting = false;

export async function connectWhatsApp() {
  if (sock && sock.ws && sock.ws.readyState === 1) {
    console.log('✅ WhatsApp já conectado.');
    return sock;
  }

  if (isConnecting) {
    console.log('⏳ Conexão em progresso...');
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
    const { default: makeWASocket } = await import('@whiskeysockets/baileys');
    const { default: makeInMemoryStore } = await import('@whiskeysockets/baileys/lib/Store');
    const { useMultiFileAuthState } = await import('@whiskeysockets/baileys');

    const store = makeInMemoryStore({ logger: P({ level: 'silent' }) });

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: true,
      logger: P({ level: 'silent' }),
      browser: Browsers.ubuntu('Chrome'),
    });

    store?.bind(sock.ev);

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === 'close') {
        console.log('❌ Conexão fechada. Tentando reconectar...');
        sock = null;
        isConnecting = false;
      }
      if (connection === 'open') {
        console.log('✅ WhatsApp conectado com sucesso!');
        isConnecting = false;
      }
    });

    return sock;
  } catch (error) {
    console.error('❌ Erro ao conectar WhatsApp:', error.message);
    isConnecting = false;
    throw error;
  }
}

export async function sendWhatsAppMessage(phoneNumber, message) {
  try {
    const socket = await connectWhatsApp();

    // Garantir formato correto: 5533999999999@s.whatsapp.net
    const jid = phoneNumber.includes('@s.whatsapp.net')
      ? phoneNumber
      : `${phoneNumber}@s.whatsapp.net`;

    await socket.sendMessage(jid, { text: message });

    console.log(`✅ Mensagem enviada para ${phoneNumber}`);
    return true;
  } catch (error) {
    console.error(`❌ Erro ao enviar para ${phoneNumber}:`, error.message);
    return false;
  }
}

export async function disconnectWhatsApp() {
  if (sock) {
    try {
      await sock.logout();
      sock = null;
      console.log('👋 WhatsApp desconectado.');
    } catch (error) {
      console.error('Erro ao desconectar:', error.message);
    }
  }
}

export function getWhatsAppSocket() {
  return sock;
}
