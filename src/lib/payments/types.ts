export type PaymentMethod = "COD" | "PAYMOB_CARD" | "APPLE_PAY";
export type PaymentProvider = "NONE" | "SANDBOX" | "PAYMOB";
export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface CreatePaymentSessionInput {
  orderId: string;
  referenceCode: string;
  amountEgp: number;
  method: Exclude<PaymentMethod, "COD">;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
}

export interface CreatePaymentSessionResult {
  provider: Exclude<PaymentProvider, "NONE">;
  providerReference: string;
  redirectUrl: string;
  rawPayload?: Record<string, unknown>;
}

export interface PaymentAdapter {
  readonly provider: Exclude<PaymentProvider, "NONE">;
  createSession(input: CreatePaymentSessionInput): Promise<CreatePaymentSessionResult>;
}
