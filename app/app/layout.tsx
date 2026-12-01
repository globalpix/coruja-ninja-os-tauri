import type { Metadata, Viewport } from "next";
import BarraLateral from "./BarraLateral";
import "./globals.css";

export const metadata: Metadata = {
  title: "Coruja — Mission Control",
  description:
    "Painel de controle acessível do Coruja Ninja OS: estado do sistema, tarefas e parada de emergência.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Zoom liberado: a lupa do Windows e o zoom do navegador precisam funcionar.
  maximumScale: 5,
  userScalable: true,
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        {/* Primeiro tab da página: pula a navegação e cai no conteúdo. */}
        <a className="pular" href="#conteudo">
          Pular para o conteúdo
        </a>
        <div className="estrutura">
          <BarraLateral />
          <div className="principal">{children}</div>
        </div>
      </body>
    </html>
  );
}
