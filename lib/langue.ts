'use client'
import { useCallback, useEffect, useState } from 'react'

export type Langue = 'fr' | 'en'

/**
 * Dictionnaire français → anglais du site public.
 * Une chaîne absente du dictionnaire reste affichée telle quelle (français).
 * Les clés sont les textes français EXACTS utilisés dans les pages.
 */
export const TR: Record<string, string> = {
  // ---- Bandeau + navigation (accueil) ----
  '🎄 Toute l\'équipe vous souhaite de merveilleuses fêtes !': '🎄 Our whole team wishes you wonderful holidays!',
  '🎉 Bonne semaine à tous !': '🎉 Have a great week, everyone!',
  '🎉 Bon week-end à tous !': '🎉 Have a great weekend, everyone!',
  'Tarifs': 'Prices',
  'À propos': 'About us',
  'Fidélité': 'Loyalty',
  'Horaires': 'Opening hours',
  'Contact': 'Contact',

  // ---- Boutons de la bannière ----
  '💰 Voir les tarifs': '💰 See our prices',
  '📞 Appeler': '📞 Call us',
  '🗺️ Itinéraire': '🗺️ Directions',
  '💬 Demander un devis': '💬 Request a quote',

  // ---- Services (T159 : maquette designer « Nos prestations ») ----
  'Nos prestations': 'Our services',
  'Un service complet pour prendre soin de tous vos textiles': 'A complete service to take care of all your textiles',
  'Pressing': 'Dry cleaning',
  'Nettoyage professionnel': 'Professional cleaning',
  'Retoucherie': 'Alterations',
  'Retouches sur mesure': 'Tailoring & alterations',
  'Blanchisserie': 'Laundry service',
  'Lavage tous textiles': 'Washing, all fabrics',
  'Repassage': 'Ironing',
  'Finitions soignées': 'Careful finishing',

  // ---- Bannière fidélité premium (T161 : maquette designer) ----
  'Votre fidélité récompensée': 'Your loyalty rewarded',
  '5 commandes': '5 orders',
  'Créez votre carte de fidélité gratuitement.': 'Create your loyalty card for free.',

  // ---- Pied de page (T160 : moyens de paiement) ----
  'Moyens de paiement': 'Payment methods',

  // ---- Section tarifs ----
  'Nos tarifs': 'Our prices',
  'Des prix clairs, sans surprise': 'Clear prices, no surprises',
  '✨ La qualité au meilleur prix ✨': '✨ Quality at the best price ✨',
  'Outils de retouche : ciseaux dorés, mètre ruban et fils sur tissu vert': 'Tailoring tools: golden scissors, measuring tape and threads on green fabric',
  'Notre atelier : machine à coudre, fils et vêtements sur cintres': 'Our workshop: sewing machine, threads and garments on hangers',
  'PRESSING': 'DRY CLEANING',
  'AMEUBLEMENT': 'HOUSEHOLD LINENS',
  'BLANCHISSERIE': 'LAUNDRY',
  '🪡 RETOUCHERIE': '🪡 ALTERATIONS',
  'Tarifs sur devis — en boutique': 'Quote-based prices — in store',
  '🧵 Nous travaillons le cuir et la fourrure': '🧵 We also work with leather and fur',
  '🧾 Ces tarifs ne comprennent pas les fournitures': '🧾 These prices do not include supplies',

  // ---- Grille PRESSING ----
  'Pantalon, Jupe, Pull': 'Trousers, skirt, sweater',
  'Veste': 'Jacket',
  'Chemise': 'Shirt',
  'Chemise pliée': 'Folded shirt',
  'Costume tailleur': 'Two-piece suit',
  'Robe': 'Dress',
  'Chemisier': 'Blouse',
  'Manteau': 'Coat',
  'Cravate, Foulard': 'Tie, scarf',
  'Casquette': 'Cap',
  'Sac': 'Bag',
  'Blouson': 'Light jacket',
  'Doudoune': 'Down jacket',
  'Vêtement de cérémonie': 'Formal wear',
  'Gilet': 'Waistcoat',
  'Peau et cuir (à partir de)': 'Leather & fur (from)',

  // ---- Grille AMEUBLEMENT ----
  'Couette synthétique': 'Synthetic duvet',
  'Couette plume': 'Feather duvet',
  'Couverture, dessus de lit': 'Blanket, bedspread',
  'Housse de clic-clac': 'Sofa-bed cover',
  'Coussin / housse': 'Cushion / cover',
  'Voilage': 'Sheer curtain',
  'Rideau': 'Curtain',
  'Double rideau': 'Double-layer curtain',
  'Tapis': 'Rug',

  // ---- Grille BLANCHISSERIE ----
  'Blouse': 'Blouse',
  'Drap': 'Bed sheet',
  'Taie, traversin': 'Pillowcase, bolster case',
  'Housse de couette': 'Duvet cover',
  'Serviette de table': 'Table napkin',
  'Nappe (à partir de)': 'Tablecloth (from)',
  'Serviette de toilette': 'Towel',
  'Repassage chemise sur cintre': 'Shirt ironing, on hanger',
  'Repassage chemise pliée': 'Shirt ironing, folded',

  // ---- Groupes retoucherie ----
  'Pantalon': 'Trousers',
  'Veste, manteau et blouson': 'Jacket, coat & blouson',
  'Top, pull et chemise': 'Tops, sweaters & shirts',
  'Jupe et robe': 'Skirt & dress',
  'Diverses retouches': 'Other alterations',

  // ---- Lignes retoucherie ----
  'Ourlet piqué simple': 'Simple stitched hem',
  'Ourlet invisible': 'Invisible hem',
  'Ourlet surfilé piqué': 'Overlocked stitched hem',
  'Ourlet revers / fentes': 'Cuff / slit hem',
  'Ourlet revers + talonnette': 'Cuff hem + heel bar',
  'Ourlet invisible + talonnette': 'Invisible hem + heel bar',
  'Reprendre / relâcher taille pantalon ville': 'Take in / let out trouser waist',
  'Reprendre taille pantalon ceinture surpiquée': 'Take in waist, topstitched waistband',
  'Resserrer bas': 'Taper leg opening',
  'Resserrer bas surpiqué': 'Taper leg opening, topstitched',
  'Changer fermeture à glissière': 'Zipper replacement',
  'Ourlet manches': 'Sleeve hem',
  'Ourlet manches avec fentes': 'Sleeve hem with slits',
  'Bas manteau': 'Coat bottom hem',
  'Bas veste': 'Jacket bottom hem',
  'Fermeture blouson enfant': 'Kids jacket zipper',
  'Fermeture blouson': 'Jacket zipper',
  'Fermeture poche passe-poilée': 'Welt pocket zipper',
  'Fermeture blouson cuir': 'Leather jacket zipper',
  'Ourlet manches surfilés piqués': 'Overlocked sleeve hem',
  'Ourlet bas simple': 'Simple bottom hem',
  'Ourlet bas arrondi': 'Rounded bottom hem',
  'Ourlet bas manches avec pattes': 'Sleeve hem with tabs',
  'Retourner col': 'Collar turnover',
  'Reprendre côtés': 'Take in side seams',
  'Ourlet simple': 'Simple hem',
  'Ourlet invisible avec doublure': 'Invisible hem with lining',
  '➕ Supplément base large ou plissée': '➕ Extra for wide or pleated hem',
  'Supplément base large ou plissée': 'Extra for wide or pleated hem',
  'Reprendre / relâcher taille': 'Take in / let out waist',
  'Reprendre côtés robe': 'Take in dress side seams',
  'Ourlet jupe par taille': 'Skirt hem, per tier',
  'Reprendre bretelle': 'Adjust straps',
  'Changer doublure jupe': 'Skirt lining replacement',
  'Fermeture jupe': 'Skirt zipper',
  'Fermeture robe': 'Dress zipper',
  'Ourlet rideau': 'Curtain hem',
  'Pose de bouton': 'Button attachment',
  'Reprise déchirure': 'Tear repair',
  'Changer doublure manteau, veste, jupe': 'Coat, jacket or skirt lining replacement',

  // ---- Section fidélité ----
  'Carte de fidélité': 'Loyalty card',
  'Votre fidélité récompensée. Inscrivez-vous et profitez de vos avantages à chaque visite.': 'Your loyalty rewarded. Sign up and enjoy your benefits at every visit.',
  '✅ Inscription gratuite, immédiate': '✅ Free, instant sign-up',
  '📱 Carte sur votre téléphone, sans app à installer': '📱 Card on your phone, no app to install',
  '🎁 −20 % offerts dès la 5ᵉ commande': '🎁 20% off from your 5th order',
  'Créer ma carte de fidélité': 'Create my loyalty card',
  'Remplissez ce formulaire pour rejoindre le programme.': 'Fill in this form to join the programme.',
  'Nom et prénom *': 'Full name *',
  'Votre nom complet': 'Your full name',
  'Téléphone *': 'Phone number *',
  'Adresse e-mail (facultative)': 'Email address (optional)',
  'vous@exemple.fr': 'you@example.com',
  'Inscription en cours...': 'Signing up...',
  'Créer ma carte': 'Create my card',
  '📱 Voir ma carte de fidélité': '📱 View my loyalty card',
  'Vos informations sont utilisées pour gérer votre fidélité auprès de PRESSING & RETOUCHERIE.': 'Your details are used solely to manage your loyalty programme with PRESSING & RETOUCHERIE.',
  'Site web': 'Website',

  // ---- Messages du formulaire ----
  'Veuillez vérifier votre nom et votre numéro de téléphone.': 'Please check your name and phone number.',
  "L'inscription n'a pas abouti. Vérifiez les informations ou réessayez.": "Sign-up didn't go through. Please check your details and try again.",
  'Ce numéro est déjà inscrit au programme. Passez en boutique : nous retrouverons votre carte !': "This number is already registered. Come by the shop: we'll find your card for you!",
  'Inscription réussie ! Bienvenue dans notre programme de fidélité.': "You're in! Welcome to our loyalty programme.",
  'Connexion impossible. Vérifiez votre internet et réessayez.': 'Connection failed. Check your internet and try again.',
  'Vérifiez votre nom et prénom (entre 2 et 60 caractères).': 'Please check your full name (2 to 60 characters).',

  // ---- Section à propos ----
  'À propos de nous': 'About us',

  // ---- Avis Google ----
  'Vous nous aimez ?': 'Do you love us?',
  'Votre avis Google nous aide énormément et fait découvrir notre pressing à d\'autres habitants du 15ᵉ. Merci pour votre confiance !': 'Your Google review helps us enormously and introduces our shop to other locals in the 15th arrondissement. Thank you for your trust!',
  '⭐ Laisser un avis Google': '⭐ Leave a Google review',
  'Avis de nos clients': 'What our customers say',
  'avis sur Google': 'reviews on Google',
  'Avis récupérés de Google': 'Reviews from Google',
  'Voir tous les avis sur Google': 'See all reviews on Google',

  // ---- Pied de page ----
  '📍 Nous trouver': '📍 Find us',
  '📞 Nous appeler': '📞 Call us',
  '🚇 Métro 12 — Porte de Versailles': '🚇 Metro 12 — Porte de Versailles',
  '💳 Espèces acceptées': '💳 Cash also accepted',
  'Mentions légales': 'Legal notice',
  'CGU': 'Terms',
  'Confidentialité': 'Privacy',
  'Tous droits réservés.': 'All rights reserved.',
  'Site réalisé avec ❤️ pour nos clients': 'Site made with ❤️ for our customers',
  'Qualité · Proximité · élégance': 'Quality · Proximity · Elegance',
  'Vos vêtements entre de bonnes mains': 'Your clothes in good hands',
  'Carte — Pressing & Retoucherie': 'Map — Pressing & Retoucherie',

  // ---- Composant Horaires ----
  "⏰ Horaires d'ouverture": '⏰ Opening hours',
  'Ouvert — ferme à': 'Open — closes at',
  "Fermé — ouvre aujourd'hui à": 'Closed — opens today at',
  'Fermé — ouvre demain à': 'Closed — opens tomorrow at',
  'Fermé — ouvre': 'Closed — opens',
  'à': 'at',
  'Fermé': 'Closed',
  '(auj.)': '(today)',
  '💳 Paiements acceptés :': '💳 Accepted payments:',
  'espèces · carte bancaire': 'cash · credit card',
  'Lundi': 'Monday',
  'Mardi': 'Tuesday',
  'Mercredi': 'Wednesday',
  'Jeudi': 'Thursday',
  'Vendredi': 'Friday',
  'Samedi': 'Saturday',
  'Dimanche': 'Sunday',

  // ---- Carte de fidélité (page /c/[id]) ----
  'Carte de fidélité · Paris 15e': 'Loyalty card · Paris 15th',
  'Carte introuvable.': 'Card not found.',
  'sur votre prochaine visite': 'off your next visit',
  '🎁 Récompense débloquée !': '🎁 Reward unlocked!',
  '−20 % à utiliser en caisse': '20% off to use at the till',
  'récompense(s)': 'reward(s)',
  'Montrez ce QR en boutique —': 'Show this QR in store —',
  "votre carte s'ouvre instantanément": 'your card opens instantly',
  'Mon QR code fidélité': 'My loyalty QR code',
  '4,5 ★ sur Google — votre avis compte pour nous !': '4.5 ★ on Google — your review means a lot to us!',
  '📌 Gardez votre carte à portée de main': '📌 Keep your card at your fingertips',
  "Sur iPhone : bouton": 'On iPhone: the',
  "→": '→',
  "« Sur l'écran d'accueil »": '"Add to Home Screen"',
  'Sur Android : menu': 'On Android: menu',
  "« Ajouter à l'écran d'accueil »": '"Add to Home Screen"',
  "Une icône avec notre logo apparaît : votre carte s'ouvre comme une app !": 'An icon with our logo appears: your card opens like an app!',
  'Partager ⬆️': 'Share ⬆️',
}

