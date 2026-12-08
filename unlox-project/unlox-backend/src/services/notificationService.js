export function notify(event, payload={}) {
  // Demo adapter: replace this logger with approved email/SMS/WhatsApp providers.
  console.log(`[notification:${event}]`, JSON.stringify(payload));
}
