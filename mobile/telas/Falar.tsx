import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import { mandaVoz, pergunta as perguntaAoPainel } from "../lib/api";
import { botao, cores, texto } from "../estilos";

/**
 * Tela 1: falar com a Major.
 * O botão grande grava, manda para /api/voz (whisper local do Hermes, no
 * painel), põe o texto no campo e já pergunta — a resposta volta falada.
 */
export default function Falar({
  base,
  avisa,
}: {
  base: string;
  avisa: (frase: string) => void;
}) {
  const gravador = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [digitado, setDigitado] = useState("");
  const [resposta, setResposta] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [gravando, setGravando] = useState(false);
  // O pedido de permissão é assíncrono: dois toques seguidos abririam dois gravadores.
  const abrindo = useRef(false);

  async function enviar(frase = digitado) {
    const limpo = frase.trim();
    if (!limpo || ocupado) return;
    setOcupado(true);
    setErro("");
    setResposta("");
    // Sem isto o silêncio dura até um minuto e parece travado.
    avisa("Pensando. Isso pode levar um minuto.");
    try {
      const r = await perguntaAoPainel(base, limpo);
      setResposta(r.resposta);
      avisa(r.resposta);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Não deu certo.";
      setErro(msg);
      avisa(msg);
    } finally {
      setOcupado(false);
    }
  }

  async function gravar() {
    if (ocupado || abrindo.current) return;
    abrindo.current = true;
    setErro("");
    try {
      const permissao = await requestRecordingPermissionsAsync();
      if (!permissao.granted) {
        const msg = "Preciso da permissão de microfone. Nos ajustes do iPhone, libere o microfone para o Expo Go.";
        setErro(msg);
        avisa(msg);
        return;
      }
      // Sessão de gravação: sem isto o iOS trata a entrada como reprodução.
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await gravador.prepareToRecordAsync();
      gravador.record();
      setGravando(true);
      avisa("Gravando. Toque de novo para parar e mandar.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Não consegui abrir o microfone.";
      setErro(msg);
      avisa(msg);
    } finally {
      abrindo.current = false;
    }
  }

  async function pararEEnviar() {
    setGravando(false);
    let uri: string | null = null;
    try {
      await gravador.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      uri = gravador.uri;
    } catch {
      // Sem uri não há o que mandar; o aviso abaixo cobre os dois casos.
    }
    if (!uri) {
      const msg = "A gravação saiu vazia. Toque em Falar, fale e só então pare.";
      setErro(msg);
      avisa(msg);
      return;
    }

    setOcupado(true);
    // O whisper carrega o modelo a cada áudio: ~35 s no CPU, medido nesta máquina.
    avisa("Transcrevendo o que você falou. Pode levar meio minuto.");
    try {
      const frase = await mandaVoz(base, { uri });
      setDigitado(frase);
      setOcupado(false);
      await enviar(frase);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Não consegui transcrever.";
      setErro(msg);
      avisa(msg);
      setOcupado(false);
    }
  }

  const semTexto = !digitado.trim();

  return (
    <ScrollView contentContainerStyle={estilos.area} keyboardShouldPersistTaps="handled">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={gravando ? "Parar de gravar e perguntar" : "Gravar pergunta falada"}
        accessibilityHint="Grava sua voz, transcreve no painel e pergunta para a Major."
        accessibilityState={{ busy: ocupado, disabled: ocupado }}
        disabled={ocupado}
        onPress={gravando ? pararEEnviar : gravar}
        style={[botao.alvo, botao.principal, gravando && estilos.gravando, ocupado && botao.desligado]}
      >
        {ocupado && !gravando ? (
          <View style={estilos.linha}>
            <ActivityIndicator color="#000" />
            <Text style={[botao.rotulo, botao.rotuloPrincipal]}> Trabalhando…</Text>
          </View>
        ) : (
          <Text style={[botao.rotulo, botao.rotuloPrincipal]}>
            {gravando ? "Parar e perguntar" : "Falar (gravar)"}
          </Text>
        )}
      </Pressable>

      <Text style={texto.corpo}>
        {gravando
          ? "Gravando. Toque de novo para parar e mandar."
          : "Toque em Falar e fale. Ou escreva abaixo e aperte Perguntar."}
      </Text>

      <TextInput
        style={estilos.campo}
        value={digitado}
        onChangeText={setDigitado}
        placeholder="Sua pergunta para a Major"
        placeholderTextColor={cores.fraco}
        accessibilityLabel="Sua pergunta para a Major"
        accessibilityHint="Aqui aparece o que foi transcrito do seu áudio. Pode corrigir antes de perguntar."
        multiline
        maxLength={4000}
        editable={!ocupado}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Perguntar para a Major"
        accessibilityState={{ disabled: ocupado || semTexto, busy: ocupado }}
        disabled={ocupado || semTexto}
        onPress={() => enviar()}
        style={[botao.alvo, (ocupado || semTexto) && botao.desligado]}
      >
        <Text style={botao.rotulo}>Perguntar</Text>
      </Pressable>

      {erro ? <Text style={texto.erro}>{erro}</Text> : null}

      {resposta ? (
        <>
          <Text style={estilos.titulo} accessibilityRole="header">
            Resposta
          </Text>
          <Text style={texto.corpo} accessibilityLiveRegion="polite">
            {resposta}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ouvir a resposta de novo"
            onPress={() => avisa(resposta)}
            style={botao.alvo}
          >
            <Text style={botao.rotulo}>Ouvir de novo</Text>
          </Pressable>
        </>
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  area: { padding: 20, gap: 20 },
  gravando: { backgroundColor: cores.erro, borderColor: cores.erro },
  campo: {
    minHeight: 160,
    padding: 16,
    fontSize: 24,
    lineHeight: 34,
    color: cores.texto,
    backgroundColor: cores.superficie,
    borderWidth: 3,
    borderColor: cores.borda,
    borderRadius: 14,
    textAlignVertical: "top",
  },
  titulo: { color: cores.destaque, fontSize: 26, fontWeight: "700" },
  linha: { flexDirection: "row", alignItems: "center" },
});
