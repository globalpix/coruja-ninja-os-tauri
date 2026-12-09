import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { enderecoValido, lePainel, normalizaBase, resumeEmVoz, type Painel } from "../lib/api";
import { botao, cores, texto } from "../estilos";

/** Tela 3: o estado do sistema, falado, e o endereço do painel. */
export default function Status({
  base,
  defineBase,
  avisa,
}: {
  base: string;
  defineBase: (endereco: string) => void;
  avisa: (frase: string) => void;
}) {
  const [dados, setDados] = useState<Painel | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [endereco, setEndereco] = useState(base);

  const carregar = useCallback(async () => {
    setOcupado(true);
    setErro("");
    try {
      setDados(await lePainel(base));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Não deu certo.";
      setErro(msg);
      setDados(null);
    } finally {
      setOcupado(false);
    }
  }, [base]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // O endereço vem do armazenamento do aparelho depois da montagem: o campo acompanha.
  useEffect(() => setEndereco(base), [base]);

  function salvarEndereco() {
    if (!enderecoValido(endereco)) {
      const msg = "Esse endereço não parece certo. Use algo como http://192.168.0.10:3901.";
      setErro(msg);
      avisa(msg);
      return;
    }
    const novo = normalizaBase(endereco);
    setEndereco(novo);
    defineBase(novo);
    avisa(`Endereço do painel agora é ${novo.replace("http://", "").replace("https://", "")}.`);
  }

  return (
    <ScrollView contentContainerStyle={estilos.area} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo} accessibilityRole="header">
        Estado do painel
      </Text>

      {ocupado ? <Text style={texto.fraco}>Consultando…</Text> : null}
      {erro ? <Text style={texto.erro}>{erro}</Text> : null}

      {dados ? (
        <View style={estilos.bloco}>
          <Text style={texto.corpo} accessibilityLiveRegion="polite">
            {resumeEmVoz(dados)}
          </Text>
          {(dados.servicos ?? []).map((s) => (
            <Text key={s.id} style={texto.fraco}>
              {s.estado === "ok" ? "No ar" : "Fora"}: {s.nome}
              {s.detalhe ? ` — ${s.detalhe}` : ""}
            </Text>
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ouvir o estado do painel"
        onPress={() => avisa(dados ? resumeEmVoz(dados) : erro || "Ainda não carreguei o estado.")}
        style={botao.alvo}
      >
        <Text style={botao.rotulo}>Ouvir o estado</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Atualizar o estado"
        accessibilityState={{ busy: ocupado }}
        onPress={carregar}
        style={botao.alvo}
      >
        <Text style={botao.rotulo}>{ocupado ? "Atualizando…" : "Atualizar"}</Text>
      </Pressable>

      <Text style={estilos.titulo} accessibilityRole="header">
        Endereço do painel
      </Text>
      <TextInput
        style={estilos.campo}
        value={endereco}
        onChangeText={setEndereco}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        accessibilityLabel="Endereço do painel"
        placeholder="http://192.168.0.10:3901"
        placeholderTextColor={cores.fraco}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Salvar o endereço do painel"
        onPress={salvarEndereco}
        style={botao.alvo}
      >
        <Text style={botao.rotulo}>Salvar endereço</Text>
      </Pressable>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  area: { padding: 20, gap: 20 },
  titulo: { color: cores.destaque, fontSize: 26, fontWeight: "700" },
  bloco: { gap: 8 },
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
