import type { Metadata } from "next";
import { getPublicStoreConfig } from "@/lib/config";
import { getServerLocale } from "@/lib/i18n-server";
import { buildAlternates } from "@/lib/seo";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  const cfg = getPublicStoreConfig();
  return {
    title:
      locale === "ar" ? `سياسة الخصوصية | ${cfg.storeName}` : `Privacy Policy | ${cfg.storeName}`,
    alternates: buildAlternates("/policies/privacy", locale),
  };
}

export default async function PrivacyPolicyPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <h1 className="text-3xl font-extrabold text-[var(--fg)]">
          {isAr ? "سياسة الخصوصية" : "Privacy Policy"}
        </h1>
        <article className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
          <p>
            {isAr
              ? "نحترم خصوصية عملائنا ونلتزم بحماية بياناتهم الشخصية. نستخدم المعلومات التي تقدمها (مثل الاسم، رقم الهاتف، العنوان، والبريد الإلكتروني) فقط لتنفيذ طلباتك والتواصل معك بشأن حالة الطلب."
              : "We respect your privacy and protect your personal data. Information you provide (name, phone, address, email) is used strictly to fulfill orders and send order updates."}
          </p>
          <p>
            {isAr
              ? "لا نقوم ببيع أو مشاركة بياناتك مع أي أطراف خارجية غير ضرورية لتنفيذ الطلب. كما نستخدم جلسات آمنة ومشفرة لحماية حسابك."
              : "We never sell your personal information to third parties. Sessions and authentication tokens are signed and protected with strict cookie flags."}
          </p>
        </article>
      </main>
      <StoreFooter />
    </div>
  );
}
