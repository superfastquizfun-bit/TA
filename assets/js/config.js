/* ==========================================================================
   DKSFQ Tech — single source of truth for contact details.
   Change the phone / email / WhatsApp / Telegram HERE, once.
   Every page, every button, every footer link follows automatically.
   ========================================================================== */
window.DKSFQ_CONTACT = {
  displayPhone: '+91 79003 64241',
  telNumber: '+917900364241',
  email: 'admin@superfastquiz.in',
  whatsappNumber: '917900364241',
  telegramUsername: 'dksfq',
  defaultGreeting: 'Hi DKSFQ Tech, I would like to discuss a project requirement.',
  siteUrl: 'https://dksfq.superfastquiz.in',

  whatsapp(message) {
    const num = String(this.whatsappNumber || '').replace(/[^0-9]/g, '');
    const text = encodeURIComponent(message || this.defaultGreeting);
    return `https://wa.me/${num}?text=${text}`;
  },

  telegram(message) {
    const handle = String(this.telegramUsername || '').replace(/^@/, '').trim();
    const base = handle.startsWith('http') ? handle : `https://t.me/${handle}`;
    if (!message) return base;
    return `https://t.me/share/url?url=${encodeURIComponent(this.siteUrl + '/')}&text=${encodeURIComponent(message)}`;
  },

  mail(subject, body) {
    const s = encodeURIComponent(subject || 'DKSFQ Tech — Project Inquiry');
    const b = encodeURIComponent(body || this.defaultGreeting);
    return `mailto:${this.email}?subject=${s}&body=${b}`;
  },
};

/* Applied on every page by core.js.
   Optional args (brief, subject) let a form push its own pre-filled message
   into the footer/contact links and the Email/WhatsApp/Telegram brief buttons. */
window.applyContactLinks = function applyContactLinks(brief, subject) {
  const C = window.DKSFQ_CONTACT;
  if (!C) return;

  const telHref = 'tel:' + String(C.telNumber).replace(/\s+/g, '');
  const mailHref = brief ? C.mail(subject || 'DKSFQ Tech — Project Brief', brief) : C.mail();
  const waHref = C.whatsapp(brief || undefined);
  const tgHref = C.telegram(brief || undefined);

  const setAll = (selector, href) => {
    document.querySelectorAll(selector).forEach((el) => { el.href = href; });
  };

  setAll('[data-contact="tel"]', telHref);
  setAll('[data-contact="email"]', mailHref);
  setAll('[data-contact="whatsapp"]', waHref);
  setAll('[data-contact="telegram"]', tgHref);

  document.querySelectorAll('[data-contact-text="phone"]').forEach((el) => { el.textContent = C.displayPhone; });
  document.querySelectorAll('[data-contact-text="email"]').forEach((el) => { el.textContent = C.email; });

  if (brief) {
    if (document.getElementById('sendEmailBriefBtn')) document.getElementById('sendEmailBriefBtn').href = mailHref;
    if (document.getElementById('sendWhatsappBriefBtn')) document.getElementById('sendWhatsappBriefBtn').href = waHref;
    if (document.getElementById('sendTelegramBriefBtn')) document.getElementById('sendTelegramBriefBtn').href = tgHref;
  }
};
