import type { Metadata } from "next";
import "./style.css"; // ✅ C'est le bon fichier CSS !

import WhatsAppFloat from "../components/WhatsAppFloat"; 

export const metadata: Metadata = {
  title: "Pressing & Retoucherie Paris 15e",
  description: "Nettoyage à sec, retouches et blanchisserie au 243 rue de la Croix Nivert",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        {children}
        <WhatsAppFloat /> 
      </body>
    </html>
  );
}