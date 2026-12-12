// api/sonhos.ts
// Interpreta o sonho no SERVIDOR (Vercel), para a chave do Gemini nunca ir para o navegador.
// A chave fica só na variável de ambiente GEMINI_API_KEY da Vercel.
import { GoogleGenAI, Type } from "@google/genai";

// Modelo pode ser trocado sem mexer no código: variável GEMINI_MODEL na Vercel.
const MODEL = process.env.GEMINI_MODEL || "gemini-3.1-pro-preview";
const MAX_SONHO = 1500; // limita o tamanho do texto para não gastar cota à toa

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    titulo: { type: Type.STRING },
    significado: { type: Type.STRING },
    variacoes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          titulo: { type: Type.STRING },
          texto: { type: Type.STRING },
        },
        required: ["titulo", "texto"],
      },
    },
    bicho: {
      type: Type.OBJECT,
      properties: {
        nome: { type: Type.STRING },
        grupo: { type: Type.INTEGER },
        dezenas: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        dezena: { type: Type.INTEGER },
        centena: { type: Type.INTEGER },
        milhar: { type: Type.INTEGER },
        observacao: { type: Type.STRING },
      },
      required: ["nome", "grupo", "dezenas", "dezena", "centena", "milhar", "observacao"],
    },
    loterias_caixa_sugestoes: {
      type: Type.OBJECT,
      properties: {
        mega_sena: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        quina: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        lotofacil: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        timemania: { type: Type.ARRAY, items: { type: Type.INTEGER } },
      },
      required: ["mega_sena", "quina", "lotofacil", "timemania"],
    },
    metodo: { type: Type.STRING },
    aviso: { type: Type.STRING },
  },
  required: ["titulo", "significado", "variacoes", "bicho", "loterias_caixa_sugestoes", "metodo", "aviso"],
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST" });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  if (!apiKey) {
    return res.status(500).json({
      error: "Chave do Gemini não encontrada. Crie GEMINI_API_KEY nas variáveis de ambiente da Vercel e faça redeploy.",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const sonho = String(body.sonho || "").trim().slice(0, MAX_SONHO);
    if (!sonho) {
      return res.status(400).json({ error: "Descreva o sonho." });
    }

    const prompt = `
Você é um assistente cultural brasileiro especializado em interpretação POPULAR de sonhos (estilo João Bidu/Almanaque).
O usuário sonhou com: """${sonho}"""

OBJETIVO:
Gerar uma interpretação simbólica, cultural e popular do sonho em formato JSON estrito.
Explique o significado, variações e apresente números tradicionalmente associados (Bicho, Federal e Loterias Caixa).

REGRAS:
- Use linguagem brasileira, popular e acolhedora.
- Não prometa ganhos. Uso recreativo e educativo.
- bicho.nome: Nome do bicho associado (ex: Cachorro, Leão).
- bicho.grupo: Grupo do bicho (1-25).
- bicho.dezenas: As 4 dezenas do grupo.
- bicho.dezena, bicho.centena, bicho.milhar: Exemplos de números da sorte baseados no sonho.
`.trim();

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", responseSchema },
    });

    const data = JSON.parse(response.text || "{}");
    return res.status(200).json(data);
  } catch (err: any) {
    console.error("Erro ao interpretar sonho:", err);
    return res.status(500).json({
      error: "Falha ao interpretar o sonho. Tente novamente.",
      detalhe: String(err?.message || err).replace(/AIza[0-9A-Za-z_-]+/g, "[chave]").slice(0, 300),
    });
  }
}
