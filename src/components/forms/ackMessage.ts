/** What we say about the confirmation email. "Accepted" only means our email provider took it; we never say it was delivered. */
export function ackMessage(ack: string | undefined, email: string): string {
  switch (ack) {
    case "accepted": return `We have asked our email provider to send a confirmation to ${email}. It can take a few minutes to arrive, and it may land in spam.`;
    case "pending": return `A confirmation email to ${email} is still being sent. If it does not arrive, your enquiry is saved all the same.`;
    case "already_sent": return "You sent this enquiry a moment ago, so we have not sent a second email.";
    default: return "We could not send a confirmation email just now, but your enquiry is saved. Please keep your reference.";
  }
}

