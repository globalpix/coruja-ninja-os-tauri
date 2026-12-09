import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter } from "next/font/google";
import BarraLateral from "./BarraLateral";
import "./globals.css";

// Inter self-hosted no build: a fonte é baixada uma vez e servida pelo próprio
// painel — sem requisição ao Google em tempo de uso. O CSS lê `--fonte-inter`.
const inter = Inter({ subsets: ["latin"], variable: "--fonte-inter", display: "swap" });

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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A tela de entrada não tem painel atrás: a barra lateral só atrapalharia o
  // tab do leitor de tela. O caminho vem do middleware (x-caminho).
  const caminho = (await headers()).get("x-caminho") ?? "";
  const naEntrada = caminho.startsWith("/entrar");
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body>
        {/* Primeiro tab da página: pula a navegação e cai no conteúdo. */}
        <a className="pular" href="#conteudo">
          Pular para o conteúdo
        </a>
        {/* As três colunas do grid. A navegação vem da barra lateral; main e
            aside vêm como filhos (o MissionControl devolve os dois, sem
            elemento a mais no meio, para serem itens diretos do grid). Sem a
            barra lateral, o CSS dá uma coluna só ao .estrutura. */}
        <div className="estrutura">
          {!naEntrada && <BarraLateral />}
          {children}
        </div>
      </body>
    </html>
  );
}
