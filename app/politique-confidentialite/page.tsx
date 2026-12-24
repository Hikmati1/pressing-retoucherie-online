import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Pressing & Retoucherie, Paris 15e",
  description:
    "La balise Google est chargée, mais aucun cookie ni mesure n’est activé avant votre accord (Google Consent Mode). Politique RGPD de www.pressing-retoucherie.com.",
};

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="bg-[#FFFDF9] rounded-2xl shadow p-5 border border-[#C9A24B]/30">
      <h2 className="font-serif font-bold text-lg text-[#0F3D2E]">{titre}</h2>
      <div className="mt-3 text-sm text-neutral-700 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export default function PolitiqueConfidentialite() {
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
        <h1 className="font-serif text-3xl font-black text-[#0F3D2E]">
          Politique de confidentialité
        </h1>
        <p className="text-sm text-neutral-600">
          La présente politique de confidentialité décrit la manière dont Assib Retoucherie et
          Pressing collecte et utilise vos données personnelles lorsque vous utilisez le site
          www.pressing-retoucherie.com ou contactez la boutique, conformément au Règlement
          Général sur la Protection des Données (RGPD — Règlement UE 2016/679) et à la loi
          Informatique et Libertés.
        </p>

        <Section titre="1. Responsable du traitement">
          <p>
            <strong>Assib Retoucherie et Pressing</strong>, SAS au capital de 1 000 €
          </p>
          <p>243 rue de La Croix-Nivert, 75015 Paris</p>
          <p>
            Téléphone :{" "}
            <a href="tel:+33634609420" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              06 34 60 94 20
            </a>
            {" · "}
            <a href="tel:+33982358229" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              09 82 35 82 29
            </a>{" "}
            — E-mail :{" "}
            <a href="mailto:aseeb007@hotmail.com" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              aseeb007@hotmail.com
            </a>
          </p>
        </Section>

        <Section titre="2. Données collectées">
          <p>
            Le site ne collecte que les informations que vous transmettez volontairement :
          </p>
          <p>
            <strong>Formulaire de carte de fidélité :</strong> nom, prénom, numéro de téléphone,
            adresse e-mail (facultative).
          </p>
          <p>
            <strong>Demande de devis via WhatsApp :</strong> vos messages, photos et coordonnées
            transmis dans la conversation WhatsApp. Ces échanges sont traités par WhatsApp
            (Meta Platforms) selon ses propres règles ; le site ne les enregistre pas.
          </p>
          <p>
            <strong>Appels et e-mails :</strong> si vous contactez la boutique par téléphone ou
            par e-mail, les coordonnées et le contenu des échanges sont conservés pour le suivi
            de la relation client.
          </p>
          <p>
            Le site n&apos;effectue aucune vente en ligne et ne collecte jamais de données
            bancaires.
          </p>
        </Section>

        <Section titre="3. Finalités et bases légales">
          <p>
            <strong>Inscription et gestion de la carte de fidélité :</strong> exécution du
            programme de fidélité auquel vous participez (exécution du contrat).
          </p>
          <p>
            <strong>Réponse aux demandes de devis et suivi des commandes :</strong> mesures
            précontractuelles prises à votre demande et exécution du contrat.
          </p>
          <p>
            <strong>Relation client et conservation des dossiers :</strong> intérêt légitime de
            la société à suivre son activité et à documenter ses prestations.
          </p>
          <p>
            <strong>Obligations légales :</strong> conservation des documents comptables et
            commerciaux prévue par la loi.
          </p>
        </Section>

        <Section titre="4. Destinataires des données">
          <p>
            Vos données sont destinées à l&apos;équipe de la boutique Assib Retoucherie et
            Pressing ainsi qu&apos;aux prestataires mentionnés ci-dessous pour les services
            concernés. Elles ne sont <strong>ni vendues, ni louées, ni échangées</strong> avec
            des tiers à des fins commerciales.
          </p>
          <p>
            WhatsApp (Meta Platforms) traite les demandes de devis; Google fournit Google Maps
            et, après consentement, Google Analytics 4; Vercel Inc. héberge le site et fournit,
            après consentement, Vercel Analytics et Speed Insights. Ces prestataires appliquent
            leurs propres conditions et politiques de confidentialité.
          </p>
        </Section>

        <Section titre="5. Durées de conservation">
          <p>
            <strong>Données de carte de fidélité :</strong> pendant toute la durée de la relation
            commerciale, puis 3 ans après le dernier contact.
          </p>
          <p>
            <strong>Échanges avec la boutique (devis, e-mails) :</strong> 3 ans à compter du
            dernier échange.
          </p>
          <p>
            <strong>Documents comptables et commerciaux :</strong> 10 ans, conformément aux
            obligations légales.
          </p>
          <p>
            <strong>Données statistiques :</strong> Les données de Google Analytics 4 sont
            conservées au maximum 14 mois (réglage de la propriété). Pour Vercel, la durée
            applicable est celle indiquée dans la documentation de Vercel.
          </p>
        </Section>

        <Section titre="6. Vos droits">
          <p>
            Conformément au RGPD et à la loi Informatique et Libertés, vous disposez des droits
            suivants sur vos données personnelles :
          </p>
          <p>
            <strong>Droit d&apos;accès</strong> (obtenir la confirmation et une copie de vos
            données) · <strong>droit de rectification</strong> (faire corriger des informations
            inexactes) · <strong>droit à l&apos;effacement</strong> (faire supprimer vos données)
            · <strong>droit à la limitation</strong> du traitement ·{" "}
            <strong>droit d&apos;opposition</strong> · <strong>droit à la portabilité</strong> de
            vos données.
          </p>
          <p>
            Pour exercer ces droits, écrivez à{" "}
            <a href="mailto:aseeb007@hotmail.com" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              aseeb007@hotmail.com
            </a>{" "}
            ou adressez-vous à la boutique : 243 rue de La Croix-Nivert, 75015 Paris. Une réponse
            vous sera apportée dans un délai maximal d&apos;un mois.
          </p>
          <p>
            Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés,
            vous pouvez introduire une réclamation auprès de la{" "}
            <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              CNIL
            </a>{" "}
            (Commission nationale de l&apos;informatique et des libertés, www.cnil.fr).
          </p>
        </Section>

        <Section titre="7. Cookies et services tiers">
          <p>
            La balise Google est chargée avec le site, mais Google Consent Mode maintient les
            stockages publicitaire et analytique refusés par défaut : aucun cookie Google ni
            aucune mesure n&apos;est activé avant votre accord explicite. Vous pouvez refuser ou
            retirer votre accord à tout moment depuis « Préférences de confidentialité ». Votre
            choix est conservé dans le cookie fonctionnel <code>rgpd_stats</code> pendant six
            mois. Depuis l&apos;ajout de la mesure publicitaire (Google Ads), l&apos;accord porte sur
            la mesure d&apos;audience ET la mesure d&apos;efficacité publicitaire (valeur « 3 ») ; les
            anciens choix, qui ne couvraient que la mesure d&apos;audience, sont redemandés.
          </p>
          <p>
            Si vous acceptez, Google Analytics 4 (Google) mesure les consultations des pages;
            il peut utiliser des cookies tels que <code>_ga</code> et transmet les pages
            publiques, sans leurs paramètres d&apos;URL. Google Ads mesure également
            l&apos;efficacité des campagnes : quand une carte de fidélité est créée, un
            événement de conversion est transmis sans nom ni numéro de téléphone ; avec votre
            accord, Google peut déposer des cookies publicitaires tels que{" "}
            <code>IDE</code>. Vercel Analytics mesure les pages
            autorisées et Speed Insights recueille des indicateurs de performance Web (Web
            Vitals), ainsi que des informations techniques comme le navigateur, le système et
            le type d&apos;appareil. Les identifiants des cartes de fidélité et les pages
            correspondantes ne sont pas autorisés pour les mesures Vercel et Google Analytics.
          </p>
          <p>
            Les données de Google Analytics 4 sont conservées au maximum 14 mois (réglage de
            la propriété). Pour Vercel, la durée applicable est celle indiquée dans la
            documentation de Vercel. Consultez les{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              informations de confidentialité de Google
            </a>{" "}
            et la{" "}
            <a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              notice de confidentialité de Vercel
            </a>
            .
          </p>
          <p>
            En revanche, les contenus intégrés de services tiers peuvent déposer leurs propres
            cookies : la carte Google Maps (Google) intégrée dans le pied de page, ainsi que la
            page WhatsApp ouverte par le bouton « Demander un devis » (Meta Platforms). Le
            traitement effectué par ces services est régi par leurs politiques de
            confidentialité respectives et n&apos;est pas maîtrisé par la boutique.
          </p>
        </Section>

        <Section titre="8. Hébergement">
          <p>
            Le site est hébergé par <strong>Vercel Inc.</strong>, 440 N Barranca Ave #4133,
            Covina, CA 91723, États-Unis (www.vercel.com). Vercel fournit également Vercel
            Analytics et Speed Insights lorsque vous avez accepté la mesure. D&apos;après sa
            documentation, ces outils recueillent notamment des URL/routes, des données
            techniques et, pour Speed Insights, des indicateurs de performance. Les pages de
            fidélité, l&apos;administration et les API sont exclues de leur activation par le
            site. Les modalités de traitement et de conservation applicables sont celles
            publiées par Vercel. Les données de Google Analytics 4 sont conservées au maximum
            14 mois (réglage de la propriété). Pour Vercel, la durée applicable est celle
            indiquée dans la documentation de Vercel.
          </p>
        </Section>

        <Section titre="9. Mise à jour de la politique">
          <p>
            La présente politique peut être modifiée à tout moment pour tenir compte des
            évolutions du site ou de la réglementation. La version applicable est celle publiée
            sur cette page. Dernière mise à jour : novembre 2026.
          </p>
        </Section>

        <p className="text-[11px] text-neutral-400 text-center pb-6">
          © {new Date().getFullYear()} Pressing &amp; Retoucherie — Paris 15e
        </p>
      </div>
    </main>
  );
}
