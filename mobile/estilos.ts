import { StyleSheet } from "react-native";

/** Alto contraste e alvos grandes: o app é para uso de ouvido e de toque. */
export const cores = {
  fundo: "#000000",
  superficie: "#111111",
  texto: "#ffffff",
  fraco: "#c8c8c8",
  borda: "#5a5a5a",
  destaque: "#ffd400",
  erro: "#ff6b6b",
  ok: "#4ade80",
};

export const botao = StyleSheet.create({
  alvo: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
    justifyContent: "center",
    alignItems: "center",
  },
  principal: { borderColor: cores.destaque, backgroundColor: cores.destaque },
  desligado: { opacity: 0.45 },
  rotulo: { color: cores.texto, fontSize: 24, fontWeight: "700", textAlign: "center" },
  rotuloPrincipal: { color: "#000000" },
});

export const texto = StyleSheet.create({
  corpo: { color: cores.texto, fontSize: 22, lineHeight: 32 },
  fraco: { color: cores.fraco, fontSize: 19, lineHeight: 28 },
  erro: { color: cores.erro, fontSize: 22, lineHeight: 32 },
});
