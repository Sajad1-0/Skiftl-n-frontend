import type { Metadata } from 'next';
import { LegalDoc, LegalSection } from '@/components/legal/legal-doc';
import { BRAND_DOMAIN, BRAND_NAME } from '@/lib/brand';

export const metadata: Metadata = {
  title: 'Integritetspolicy',
  description: `Hur ${BRAND_NAME} behandlar personuppgifter`,
};

const SUPPORT_EMAIL = `support@${BRAND_DOMAIN}`;
const CONTROLLER_NAME = 'Sajjad Ghaderi';

export default function PrivacyPage() {
  return (
    <LegalDoc title="Integritetspolicy" updatedLabel="Senast uppdaterad: 1 december 2026">
      <LegalSection title="1. Vem ansvarar för dina personuppgifter?">
        <p>
          Personuppgiftsansvarig för {BRAND_NAME} (www.{BRAND_DOMAIN}) är:
        </p>
        <p>
          <strong>{CONTROLLER_NAME}</strong>
          <br />
          E-post:{' '}
          <a
            className="font-medium text-foreground underline underline-offset-4"
            href={`mailto:${SUPPORT_EMAIL}`}
          >
            {SUPPORT_EMAIL}
          </a>
        </p>
        <p>
          Vi har inget dataskyddsombud. Skriv till e-postadressen ovan om du har frågor om hur vi
          hanterar dina uppgifter. Organisationsnummer och postadress kompletteras när firma med
          F-skatt är registrerad.
        </p>
      </LegalSection>

      <LegalSection title="2. Kort sammanfattning">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Vi sparar bara det du själv lägger in: konto, jobbprofiler, pass, och om du vill även
            sjukperioder, skatteinställningar och lönemål.
          </li>
          <li>Vi säljer aldrig dina uppgifter och använder dem inte för reklam från andra.</li>
          <li>
            Vi använder inga spårnings- eller marknadsföringscookies. En nödvändig httpOnly-sessioncookie
            håller dig inloggad (se avsnitt 5).
          </li>
          <li>
            Du kan ladda ner eller radera dina uppgifter under Konto i appen, eller kontakta{' '}
            {SUPPORT_EMAIL}.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Vilka uppgifter vi behandlar">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <span className="font-medium text-foreground">Konto</span> — förnamn, efternamn
            (valfritt), e-post, lösenord (bcrypt-hash), tidpunkt och version för godkända villkor.
            Rättslig grund: avtal. Lagring: så länge du har kontot.
          </li>
          <li>
            <span className="font-medium text-foreground">Arbetsdata</span> — jobbprofiler, pass,
            raster, anteckningar, beräknad lön/OB. Rättslig grund: avtal.
          </li>
          <li>
            <span className="font-medium text-foreground">Skatteinställningar och lönemål</span>{' '}
            (Premium). Rättslig grund: avtal.
          </li>
          <li>
            <span className="font-medium text-foreground">Sjukperioder</span> (Premium) — datum och
            valfri anteckning. Räknas som hälsouppgift. Rättslig grund: uttryckligt samtycke i appen
            (kan återkallas under Konto). Skriv inte diagnos i anteckningen.
          </li>
          <li>
            <span className="font-medium text-foreground">Betalning</span> — Stripe
            kund-/prenumerations-ID. Kortuppgifter hanteras bara av Stripe. Rättslig grund: avtal;
            bokföringsunderlag i 7 år där lag kräver.
          </li>
          <li>
            <span className="font-medium text-foreground">Tjänstemejl</span> — välkomst och andra
            mejl som behövs för kontot. Rättslig grund: avtal.
          </li>
          <li>
            <span className="font-medium text-foreground">Marknadsmejl</span> — t.ex. information om
            Premium-beta. Du kan avregistrera dig via länken i mejlet eller under Konto. Rättslig
            grund: berättigat intresse; upphör när du avregistrerar dig.
          </li>
          <li>
            <span className="font-medium text-foreground">Teknisk data</span> — IP, tidpunkt,
            webbläsare och fel i serverloggar. Rättslig grund: berättigat intresse. Lagring: enligt
            leverantörernas loggperioder (mål: max 90 dagar där vi styr).
          </li>
        </ul>
        <p>
          Inaktiva konton: om du inte loggat in på 24 månader skickar vi en påminnelse och raderar
          sedan kontot efter 30 dagar (när den funktionen är aktiverad).
        </p>
      </LegalSection>

      <LegalSection title="4. Mottagare (personuppgiftsbiträden)">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Railway Corporation — API och databas (EU-region där konfigurerat; loggar kan lagras i
            USA)
          </li>
          <li>Vercel Inc. — webbhosting</li>
          <li>Resend — e-postutskick</li>
          <li>
            Stripe — betalningar (i vissa delar självständigt personuppgiftsansvarig; se Stripe
            Privacy)
          </li>
        </ul>
        <p>
          Överföring utanför EU/EES skyddas via EU–US Data Privacy Framework och/eller EU:s
          standardavtalsklausuler där det krävs. Vi säljer aldrig personuppgifter.
        </p>
      </LegalSection>

      <LegalSection title="5. Cookies och lagring i webbläsaren">
        <p>
          Inga cookies för analys, spårning eller reklam. Vi använder en nödvändig
          httpOnly-sessioncookie (shiftkit_session) så du förblir inloggad (högst 8 timmar). Den kan
          inte läsas av JavaScript i webbläsaren.
        </p>
      </LegalSection>

      <LegalSection title="6. Säkerhet">
        <p>
          Lösenord som bcrypt-hash, HTTPS och begränsade inloggningsförsök. Vid
          personuppgiftsincident anmäler vi till IMY inom 72 timmar när det krävs.
        </p>
      </LegalSection>

      <LegalSection title="7. Dina rättigheter">
        <p>
          Du har rätt till tillgång, rättelse, radering, begränsning, dataportabilitet, invändning
          och att återkalla samtycke. Kontakta {SUPPORT_EMAIL}. Vi svarar inom en månad. Du kan
          klaga till Integritetsskyddsmyndigheten (IMY), www.imy.se.
        </p>
      </LegalSection>

      <LegalSection title="8. Ändringar">
        <p>
          Väsentliga ändringar meddelas i appen och via e-post innan de börjar gälla. Datumet för
          senaste ändring står högst upp.
        </p>
      </LegalSection>
    </LegalDoc>
  );
}
