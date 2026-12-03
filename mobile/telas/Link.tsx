import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { mandaLink } from "../lib/api";
import { botao, cores, texto } from "../estilos";

/** Tela 2: colar um link copiado e mandar para o painel. */
export default function Link({
  base,
  avisa,
}: {
  base: string;
  avisa: (frase: string) => void;
}) {
  const [link, setLink] = useState("");
  const [aviso, setAviso] = useState("");
  const [resultado, setResultado] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function colar() {
    setErro("");
    setResultado("");
    try {
      const copiado = (await Clipboard.getStringAsync()).trim();
      if (!copiado) {
        // iOS 16+ devolve vazio tanto para área vazia quanto para permissão negada.
        const msg =
          "A área de transferência veio vazia. Copie o link de novo e responda Permitir quando o iPhone perguntar.";
        setAviso(msg);
        avisa(msg);
        return;
      }
      setLink(copiado);
      setAviso("Peguei o link copiado. Aperte Enviar ao painel.");
      avisa("Peguei o link copiado.");
    } catch {
      const msg = "Não consegui ler a área de transferência.";
      setErro(msg);
      avisa(msg);
    }
  }

  async function enviar() {
    const limpo = link.trim();
    if (!limpo || ocupado) return;
    setOcupado(true);
    setErro("");
    setResultado("");
    avisa("Enviando o link.");
    try {
      const r = await mandaLink(base, limpo);
      setResultado(`${r.oQueVaiAcontecer} Endereço: ${r.host}.`);
      avisa(r.oQueVaiAcontecer);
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
        Copie o link no YouTube ou no navegador e toque em Colar.
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Colar o link copiado"
        onPress={colar}
        style={[botao.alvo, botao.principal]}
      >
        <Text style={[botao.rotulo, botao.rotuloPrincipal]}>Colar</Text>
      </Pressable>

      <TextInput
        style={estilos.campo}
        value={link}
        onChangeText={setLink}
        placeholder="https://"
        placeholderTextColor={cores.fraco}
        accessibilityLabel="Link a enviar"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!ocupado}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enviar o link para o painel"
        accessibilityState={{ disabled: ocupado || !link.trim(), busy: ocupado }}
        disabled={ocupado || !link.trim()}
        onPress={enviar}
        style={[botao.alvo, (ocupado || !link.trim()) && botao.desligado]}
      >
        <Text style={botao.rotulo}>{ocupado ? "Enviando…" : "Enviar ao painel"}</Text>
      </Pressable>

      {aviso ? <Text style={texto.fraco}>{aviso}</Text> : null}
      {erro ? <Text style={texto.erro}>{erro}</Text> : null}
      {resultado ? <Text style={texto.corpo}>{resultado}</Text> : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  area: { padding: 20, gap: 20 },
  campo: {
    minHeight: 72,
    padding: 16,
    fontSize: 24,
    color: cores.texto,
    backgroundColor: cores.superficie,
    borderWidth: 3,
    borderColor: cores.borda,
    borderRadius: 14,
  },
});
