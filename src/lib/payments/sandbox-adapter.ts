import crypto from "node:crypto";
import type {
  CreatePaymentSessionInput,
  CreatePaymentSessionResult,
  PaymentAdapter,
} from "./types";

export class SandboxPaymentAdapter implements PaymentAdapter {
  readonly provider = "SANDBOX" as const;

  async createSession(input: CreatePaymentSessionInput): Promise<CreatePaymentSessionResult> {
    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const providerReference = `SBX-${input.referenceCode}-${suffix}`;
    return {
      provider: "SANDBOX",
      providerReference,
      redirectUrl: `/checkout/pay/${encodeURIComponent(input.referenceCode)}`,
      rawPayload: {
        mode: "sandbox",
        method: input.method,
        amountEgp: input.amountEgp,
      },
    };
  }
}
