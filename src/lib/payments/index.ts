import { getActivePaymentMode } from "@/lib/config";
import type { PaymentAdapter } from "./types";
import { SandboxPaymentAdapter } from "./sandbox-adapter";
import { PaymobPaymentAdapter } from "./paymob-adapter";

/**
 * Safe payment adapter factory.
 * Defaults to Sandbox with zero merchant keys required so demos always deploy cleanly.
 */
export function getPaymentAdapter(): PaymentAdapter {
  const mode = getActivePaymentMode();
  if (mode === "paymob") {
    return new PaymobPaymentAdapter();
  }
  return new SandboxPaymentAdapter();
}

export * from "./types";
