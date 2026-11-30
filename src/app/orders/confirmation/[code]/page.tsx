import { redirect } from "next/navigation";

export default function LegacyConfirmationRedirectPage() {
  redirect("/orders?placed=1");
}
