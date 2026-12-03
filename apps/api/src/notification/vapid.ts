export type VapidConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

function present(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

/** Null when the operator has not turned browser alerts on. */
export function readVapidConfig(): VapidConfig | null {
  const publicKey = present("VAPID_PUBLIC_KEY");
  const privateKey = present("VAPID_PRIVATE_KEY");
  const subject = present("VAPID_SUBJECT");
  if (!publicKey || !privateKey || !subject) return null;
  if (!subject.startsWith("mailto:") && !subject.startsWith("https://")) {
    return null;
  }
  return { publicKey, privateKey, subject };
}
