import crypto from "node:crypto";
import { getServerSecurityConfig } from "@/lib/config";
import type {
  CreatePaymentSessionInput,
  CreatePaymentSessionResult,
  PaymentAdapter,
} from "./types";

/**
 * Verifies Paymob HMAC SHA-512 signature for webhook callbacks.
 * Returns false safely if HMAC secret is unconfigured.
 */
export function verifyPaymobHmac(concatenatedValues: string, receivedHmac: string): boolean {
  const { payment } = getServerSecurityConfig();
  if (!payment.paymobHmacSecret || !receivedHmac) return false;

  const expected = crypto
    .createHmac("sha512", payment.paymobHmacSecret)
    .update(concatenatedValues)
    .digest("hex");

  const a = Buffer.from(expected.toLowerCase(), "utf8");
  const b = Buffer.from(receivedHmac.toLowerCase(), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Dormant Paymob Unified Checkout adapter.
 * Only selected when PAYMENT_MODE="paymob" AND all required merchant env vars exist.
 */
export class PaymobPaymentAdapter implements PaymentAdapter {
  readonly provider = "PAYMOB" as const;

  async createSession(input: CreatePaymentSessionInput): Promise<CreatePaymentSessionResult> {
    const { payment, appUrl } = getServerSecurityConfig();
    const integrationId =
      input.method === "APPLE_PAY" && payment.paymobApplePayIntegrationId
        ? Number(payment.paymobApplePayIntegrationId)
        : Number(payment.paymobCardIntegrationId);

    const res = await fetch("https://accept.paymob.com/v1/intention/", {
      method: "POST",
      headers: {
        Authorization: `Token ${payment.paymobSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountEgp * 100,
        currency: "EGP",
        payment_methods: [integrationId],
        special_reference: input.referenceCode,
        billing_data: {
          first_name: input.customerName.split(" ")[0] || "Customer",
          last_name: input.customerName.split(" ").slice(1).join(" ") || "Rawnaq",
          email: input.customerEmail || "customer@rawnaq-store.com",
          phone_number: input.customerPhone,
        },
        redirection_url: `${appUrl}/orders?paid=1&ref=${encodeURIComponent(input.referenceCode)}`,
      }),
    });

    if (!res.ok) {
      throw new Error(`Paymob intention API returned ${res.status}`);
    }

    const data = (await res.json()) as {
      id?: string;
      client_secret?: string;
    };

    const providerReference = String(data.id || `PMB-${input.referenceCode}`);
    const publicKey = payment.paymobPublicKey;
    const redirectUrl =
      data.client_secret && publicKey
        ? `https://accept.paymob.com/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`
        : `/checkout/pay/${encodeURIComponent(input.referenceCode)}`;

    return {
      provider: "PAYMOB",
      providerReference,
      redirectUrl,
      rawPayload: { intentionId: data.id },
    };
  }
}
