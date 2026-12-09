import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import * as Speech from "expo-speech";
import { mandaVoz, pergunta as perguntaAoPainel } from "../lib/api";
import {
  HISTORICO_MAX,
  decideFim,
  mede,
  montaPergunta,
  type Escuta,
  type Troca,
} from "../lib/escuta";
import { botao, cores, texto } from "../estilos";

/**
 * Tela 4: modo telefone. Uma ligação para a Major — a pessoa fala, o turno
 * fecha sozinho no silêncio, a resposta sai falada e a escuta abre de novo,
 * sem tocar em nada. Só o botão de encerrar é dedo.
 */

type Fase = "parado" | "escutando" | "pensando" | "falando";

/** Leitura do medidor: 5x por segundo é o bastante para o silêncio de 1,2 s. */
const ESPERA_MS = 200;

const dorme = (ms: number) => new Promise((r) => setTimeout(r, ms));

const erro = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

export default function Telefone({ base }: { base: string }) {
  const gravador = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    // Sem o medidor não há como ouvir o silêncio: a ligação viraria turnos de 15 s.
    isMeteringEnabled: true,
  });
  const [ligado, setLigado] = useState(false);
  const [fase, setFase] = useState<Fase>("parado");
  const [linhas, setLinhas] = useState<string[]>([]);
  // A ligação vive em refs: o laço é um só e não pode ser reiniciado por um render.
  const vivo = useRef(false);
  const gravandoAgora = useRef(false);
  const trocas = useRef<Troca[]>([]);

  /** Fala e só resolve quando o som acaba: gravar durante a fala gravaria a própria Major. */
  function fala(disse: string, curta = false): Promise<void> {
    return new Promise<void>((pronto) => {
      // Teto de segurança: se o iOS não avisar o fim, a ligação não trava.
      const teto = setTimeout(pronto, Math.min(120_000, 2_000 + disse.length * 90));
      const fim = () => {
        clearTimeout(teto);
        pronto();
      };
      Speech.stop();
      Speech.speak(disse, {
        language: "pt-BR",
        rate: curta ? 1.05 : 1,
        onDone: fim,
        onStopped: fim,
        onError: fim,
      });
    });
  }

  function anota(linha: string) {
    setLinhas((antigas) => [...antigas.slice(-9), linha]);
  }

  async function escuta(): Promise<{ uri: string | null; fim: string | null }> {
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await gravador.prepareToRecordAsync();
    gravador.record();
    gravandoAgora.current = true;
    setFase("escutando");

    let estado: Escuta = { inicio: Date.now(), ultimaFala: null };
    let comMedidor = false;
    let fim: string | null = null;
    while (vivo.current) {
      await dorme(ESPERA_MS);
      if (!vivo.current) break;
      const db = gravador.getStatus().metering;
      if (typeof db === "number") comMedidor = true;
      estado = mede(estado, Date.now(), db);
      // Sem medidor o turno tem tamanho fixo (15 s): o áudio vai mesmo assim.
      fim = decideFim(estado, Date.now(), comMedidor);
      if (fim) break;
    }

    gravandoAgora.current = false;
    let uri: string | null = null;
    try {
      await gravador.stop();
      uri = gravador.uri;
    } catch {
      // Gravação interrompida: quem chama avisa e decide.
    }
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    return { uri, fim };
  }

  async function laco() {
    await fala("Modo telefone. Pode falar.", true);
    while (vivo.current) {
      const { uri, fim } = await escuta();
      if (!vivo.current) break;

      if (fim === "mudo") {
        await fala("Não ouvi ninguém. Encerrando a ligação.", true);
        break;
      }
      if (!uri) {
        await fala("A gravação saiu vazia. Pode falar de novo.", true);
        continue;
      }

      setFase("pensando");
      await fala("Só um instante.", true);
      if (!vivo.current) break;

      let frase = "";
      try {
        frase = await mandaVoz(base, { uri });
      } catch (e) {
        await fala(erro(e, "Não consegui transcrever."), true);
        if (vivo.current) await fala("Pode falar de novo.", true);
        continue;
      }
      if (!vivo.current) break;
      if (!frase.trim()) {
        await fala("Não entendi. Fale de novo.", true);
        continue;
      }

      anota(`Você: ${frase}`);
      // A pessoa não vê a tela: ouvir o que foi transcrito é a única conferência.
      await fala(`Você disse: ${frase}`, true);
      if (!vivo.current) break;

      let resposta = "";
      try {
        const r = await perguntaAoPainel(base, montaPergunta(trocas.current, frase));
        resposta = r.resposta;
      } catch (e) {
        await fala(erro(e, "Não consegui perguntar."), true);
        if (vivo.current) await fala("Pode falar de novo.", true);
        continue;
      }
      if (!vivo.current) break;

      trocas.current = [...trocas.current, { pergunta: frase, resposta }].slice(
        -HISTORICO_MAX,
      );
      anota(`Major: ${resposta}`);
      setFase("falando");
      await fala(resposta);
    }
    encerra();
  }

  function encerra() {
    vivo.current = false;
    Speech.stop();
    if (gravandoAgora.current) {
      gravandoAgora.current = false;
      gravador.stop().catch(() => {});
    }
    setLigado(false);
    setFase("parado");
  }

  async function ligar() {
    if (vivo.current) return;
    const permissao = await requestRecordingPermissionsAsync();
    if (!permissao.granted) {
      await fala(
        "Preciso da permissão de microfone. Nos ajustes do iPhone, libere o microfone para o Expo Go.",
        true,
      );
      return;
    }
    trocas.current = [];
    setLinhas([]);
    vivo.current = true;
    setLigado(true);
    setFase("escutando");
    // Sem await: o laço dura a ligação inteira e a tela tem de continuar viva.
    void laco().catch(async (e) => {
      // Falha fora do turno (sessão de áudio, gravador): a ligação não fica muda.
      await fala(erro(e, "A ligação caiu."), true);
      encerra();
    });
  }

  // Trocar de aba desmonta a tela: sem isto o microfone seguiria gravando.
  useEffect(
    () => () => {
      vivo.current = false;
      Speech.stop();
      if (gravandoAgora.current) {
        gravandoAgora.current = false;
        gravador.stop().catch(() => {});
      }
    },
    [gravador],
  );

  const onde = {
    parado: "Desligado.",
    escutando: "Ouvindo você. Fale e pare que eu entendo.",
    pensando: "Trabalhando. Isso pode levar um minuto.",
    falando: "Respondendo. Depois eu abro o microfone de novo.",
  }[fase];

  return (
    <ScrollView contentContainerStyle={estilos.area}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ligado ? "Encerrar a ligação" : "Ligar o modo telefone"}
        accessibilityHint="Fica ouvindo e respondendo sozinho, sem tocar em mais nada."
        accessibilityState={{ busy: ligado }}
        onPress={ligado ? encerra : ligar}
        style={[botao.alvo, ligado ? estilos.desligar : botao.principal]}
      >
        {fase === "pensando" ? (
          <View style={estilos.linha}>
            <ActivityIndicator color="#000" />
            <Text style={[botao.rotulo, botao.rotuloPrincipal]}> Trabalhando…</Text>
          </View>
        ) : (
          <Text style={[botao.rotulo, ligado ? botao.rotulo : botao.rotuloPrincipal]}>
            {ligado ? "Encerrar" : "Ligar (mãos livres)"}
          </Text>
        )}
      </Pressable>

      <Text style={texto.corpo} accessibilityLiveRegion="polite">
        {onde}
      </Text>

      {linhas.map((l, i) => (
        <Text key={i} style={texto.fraco}>
          {l}
        </Text>
      ))}

      <Text style={texto.fraco}>
        Nesta tela você não precisa tocar em nada: fale, espere a resposta e fale de
        novo. Se ficar calado por quinze segundos, eu encerro a ligação.
      </Text>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  area: { padding: 20, gap: 20 },
  linha: { flexDirection: "row", alignItems: "center" },
  desligar: { borderColor: cores.erro, backgroundColor: cores.superficie },
});