/**
 * Hook partagé de langue : état initial français, puis lecture du choix
 * enregistré dans localStorage (« langue »). Tous les composants qui
 * l'utilisent se resynchronisent via l'évènement « langue-change ».
 */
export function useLangue() {
  const [langue, setLangue] = useState<Langue>('fr')

  useEffect(() => {
    const lire = (): Langue => (window.localStorage.getItem('langue') === 'en' ? 'en' : 'fr')
    setLangue(lire())
    document.documentElement.lang = lire()
    const sync = () => setLangue(lire())
    window.addEventListener('storage', sync)
    window.addEventListener('langue-change', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('langue-change', sync)
    }
  }, [])

  const choisir = useCallback((l: Langue) => {
    window.localStorage.setItem('langue', l)
    document.documentElement.lang = l
    window.dispatchEvent(new Event('langue-change'))
    setLangue(l)
  }, [])

  const basculer = useCallback(() => {
    setLangue(prev => {
      const next: Langue = prev === 'fr' ? 'en' : 'fr'
      window.localStorage.setItem('langue', next)
      document.documentElement.lang = next
      window.dispatchEvent(new Event('langue-change'))
      return next
    })
  }, [])

  const t = useCallback((s: string) => (langue === 'en' ? TR[s] ?? s : s), [langue])

  return { langue, choisir, basculer, t }
}
