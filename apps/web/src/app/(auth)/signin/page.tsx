import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { SignInCard } from "@/components/sign-in-card";
import { authOptions, emailEnabled } from "@/lib/auth";

export default async function SignInPage() {
  const session = await getServerSession(authOptions);

  if (session?.user?.id) {
    redirect("/inbox");
  }

  return (
    <section className="mx-auto max-w-lg">
      <SignInCard allowEmail={emailEnabled} />
    </section>
  );
}
