import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { pergunta as perguntaAoPainel } from "../lib/api";
import { botao, cores, texto } from "../estilos";

/**
 * Tela 1: falar com a Major.
 * shortcut: o áudio entra pela ditadura do teclado do iPhone, o app não grava som
 * próprio — para gravar e transcrever no servidor falta uma rota /api/voz com o whisper
 * local; só vale a pena quando essa rota existir.
 */
export default function Falar({
  base,
  avisa,
}: {
  base: string;
  avisa: (frase: string) => void;
}) {
  const [digitado, setDigitado] = useState("");
  const [resposta, setResposta] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar() {
    const limpo = digitado.trim();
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

  return (
    <ScrollView contentContainerStyle={estilos.area} keyboardShouldPersistTaps="handled">
      <Text style={texto.corpo}>
        Toque no microfone do teclado do iPhone e fale. Ou escreva e aperte Perguntar.
      </Text>

      <TextInput
        style={estilos.campo}
        value={digitado}
        onChangeText={setDigitado}
        placeholder="Sua pergunta para a Major"
        placeholderTextColor={cores.fraco}
        accessibilityLabel="Sua pergunta para a Major"
        accessibilityHint="Use o microfone do teclado para falar em vez de digitar."
        multiline
        maxLength={4000}
        editable={!ocupado}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Perguntar para a Major"
        accessibilityState={{ disabled: ocupado || !digitado.trim(), busy: ocupado }}
        disabled={ocupado || !digitado.trim()}
        onPress={enviar}
        style={[botao.alvo, botao.principal, (ocupado || !digitado.trim()) && botao.desligado]}
      >
        {ocupado ? (
          <View style={estilos.linha}>
            <ActivityIndicator color="#000" />
            <Text style={[botao.rotulo, botao.rotuloPrincipal]}> Pensando…</Text>
          </View>
        ) : (
          <Text style={[botao.rotulo, botao.rotuloPrincipal]}>Perguntar</Text>
        )}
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
