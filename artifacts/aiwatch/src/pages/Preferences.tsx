import { useEffect, useState } from "react";
import { Link, useSearchParams } from "wouter";
import { deliveryPreferences, type SubscriberStatus } from "@workspace/api-client-react";
import { DeliveryPreferences } from "@/components/DeliveryPreferences";
import { Layout } from "@/components/Layout";

export default function Preferences() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [current, setCurrent] = useState<SubscriberStatus | null>(null);
  const [problem, setProblem] = useState<"" | "invalid" | "failed">(token ? "" : "invalid");

  useEffect(() => {
    if (!token) return;
    let active = true;
    deliveryPreferences({ token })
      .then((result) => { if (active) setCurrent(result); })
      .catch((err: { status?: number } | null) => { if (active) setProblem(err?.status === 404 ? "invalid" : "failed"); });
    return () => { active = false; };
  }, [token]);

  return (
    <Layout>
      <div className="max-w-xl">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Delivery preferences</h1>
        {problem === "invalid" && <p role="alert" className="text-muted-foreground">This link does not work. Copy the whole link from the email and try again, or email brief@aukizan.com.</p>}
        {problem === "failed" && <p role="alert" className="text-muted-foreground">Your preferences could not be loaded. Check your connection and reload the page.</p>}
        {!problem && !current && <p role="status" className="text-muted-foreground">Loading your preferences</p>}
        {current && (
          <>
            <p className="text-muted-foreground">Choose when the Aukizan Weekly Brief arrives.</p>
            <DeliveryPreferences token={token} current={current} />
            <Link href={`/unsubscribe?token=${token}`} className="mt-6 inline-block py-2 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground">Unsubscribe</Link>
          </>
        )}
      </div>
    </Layout>
  );
}
