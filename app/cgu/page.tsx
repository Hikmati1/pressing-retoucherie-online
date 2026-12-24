import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation — Pressing & Retoucherie, Paris 15e",
  description:
    "Conditions Générales d'Utilisation du site www.pressing-retoucherie.com — Assib Retoucherie et Pressing, 243 rue de La Croix-Nivert, 75015 Paris.",
};

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="bg-[#FFFDF9] rounded-2xl shadow p-5 border border-[#C9A24B]/30">
      <h2 className="font-serif font-bold text-lg text-[#0F3D2E]">{titre}</h2>
      <div className="mt-3 text-sm text-neutral-700 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export default function CGU() {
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
          Conditions Générales d&apos;Utilisation
        </h1>
        <p className="text-sm text-neutral-600">
          Les présentes Conditions Générales d&apos;Utilisation (ci-après « CGU ») ont pour objet de
          définir les modalités et conditions d&apos;accès et d&apos;utilisation du site
          www.pressing-retoucherie.com (ci-après « le Site »), édité par Assib Retoucherie et
          Pressing. L&apos;accès au Site et son utilisation impliquent l&apos;acceptation pleine et
          entière des présentes CGU.
        </p>

        <Section titre="1. Éditeur du site">
          <p>
            L&apos;éditeur du Site est la société <strong>Assib Retoucherie et Pressing</strong>,
            SAS au capital de 1 000 €, immatriculée sous le SIREN 812 730 562, dont le siège social
            est situé 243 rue de La Croix-Nivert, 75015 Paris.
          </p>
          <p>
            Les informations légales complètes figurent dans les{" "}
            <a href="/mentions-legales" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              Mentions légales
            </a>
            .
          </p>
        </Section>

        <Section titre="2. Accès au site">
          <p>
            Le Site est accessible gratuitement, 24 heures sur 24 et 7 jours sur 7, sauf cas de
            force majeure, difficulté informatique ou interruption liée à la maintenance ou à
            l&apos;hébergement. L&apos;éditeur se réserve le droit de modifier, suspendre ou
            interrompre, à tout moment et sans préavis, l&apos;accès à tout ou partie du Site,
            notamment pour des raisons de maintenance ou de mise à jour, sans que cela ouvre droit
            à une quelconque indemnisation.
          </p>
        </Section>

        <Section titre="3. Services présentés et informations pratiques">
          <p>
            Le Site présente les services de pressing et de retoucherie offerts par Assib
            Retoucherie et Pressing : nettoyage à sec, blanchisserie, retouches, ainsi que le
            programme de carte de fidélité.
          </p>
          <p>
            Les tarifs, horaires et prestations indiqués sur le Site sont fournis à titre
            indicatif et peuvent évoluer. Seuls les tarifs affichés en boutique font foi. Les
            photos de vêtements illustrant le Site ne sont pas contractuelles.
          </p>
          <p>
            La fonction « Demander un devis » ouvre une conversation WhatsApp avec la boutique.
            Le devis est établi gratuitement par la boutique après examen de la demande ; il est
            indicatif jusqu&apos;à l&apos;examen du vêtement en atelier.
          </p>
        </Section>

        <Section titre="4. Utilisation du site">
          <p>
            L&apos;utilisateur s&apos;engage à faire un usage loyal et licite du Site, à ne pas
            tenter d&apos;accéder frauduleusement aux systèmes d&apos;information de
            l&apos;éditeur, à ne pas porter atteinte à l&apos;image de la société et à ne pas
            collecter de données à son insu. Tout usage contraire aux présentes CGU pourra donner
            lieu au blocage de l&apos;accès au Site et, le cas échéant, à des poursuites.
          </p>
        </Section>

        <Section titre="5. Propriété intellectuelle">
          <p>
            L&apos;ensemble des éléments constituant le Site (structure, textes, logo, visuels,
            graphismes, tarifs, codes) est la propriété exclusive d&apos;Assib Retoucherie et
            Pressing et est protégé par le droit de la propriété intellectuelle. Toute
            reproduction, représentation, adaptation ou exploitation, totale ou partielle, sans
            l&apos;autorisation écrite préalable de l&apos;éditeur est interdite et constitue une
            contrefaçon sanctionnée par les articles L.335-2 et suivants du Code de la propriété
            intellectuelle.
          </p>
        </Section>

        <Section titre="6. Responsabilité">
          <p>
            L&apos;éditeur s&apos;efforce d&apos;assurer l&apos;exactitude et la mise à jour des
            informations diffusées sur le Site, sans pouvoir en garantir l&apos;exhaustivité ni
            l&apos;absence d&apos;erreur. L&apos;éditeur ne saurait être tenu responsable des
            dommages directs ou indirects résultant de l&apos;utilisation du Site, d&apos;une
            indisponibilité temporaire, ni de la présence de virus malgré les précautions prises.
          </p>
        </Section>

        <Section titre="7. Liens externes">
          <p>
            Le Site contient des liens vers des services tiers, notamment WhatsApp (Meta
            Platforms) et Google Maps. L&apos;éditeur n&apos;exerce aucun contrôle sur ces
            services et décline toute responsabilité quant à leur contenu ou à leurs pratiques.
            L&apos;utilisation de ces services est soumise aux conditions propres à leurs éditeurs
            respectifs.
          </p>
        </Section>

        <Section titre="8. Données personnelles">
          <p>
            Les informations que vous transmettez via le Site (formulaire de carte de fidélité,
            demande de devis) sont traitées conformément à notre{" "}
            <a href="/politique-confidentialite" className="text-[#0F3D2E] font-semibold underline decoration-[#C9A24B]/40">
              Politique de confidentialité
            </a>
            , qui détaille les données collectées, leurs finalités et vos droits.
          </p>
        </Section>

        <Section titre="9. Réclamations et médiation de la consommation">
          <p>
            Toute réclamation liée au Site ou aux prestations de la boutique peut d&apos;abord
            être adressée directement à Assib Retoucherie et Pressing : 243 rue de
            La Croix-Nivert, 75015 Paris, au 06 34 60 94 20 ou au 09 82 35 82 29, ou par e-mail à
            aseeb007@hotmail.com.
          </p>
          <p>
            Conformément aux articles L.611-1 et suivants du Code de la consommation, le client
            consommateur peut recourir gratuitement au médiateur de la consommation dont relève
            la société, dont les coordonnées complètes sont communiquées sur simple demande auprès
            de la boutique.
          </p>
        </Section>

        <Section titre="10. Droit applicable">
          <p>
            Les présentes CGU sont soumises au droit français. En cas de litige non résolu à
            l&apos;amiable, les tribunaux français seront seuls compétents.
          </p>
        </Section>

        <p className="text-[11px] text-neutral-400 text-center pb-6">
          © {new Date().getFullYear()} Pressing &amp; Retoucherie — Paris 15e
        </p>
      </div>
    </main>
  );
}
