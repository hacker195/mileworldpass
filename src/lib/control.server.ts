import { createHash, timingSafeEqual } from "node:crypto";
import { getRequest, useSession } from "@tanstack/react-start/server";

export function passwordMatches(input: string, expected: string) {
  return timingSafeEqual(createHash("sha256").update(input).digest(), createHash("sha256").update(expected).digest());
}

export async function controlSession() {
  const password = process.env['CONTROL_SESSION_SECRET'];
  if (!password) throw new Error("No se pudo abrir el panel privado.");
  return useSession<{ unlocked?: boolean }>({
    password, name: "mileworld-control", maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: new URL(getRequest().url).protocol === "https:", sameSite: "lax", path: "/" },
  });
}