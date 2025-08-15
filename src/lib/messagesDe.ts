export const messagesDe = {
  title: 'Vertragskündigung',
  sections: {
    personal: 'Persönliche Daten',
    cancellation: 'Kündigung',
    notice: 'Bitte beachten Sie Folgendes',
  },
  fields: {
    firstName: 'Vorname',
    lastName: 'Nachname',
    email: 'E‑Mail Adresse',
    contractType: 'Vertragsart',
    cancelType: 'Art der Kündigung',
  },
  defaults: {
    contractType: 'Yahoo Mail Pro',
    cancelType: 'sofortige Kündigung',
  },
  actions: {
    submit: 'Jetzt Kündigung abschicken',
  },
  info: {
    notice:
      'Sobald Sie die Kündigung abschicken, erhalten Sie eine Bestätigungsnachricht in Ihrem E‑Mail Postfach. Öffnen Sie bitte diese E‑Mail und bestätigen Sie durch Klick auf den Link in der E‑Mail. Sollten Sie keinen Zugang zu Ihrem E‑Mail Postfach haben, kontaktieren Sie bitte: 00 800 6633 2222.',
  },
  success: {
    registered: 'E‑Mail wurde registriert.',
    exists: 'E‑Mail ist bereits registriert.',
  },
  errors: {
    invalidEmail: 'Ungültige E‑Mail‑Adresse.',
    generic: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.',
  },
} as const;

export type MessagesDe = typeof messagesDe;


