import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { BASE_PADRAO, normalizaBase } from "./lib/api";
import { cores } from "./estilos";
import Falar from "./telas/Falar";
import Link from "./telas/Link";
import Status from "./telas/Status";
import Telefone from "./telas/Telefone";

type NomeTela = "falar" | "telefone" | "link" | "status";

const TELAS: { id: NomeTela; nome: string }[] = [
  { id: "falar", nome: "Falar" },
  { id: "telefone", nome: "Telefone" },
  { id: "link", nome: "Colar link" },
  { id: "status", nome: "Status" },
];

const CHAVE = "coruja.endereco";

export default function App() {
  const [tela, setTela] = useState<NomeTela>("falar");
  const [base, setBase] = useState(BASE_PADRAO);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then((salvo) => {
        // Endereço de loopback salvo pela versão antiga nunca funciona no celular.
        if (salvo && !/^(https?:\/\/)?(127\.0\.0\.1|localhost)(:|$)/i.test(salvo.trim())) {
          setBase(normalizaBase(salvo));
        }
      })
      .catch(() => {
        // Sem armazenamento: fica no endereço desta sessão.
      });
  }, []);

  function defineBase(endereco: string) {
    const limpo = normalizaBase(endereco);
    setBase(limpo);
    AsyncStorage.setItem(CHAVE, limpo).catch(() => {});
  }

  /** Toda resposta do app sai por som: é o canal de quem não vê a tela. */
  function avisa(frase: string) {
    Speech.stop();
    Speech.speak(frase, { language: "pt-BR" });
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={estilos.tela} edges={["top", "bottom"]}>
        <StatusBar style="light" />
        <View style={estilos.abas}>
          {TELAS.map((t) => {
            const ativa = t.id === tela;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityLabel={t.nome}
                accessibilityState={{ selected: ativa }}
                onPress={() => {
                  Speech.stop();
                  setTela(t.id);
                }}
                style={[estilos.aba, ativa && estilos.abaAtiva]}
              >
                <Text style={[estilos.abaTexto, ativa && estilos.abaTextoAtiva]}>{t.nome}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={estilos.corpo}>
          {tela === "falar" ? <Falar base={base} avisa={avisa} /> : null}
          {tela === "telefone" ? <Telefone base={base} /> : null}
          {tela === "link" ? <Link base={base} avisa={avisa} /> : null}
          {tela === "status" ? (
            <Status base={base} defineBase={defineBase} avisa={avisa} />
          ) : null}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  abas: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderBottomWidth: 2,
    borderBottomColor: cores.borda,
  },
  aba: {
    flex: 1,
    minHeight: 64,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: cores.borda,
  },
  abaAtiva: { backgroundColor: cores.superficie, borderColor: cores.destaque },
  abaTexto: { color: cores.fraco, fontSize: 19, fontWeight: "700" },
  abaTextoAtiva: { color: cores.destaque },
  corpo: { flex: 1 },
});
