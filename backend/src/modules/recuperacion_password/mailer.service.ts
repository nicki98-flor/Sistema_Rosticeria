import { Injectable, Logger } from '@nestjs/common';
import * as tls from 'tls';
import * as net from 'net';

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailerResult {
  enviado: boolean;
  mensaje: string;
  destinatario: string;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  /**
   * Obtiene la configuración SMTP desde variables de entorno
   */
  private getSmtpConfig() {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || '465', 10);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASSWORD;
    const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || user || '';

    const isConfigured = Boolean(host && user && pass);

    return {
      host: host || 'smtp.gmail.com',
      port,
      user: user || '',
      pass: pass || '',
      adminEmail,
      isConfigured,
    };
  }

  /**
   * Envía un correo electrónico mediante protocolo SMTP nativo sin dependencias externas
   */
  async sendMail(options: SendEmailOptions): Promise<MailerResult> {
    const config = this.getSmtpConfig();

    if (!config.isConfigured) {
      const aviso =
        'Servicio de correo SMTP no configurado: Faltan variables SMTP_HOST, SMTP_USER o SMTP_PASSWORD en el archivo .env. Notificación registrada internamente.';
      this.logger.warn(`[SMTP No Configurado] ${aviso}`);
      this.logger.log(`[SMTP Notificación para Admin] Destino: ${options.to} | Asunto: ${options.subject}`);

      return {
        enviado: false,
        mensaje: aviso,
        destinatario: options.to,
      };
    }

    return new Promise((resolve) => {
      try {
        const isSecure = config.port === 465;
        const socket = isSecure
          ? tls.connect({
              host: config.host,
              port: config.port,
              rejectUnauthorized: true,
            })
          : net.connect({
              host: config.host,
              port: config.port,
            });

        let step = 0;
        let responseBuffer = '';

        const timeout = setTimeout(() => {
          socket.destroy();
          this.logger.error('[SMTP Timeout] La conexión con el servidor SMTP tardó demasiado.');
          resolve({
            enviado: false,
            mensaje: 'Tiempo de espera agotado al conectar con el servidor SMTP.',
            destinatario: options.to,
          });
        }, 12000);

        socket.on('error', (err) => {
          clearTimeout(timeout);
          this.logger.error(`[SMTP Error] Error en socket SMTP: ${err.message}`);
          resolve({
            enviado: false,
            mensaje: `Error de conexión con servidor de correo: ${err.message}`,
            destinatario: options.to,
          });
        });

        const sendCmd = (cmd: string) => {
          socket.write(cmd + '\r\n');
        };

        socket.on('data', (data) => {
          responseBuffer = data.toString();
          const code = responseBuffer.substring(0, 3);

          if (step === 0 && (code === '220' || code === '250')) {
            step = 1;
            sendCmd(`EHLO localhost`);
          } else if (step === 1 && code === '250') {
            step = 2;
            sendCmd('AUTH LOGIN');
          } else if (step === 2 && code === '334') {
            step = 3;
            sendCmd(Buffer.from(config.user).toString('base64'));
          } else if (step === 3 && code === '334') {
            step = 4;
            sendCmd(Buffer.from(config.pass).toString('base64'));
          } else if (step === 4 && code === '235') {
            step = 5;
            sendCmd(`MAIL FROM:<${config.user}>`);
          } else if (step === 5 && code === '250') {
            step = 6;
            sendCmd(`RCPT TO:<${options.to}>`);
          } else if (step === 6 && code === '250') {
            step = 7;
            sendCmd('DATA');
          } else if (step === 7 && code === '354') {
            step = 8;
            const boundary = `----=_Part_${Date.now()}`;
            const rawMessage = [
              `From: "Broaster Express Security" <${config.user}>`,
              `To: <${options.to}>`,
              `Subject: =?UTF-8?B?${Buffer.from(options.subject).toString('base64')}?=`,
              `MIME-Version: 1.0`,
              `Content-Type: multipart/alternative; boundary="${boundary}"`,
              ``,
              `--${boundary}`,
              `Content-Type: text/plain; charset=utf-8`,
              `Content-Transfer-Encoding: base64`,
              ``,
              Buffer.from(options.text).toString('base64'),
              ``,
              `--${boundary}`,
              `Content-Type: text/html; charset=utf-8`,
              `Content-Transfer-Encoding: base64`,
              ``,
              Buffer.from(options.html).toString('base64'),
              ``,
              `--${boundary}--`,
              `.`,
            ].join('\r\n');

            socket.write(rawMessage + '\r\n');
          } else if (step === 8 && code === '250') {
            step = 9;
            clearTimeout(timeout);
            sendCmd('QUIT');
            socket.end();
            this.logger.log(`[SMTP Éxito] Notificación enviada exitosamente a ${options.to}`);
            resolve({
              enviado: true,
              mensaje: 'Correo electrónico enviado exitosamente.',
              destinatario: options.to,
            });
          } else if (parseInt(code, 10) >= 400) {
            clearTimeout(timeout);
            socket.destroy();
            this.logger.error(`[SMTP Rechazo] Código ${code}: ${responseBuffer.trim()}`);
            resolve({
              enviado: false,
              mensaje: `El servidor SMTP rechazó la solicitud (código ${code}): ${responseBuffer.trim()}`,
              destinatario: options.to,
            });
          }
        });
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Error desconocido al enviar correo';
        this.logger.error(`[SMTP Excepción] ${errorMsg}`);
        resolve({
          enviado: false,
          mensaje: errorMsg,
          destinatario: options.to,
        });
      }
    });
  }

  /**
   * Retorna el correo del administrador configurado
   */
  getAdminEmail(): string {
    return process.env.ADMIN_NOTIFICATION_EMAIL || process.env.SMTP_USER || '';
  }

  isConfigured(): boolean {
    return this.getSmtpConfig().isConfigured;
  }
}
