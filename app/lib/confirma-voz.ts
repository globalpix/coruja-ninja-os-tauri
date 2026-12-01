/**
 * Interpreta o que o microfone ouviu na confirmação do "Parar tudo".
 *
 * Nega antes de confirmar: "não pare" contém "pare" e precisa cancelar.
 * Só palavras inteiras contam, para "parado" ou "partir" não confirmarem nada.
 */
const NEGA = /\b(nao|negativo|cancela|cancelar|espera|esperar|deixa|aguarda)\b/;
const CONFIRMA =
  /\b(para|pare|parar|confirma|confirmo|confirmar|confirmado|sim|pode|manda|vai|bora|executa|executar)\b/;

function limpo(dito: string): string {
  return dito
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function negaPorVoz(dito: string): boolean {
  return NEGA.test(limpo(dito));
}

export function confirmaPorVoz(dito: string): boolean {
  const texto = limpo(dito);
  return !NEGA.test(texto) && CONFIRMA.test(texto);
}
