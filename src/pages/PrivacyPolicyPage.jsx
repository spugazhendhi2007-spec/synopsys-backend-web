import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, ExternalLink } from 'lucide-react';
import { INSTITUTION } from '../data/institution';
import { WORKSHOP } from '../data/workshop';

export function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen pt-28 sm:pt-32 pb-24 bg-[#F7F6FA]">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[0.88rem] font-medium text-[#5A5368] hover:text-[#5A2982] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to workshop
        </Link>

        <article className="rounded-[28px] bg-white border border-[#120F1A]/10 p-6 sm:p-10 space-y-8 shadow-[0_14px_40px_rgba(25,12,42,0.06)]">
          <header className="border-b border-[#120F1A]/10 pb-6">
            <p className="text-[0.82rem] font-medium text-[#5A2982]">
              {INSTITUTION.compactIdentity} · {WORKSHOP.brand.title}
            </p>
            <h1 className="display-md text-[#120F1A] mt-2">Privacy Policy</h1>
            <p className="text-[0.86rem] text-[#5A5368] mt-2">
              Effective for {WORKSHOP.brand.edition} ({WORKSHOP.event.datesDisplay}) · Timezone: {INSTITUTION.timezoneLabel}
            </p>
          </header>

          <section className="space-y-2.5 text-[0.95rem] leading-relaxed text-[#393446]">
            <h2 className="font-display text-[1.15rem] font-semibold text-[#120F1A]">1. Information we collect</h2>
            <p>
              When you register for the workshop, we collect only what is needed to administer your seat, lab workstation access, certificate, and manual payment verification: full name, email address, mobile/WhatsApp number, participant category, college/organization, department or role, UPI Transaction ID/UTR, and your uploaded payment screenshot.
            </p>
            <p>
              If you optionally tick the accommodation request checkbox, we also record your expected check-in and check-out date/time so accommodation volunteers can contact you separately.
            </p>
          </section>

          <section className="space-y-2.5 text-[0.95rem] leading-relaxed text-[#393446]">
            <h2 className="font-display text-[1.15rem] font-semibold text-[#120F1A]">2. How your payment proof is protected</h2>
            <p>
              Uploaded UPI screenshots are stored in a <strong>private Supabase Storage bucket</strong> and are never publicly listed or indexed by search engines. Only authenticated, approved {INSTITUTION.departmentShort} supervisors can generate short-lived signed links to inspect screenshots for manual payment verification.
            </p>
          </section>

          <section className="space-y-2.5 text-[0.95rem] leading-relaxed text-[#393446]">
            <h2 className="font-display text-[1.15rem] font-semibold text-[#120F1A]">3. Use and sharing of data</h2>
            <p>
              Your registration data is used strictly by the {INSTITUTION.department} at {INSTITUTION.name} for event operations, attendance rosters, certificate issuance, official workshop emails, and optional accommodation coordination. We do not sell, rent, or publicly publish participant emails, phone numbers, or payment proofs.
            </p>
          </section>

          <section className="space-y-2.5 text-[0.95rem] leading-relaxed text-[#393446]">
            <h2 className="font-display text-[1.15rem] font-semibold text-[#120F1A]">4. Retention, corrections, and deletion</h2>
            <p>
              Submitted registration records and payment verification metadata are retained for institutional event accounting and certificate verification. You may request a correction or eligible deletion by contacting our official mailbox below. Deleting a registration does not automatically refund transferred funds.
            </p>
          </section>

          <section className="rounded-2xl bg-[#F6F1FC] border border-[#5A2982]/18 p-5 text-[0.9rem] text-[#35184D] space-y-2">
            <div className="font-display font-semibold text-[#120F1A]">Privacy &amp; Event Contact</div>
            <p>{INSTITUTION.department}<br />{INSTITUTION.name}<br />{INSTITUTION.addressSingleLine}</p>
            <div className="flex flex-wrap gap-4 pt-1">
              <a
                href={`mailto:${INSTITUTION.email}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#5A2982] hover:underline"
              >
                <Mail className="w-4 h-4" />
                {INSTITUTION.email}
              </a>
              <a
                href={INSTITUTION.contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#5A2982] hover:underline"
              >
                SIET Contact Page
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}

export default PrivacyPolicyPage;
