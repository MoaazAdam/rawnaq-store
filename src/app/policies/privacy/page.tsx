import { PolicyArticle } from "@/components/store/PolicyArticle";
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
      <main className="page-wrap section-space flex-1">
        <PolicyArticle locale={locale} path="privacy" title={isAr ? "سياسة الخصوصية" : "Privacy Policy"}>
        <div className="space-y-4">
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
        </div>
        </PolicyArticle>
      </main>
      <StoreFooter />
    </div>
  );
}
