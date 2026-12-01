# Relatório: VoiceStudio — planos, preço e afiliado

Pesquisado em 2026-12-01. Fontes: `voicestudio.sh/llms-full.txt` (referência
oficial da própria empresa, 66 KB), `voicestudio.sh/pro`, `voicestudio.sh/faq`,
README no GitHub, e uma página de terceiro (voicejury.com) que **declara
explicitamente não ter afiliado com a VoiceStudio**.

## Afiliado: NÃO existe

**Não há programa de afiliados.** Verificado assim:

- `llms-full.txt` oficial: **zero** ocorrências de "affiliate", "referral",
  "commission" ou "partner program".
- A página de terceiro que comparou os planos escreve, com todas as letras:
  "VoiceStudio has no affiliate program with us."
- O que existe é **patrocínio** (Sponsors, via GitHub) — que é doação, não
  comissão por venda.

Conclusão honesta: **não dá para ganhar dinheiro indicando a VoiceStudio.** Se
aparecer alguém vendendo "curso de VoiceStudio com link de afiliado", é golpe.

## Preço real

| Plano | Preço | Estado |
|---|---|---|
| **Grátis (desktop)** | $0, AGPL-3.0, sem conta, uso comercial permitido pelos termos da AGPL | **disponível hoje** |
| **Pro** | $99/usuário/ano (lista $199) | "em breve", coleta e-mail. O README anuncia **Black Friday 50% até 1/dez** com o código `BLACKFRIDAY50` |
| **Lifetime** | $199 uma vez (lista $499) | idem |
| **Enterprise** | sob consulta | — |
| **Cloud** | API hospedada, early access com créditos grátis | early access |

Reembolso: 7 dias, integral. Cobre 1 usuário em até 3 dispositivos.

## O que o Pro acrescenta (hoje)

Pelas próprias palavras deles, o Pro hoje entrega **pouca coisa funcional**:

- build fechado com **licença comercial** para trabalho pago com cliente;
- 3 dispositivos por assento, e envio de trabalho para outras GPUs;
- acesso antecipado a correções.

E o que está **planejado** (não existe ainda): vozes premium, sincronização de
perfil e nuvem, mais motores, importação de nuvem e redes sociais, fluxos em
lote, mais formatos, dublagem melhor, edição de vídeo.

## A armadilha que ninguém conta

**A licença do software não cobre os modelos de voz.** O README diz
literalmente: os pesos padrão do OmniVoice são **não comerciais** (CC-BY-NC).
Ou seja: o app grátis permite uso comercial *do código*, mas o **modelo de voz
padrão não permite** uso comercial. Para trabalho pago, tem que conferir a
licença de cada modelo no gerenciador de modelos.

Isso é exatamente o tipo de pormenor que o Fabricio quer no canal.

## Nota 9 de 10 — concordância com ressalva

Concordo com o 9. O que ele fez de graça na noite passada foi clonar a voz da
Major, rodar local, sem conta, e responder em segundos. Isso é muito.

O 1 ponto que falta é o Pro: ele custa $99/ano e o que entrega hoje é licença e
dispositivos — não qualidade nova de voz. O valor do Pro é **jurídico**, não
técnico. Para o canal, essa é a frase honesta.

## Para o canal

- VoiceStudio: recomendar **o grátis**, dizer que o Pro é licença (não é voz
  melhor), dizer que não tem afiliado.
- A monetização não vem do VoiceStudio. Vem de ferramentas que tenham afiliado
  de verdade: ElevenLabs (tem, e a própria voicejury.com usa), GPUs/aluguel de
  máquina, hospedagem.
- O diferencial do canal não é o link — é o pormenor. Exemplo real de hoje: o
  Honcho parecia "quebrado por causa do embedding" e na verdade era cota de
  **texto** do Gemini. Isso é conteúdo que ninguém publica.
