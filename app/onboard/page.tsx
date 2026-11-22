import { requireUser, hasConsent } from "@/lib/auth/session";
import { Card, PageHeader } from "@/components/ui";
import { CONSENT_POINTS, CONSENT_VERSION } from "@/lib/privacy/consent";
import { ROLES } from "@/lib/skills/taxonomy";
import { ConsentForm } from "./ConsentForm";
import { OnboardForm } from "./OnboardForm";

export default async function Onboard() {
  const user = await requireUser();
  if (!(await hasConsent(user.id))) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader eyebrow="Before we start" title="Your data and your consent" />
        <Card>
          <ConsentForm points={CONSENT_POINTS} version={CONSENT_VERSION} />
        </Card>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow="New diagnosis" title="Tell us where you want to go">
        <p>We remove emails and phone numbers from your resume before any AI step sees it.</p>
      </PageHeader>
      <Card>
        <OnboardForm roles={ROLES.map((r) => ({ roleKey: r.roleKey, title: r.title }))} demo={process.env.NODE_ENV !== "production"} />
      </Card>
    </div>
  );
}
