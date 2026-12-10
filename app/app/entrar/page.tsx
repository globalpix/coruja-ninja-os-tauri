import EntrarForm from "./EntrarForm";

export const dynamic = "force-static";

export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; de?: string }>;
}) {
  const { erro, de } = await searchParams;

  return <EntrarForm erroUrl={erro} de={de} />;
}