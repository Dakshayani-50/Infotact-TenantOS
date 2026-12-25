import nodemailer from 'nodemailer';
import { config } from '../config/env.js';
import { RESET_TTL_MINUTES } from '../utils/resetToken.js';

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Builds the password reset email (plain text + simple HTML).
export function buildResetEmail({ name, link, from }) {
  const text = [
    `Hi ${name},`,
    '',
    'We received a request to reset the password for your TenantOS Super Admin account.',
    `Open this link to choose a new password (it works once and expires in ${RESET_TTL_MINUTES} minutes):`,
    link,
    '',
    'If you did not ask for this, you can ignore this email. Your password stays the same.',
  ].join('\n');
  const html =
    `<p>Hi ${escapeHtml(name)},</p>` +
    '<p>We received a request to reset the password for your TenantOS Super Admin account.</p>' +
    `<p><a href="${escapeHtml(link)}">Choose a new password</a><br>This link works once and expires in ${RESET_TTL_MINUTES} minutes.</p>` +
    '<p>If you did not ask for this, you can ignore this email. Your password stays the same.</p>';
  return { from, subject: 'Reset your TenantOS password', text, html };
}

// Sends through SMTP when SMTP_HOST is set. Otherwise (local development) the link is printed in the
// backend terminal instead. In production without SMTP, the link is NOT printed, because logs are not a safe place for it.
export function createMailer({ smtp, isProduction, log = console, createTransport = nodemailer.createTransport } = {}) {
  const transport = smtp.host
    ? createTransport({ host: smtp.host, port: smtp.port, secure: smtp.port === 465, auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined })
    : null;

  return {
    configured: Boolean(transport),
    async sendResetEmail({ to, name, link }) {
      if (!transport) {
        if (isProduction) log.warn('Password reset requested, but SMTP is not configured, so no email was sent.');
        else log.info(`[dev] Password reset link for ${to}: ${link}`);
        return { sent: false };
      }
      await transport.sendMail({ to, ...buildResetEmail({ name, link, from: smtp.from }) });
      return { sent: true };
    },
  };
}

export const mailer = createMailer({ smtp: config.smtp, isProduction: config.isProduction });
