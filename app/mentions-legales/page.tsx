import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions légales — Pressing & Retoucherie, Paris 15e",
  description:
    "Mentions légales du site www.pressing-retoucherie.com — Assib Retoucherie et Pressing, 243 rue de La Croix-Nivert, 75015 Paris.",
};

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="bg-[#FFFDF9] rounded-2xl shadow p-5 border border-[#C9A24B]/30">
      <h2 className="font-serif font-bold text-lg text-[#0F3D2E]">{titre}</h2>
      <div className="mt-3 text-sm text-neutral-700 leading-relaxed space-y-1.5">{children}</div>
    </section>
  );
}

export default function MentionsLegales() {
  return (
    <main className="bg-[#FAF7F0] min-h-screen text-neutral-900">
      <header className="bg-[#0F3D2E] text-[#FAF7F0] shadow-lg border-b border-[#C9A24B]/40">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <p className="font-serif font-bold">PRESSING &amp; RETOUCHERIE</p>
          <a href="/" className="text-[#C9A24B] text-sm font-medium hover:text-[#FAF7F0] underline decoration-[#C9A24B]/40 no-underline">
            ← Retour au site
          </a>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-10 space-y-5">
        <h1 className="font-serif text-3xl font-black text-[#0F3D2E]">Mentions légales</h1>
        <p className="text-sm text-neutral-600">
          Conformément à l&apos;article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans
          l&apos;économie numérique (LCEN), voici l&apos;identité des différents intervenants du site
          www.pressing-retoucherie.com :
        </p>

        <Section titre="Éditeur du site">
          <p>
            <strong>Nom :</strong> Assib Retoucherie et Pressing
          </p>
          <p>
            <strong>Forme juridique :</strong> Société par actions simplifiée (SAS)
          </p>
          <p>
            <strong>Capital social :</strong> 1 000 €
          </p>
          <p>
            <strong>Directeur de la publication :</strong> Asibullah HIKMATI
          </p>
          <p>
            <strong>Adresse du siège :</strong> 243 rue de La Croix-Nivert, 75015 Paris
          </p>
          <p>
            <strong>Téléphone :</strong>{" "}
            <a href="tel:+33634609420" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              06 34 60 94 20
            </a>
            {" · "}
            <a href="tel:+33982358229" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              09 82 35 82 29
            </a>
          </p>
          <p>
            <strong>E-mail :</strong>{" "}
            <a href="mailto:aseeb007@hotmail.com" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              aseeb007@hotmail.com
            </a>
          </p>
          <p>
            <strong>SIREN :</strong> 812 730 562
          </p>
          <p>
            <strong>SIRET (siège social) :</strong> 812 730 562 00020
          </p>
          <p>
            <strong>N° TVA intracommunautaire :</strong> FR86812730562
          </p>
          <p>
            <strong>Code APE :</strong> 9529Z — Réparation d&apos;autres biens personnels et domestiques
          </p>
          <p>
            <strong>Date de création de la société :</strong> 24 juillet 2015
          </p>
        </Section>

        <Section titre="Hébergement du site">
          <p>
            <strong>Société :</strong> Vercel Inc.
          </p>
          <p>
            <strong>Adresse :</strong> 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis
          </p>
          <p>
            <strong>Site :</strong>{" "}
            <a href="https://vercel.com" target="_blank" rel="noopener noreferrer" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              vercel.com
            </a>
          </p>
        </Section>

        <Section titre="Données personnelles">
          <p>
            Le site www.pressing-retoucherie.com collecte uniquement les informations que vous
            transmettez volontairement, notamment via le formulaire de carte de fidélité (nom,
            téléphone, e-mail facultatif).
          </p>
          <p>
            Ces données servent exclusivement à la gestion du programme de fidélité de
            Pressing &amp; Retoucherie. Elles ne sont ni vendues, ni transmises à des tiers.
          </p>
          <p>
            Conformément à la réglementation en vigueur (RGPD et loi Informatique et Libertés),
            vous disposez d&apos;un droit d&apos;accès, de rectification et de suppression des données
            vous concernant. Pour l&apos;exercer, écrivez à aseeb007@hotmail.com ou
            appelez la boutique au 06 34 60 94 20 ou au 09 82 35 82 29.
          </p>
        </Section>

        <Section titre="Propriété intellectuelle">
          <p>
            L&apos;ensemble des contenus du site (textes, logo, visuels, tarifs) est la propriété
            d&apos;Assib Retoucherie et Pressing. Toute reproduction, totale ou partielle, sans
            autorisation écrite préalable est interdite.
          </p>
        </Section>

        <p className="text-[11px] text-neutral-400 text-center pb-6">
          © {new Date().getFullYear()} Pressing &amp; Retoucherie — Paris 15e
        </p>
      </div>
    </main>
  );
}
