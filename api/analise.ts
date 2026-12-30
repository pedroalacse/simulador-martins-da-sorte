// api/analise.ts
// Análises da Mega da Virada: só entrega os dados com a senha de 4 números que o dono cria no painel.
// Trocar a senha no painel fecha o acesso de todo mundo que usava a antiga. Atende também o site no Lovable.
import { createHash, timingSafeEqual } from "node:crypto";

const URL_BANCO = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const P = process.env.VERCEL_ENV === "production" ? "visitas" : "teste";

const MAX_POR_CONEXAO = 5; // senhas erradas a cada 15 minutos
const MAX_POR_DIA = 200;   // senhas erradas somando todo mundo: 4 números são poucos, então o total também tem limite

// Grupo de cada dezena nos sorteios normais antes de cada Virada: A = 20 que mais saíram, B = meio, C = 20 que menos saíram
const FAIXAS: Record<number, string> = {
  1140: "BCCCAB", 1245: "CBAAAB", 1350: "BAABCC", 1455: "CAABAA", 1560: "CBBCBA", 1665: "CACACB",
  1775: "BBBAAB", 1890: "ACCAAA", 2000: "CBAABB", 2110: "AABBCA", 2220: "CBBCCC", 2330: "ACCABA",
  2440: "BCABAB", 2550: "AAAACC", 2670: "CBAACB", 2810: "CACBBC", 2955: "CBCAAC",
};

async function banco(comandos: (string | number)[][]): Promise<any[]> {
  const r = await fetch(`${URL_BANCO}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(comandos),
  });
  if (!r.ok) throw new Error(`Banco respondeu ${r.status}`);
  return ((await r.json()) as any[]).map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

const sha = (t: string) => createHash("sha256").update(t).digest();

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  // sem cookies e protegido pela senha: pode ser chamado pelo site do Lovable
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  if (!URL_BANCO || !TOKEN) return res.status(503).json({ error: "As análises ainda não foram liberadas." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const senha = String(body.senha || "");
    if (!/^\d{4}$/.test(senha)) return res.status(400).json({ error: "A senha tem 4 números." });

    const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    const dia = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
    const daConexao = `${P}:analise:erros:${sha(TOKEN + ip).toString("hex").slice(0, 24)}`;
    const doDia = `${P}:analise:erros:${dia}`;

    // conta a tentativa antes de conferir, para não dar para mandar várias ao mesmo tempo
    const [certa, n1, , n2] = await banco([
      ["GET", `${P}:analise:senha`],
      ["INCR", daConexao], ["EXPIRE", daConexao, 900, "NX"],
      ["INCR", doDia], ["EXPIRE", doDia, 2 * 86400, "NX"],
    ]);
    const devolver = () => banco([["DECR", daConexao], ["DECR", doDia]]);

    if (!certa) { await devolver(); return res.status(503).json({ error: "As análises ainda não foram liberadas." }); }
    if (Number(n1) > MAX_POR_CONEXAO) { await banco([["DECR", doDia]]); return res.status(429).json({ error: "Muitas tentativas. Espere 15 minutos." }); }
    if (Number(n2) > MAX_POR_DIA) return res.status(429).json({ error: "Muitas tentativas hoje. Tente de novo amanhã." });
    if (!timingSafeEqual(sha(senha), sha(String(certa)))) return res.status(401).json({ error: "Senha errada." });

    await devolver();
    return res.status(200).json({ faixas: FAIXAS });
  } catch (err: any) {
    console.error("Erro nas análises:", err?.message || err);
    return res.status(500).json({ error: "Não consegui abrir agora. Tente de novo." });
  }
}
