import React from 'react';
import { SITE } from '../lib/site';

/**
 * What FinSight keeps and where it goes, in plain words. Shown on the register page and in the
 * "Your data" dialog. Each point must stay true to the code (see server/src/services/accountData.js).
 */
export const PRIVACY_POINTS = [
  {
    title: 'What is kept',
    text: 'Your name, email, income and age; the transactions read from the statements you upload (date, description, amount, category); and the budgets, goals, savings, commitments, checks and advisor chats you create.',
  },
  {
    title: 'Statement files and passwords',
    text: 'An uploaded file is read for its transactions and then deleted from the server. A PDF password is used once to open the file and is never saved. FinSight never asks for your online banking login.',
  },
  {
    title: 'The AI advisor',
    text: 'When you ask the advisor a question, your question and a summary of your figures (such as spending, goals, debts and your latest checks) are sent to the AI provider shown in the chat, Google Gemini or OpenAI, to write the reply. Your name and email are not sent. The provider’s own terms apply to what it receives.',
  },
  {
    title: 'Location and this device',
    text: 'Your location is read only if you press Use my location in your profile, and only to suggest your state; it is worked out in your browser and never sent or kept. Only the state you save is stored. If you choose, this browser remembers your email, last page and month for the next sign-in; Forget this device clears it.',
  },
  {
    title: 'Your password',
    text: 'Stored only as a one-way hash, so nobody can read it back.',
  },
  {
    title: 'Where it is kept',
    text: `In a MySQL database on the FinSight server${SITE.dataLocation ? ` in ${SITE.dataLocation}` : ''}, reached only through the app over an encrypted (HTTPS) connection. It is used only to run FinSight for you: it is not sold, shared for advertising or used to train models.`,
  },
  {
    title: 'Your control',
    text: `From the account menu you can download everything stored about you, or delete your account and all of its data. Personal Data Protection Act 2010 (Malaysia).${SITE.contactEmail ? ` For any other request about your data, write to ${SITE.contactEmail}.` : ''}`,
  },
];

export default function PrivacyNotice({ className = '' }) {
  return (
    <dl className={`space-y-2.5 ${className}`}>
      {PRIVACY_POINTS.map((p) => (
        <div key={p.title}>
          <dt className="text-sm font-semibold text-ink">{p.title}</dt>
          <dd className="t-note">{p.text}</dd>
        </div>
      ))}
    </dl>
  );
}
