import { cookies } from "next/headers";
import { ADMIN_LOCALE_COOKIE, isLocale, LOCALE_COOKIE, type Locale } from "./i18n";

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE)?.value;
  return isLocale(raw) ? raw : "ar";
}

export async function getServerAdminLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_LOCALE_COOKIE)?.value;
  return isLocale(raw) ? raw : "ar";
}
