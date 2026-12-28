import type { ReactNode } from "react";
import { Layout } from "@/components/Layout";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-8">
    <h2 className="text-xl font-display font-bold text-foreground mb-2">{title}</h2>
    <div className="space-y-3 text-foreground/85 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2">{children}</div>
  </section>
);

const Mail = () => <a href="mailto:brief@aukizan.com">brief@aukizan.com</a>;

export default function Privacy() {
  return (
    <Layout>
      <article className="max-w-2xl">
        <h1 className="text-3xl font-display font-bold text-foreground mb-1">Privacy</h1>
        <p className="text-muted-foreground">Last updated 28 December 2026</p>

        <Section title="Who is responsible">
          <p>Auvane Limited, trading as Aukizan, is responsible for the personal data described here. It is registered in England and Wales, company number 13726607. Registered office: 61 Bridge Street, Kington, United Kingdom, HR5 3DJ.</p>
          <p>For any question or request about your data, email <Mail />.</p>
        </Section>

        <Section title="The weekly brief">
          <p>If you sign up, we keep:</p>
          <ul>
            <li>your email address</li>
            <li>the dates you signed up, confirmed and unsubscribed</li>
            <li>the day and time you want the brief, and which issues we sent you</li>
            <li>the website or campaign that brought you here, if your browser or the link shows it</li>
          </ul>
          <p>We use this to send the brief and to see which channels bring subscribers. The legal basis for sending the brief is your consent. You can withdraw it at any time with the unsubscribe link in every brief. The legal basis for measuring channels is our legitimate interest in knowing where to promote Aukizan.</p>
          <p>Emails show Aukizan as the sender. They may come from another domain that Auvane Limited runs.</p>
        </Section>

        <Section title="Accounts">
          <p>You can read Aukizan without an account. If you sign in by email, we keep your email address and the date you last signed in. If you sign in with GitHub, we receive your email address, name and profile picture from GitHub. We also keep the items you save and your settings, so that they are there when you return. The legal basis is providing the service you asked for.</p>
        </Section>

        <Section title="Visitor statistics">
          <p>Vercel Web Analytics counts page views without cookies. It records the page, the referring website, the country and the type of browser and device. We remove search terms before anything is sent. The legal basis is our legitimate interest in understanding how the site is used.</p>
        </Section>

        <Section title="Storage on your device">
          <p>Your browser stores your display settings, the time you last opened notifications and, if you sign in, your sign-in session. There are no advertising or tracking cookies.</p>
        </Section>

        <Section title="Companies that process data for us">
          <ul>
            <li>Vercel hosts the site and provides visitor statistics.</li>
            <li>Supabase stores the database and handles sign-in.</li>
            <li>Resend sends our emails, including sign-in codes.</li>
            <li>Cloudflare checks that sign-in codes are requested by people, not bots. When you open the sign-in page, it receives your IP address and details of your browser.</li>
          </ul>
          <p>Your browser also loads fonts from Google, which receives your IP address when it does. Some of these companies process data outside the UK, including in the United States. We do not sell personal data.</p>
        </Section>

        <Section title="How long we keep it">
          <ul>
            <li>Addresses that are never confirmed are deleted after about 30 days.</li>
            <li>Confirmed addresses are kept until you unsubscribe.</li>
            <li>After you unsubscribe, we keep your address only so that we do not email you again. Ask us to delete it and we will.</li>
            <li>Account data is kept until you ask us to delete your account.</li>
          </ul>
        </Section>

        <Section title="Your rights">
          <p>You can ask for a copy of your data, or ask us to correct it, delete it, limit how we use it or send it to another service. You can also object to how we use it. Email <Mail /> and we will reply within one month.</p>
          <p>If you are unhappy with our answer, you can complain to the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner's Office</a>.</p>
        </Section>
      </article>
    </Layout>
  );
}
