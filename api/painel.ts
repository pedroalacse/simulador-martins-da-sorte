// api/painel.ts
// Números do painel do dono. Só responde com a senha certa, guardada na variável PAINEL_SENHA da Vercel.
import { createHash, timingSafeEqual } from "node:crypto";

const URL_BANCO = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const SENHA = process.env.PAINEL_SENHA || "";
const P = process.env.VERCEL_ENV === "production" ? "visitas" : "teste";

const ONLINE_SEGUNDOS = 150;
const MAX_ERROS = 8; // senhas erradas por conexão a cada 15 minutos
const DIAS_DO_PERIODO: Record<string, number> = { hoje: 1, "7": 7, "30": 30 };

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
const diaBrasilia = (atras: number) => new Date(Date.now() - 3 * 3600 * 1000 - atras * 86400000).toISOString().slice(0, 10);

// Redis devolve [campo, valor, campo, valor...]
function somarLocais(respostas: string[][]) {
  const soma = new Map<string, number>();
  for (const r of respostas) {
    for (let i = 0; i < (r || []).length; i += 2) soma.set(r[i], (soma.get(r[i]) || 0) + Number(r[i + 1]));
  }
  return soma;
}
function emLista(soma: Map<string, number>) {
  return [...soma].map(([local, total]) => {
    const [pais, estado, cidade] = local.split("|");
    return { pais, estado, cidade, total };
  }).sort((a, b) => b.total - a.total).slice(0, 300);
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  if (!URL_BANCO || !TOKEN) return res.status(503).json({ error: "Falta ligar o banco de dados na Vercel." });
  if (SENHA.length < 10) return res.status(503).json({ error: "Falta criar a senha PAINEL_SENHA na Vercel, com 10 letras ou mais." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    const chaveErros = `${P}:erros:${sha(SENHA + ip).toString("hex").slice(0, 24)}`;
    const [erros] = await banco([["GET", chaveErros]]);
    if (Number(erros) >= MAX_ERROS) return res.status(429).json({ error: "Muitas tentativas. Espere 15 minutos." });
    if (!timingSafeEqual(sha(String(body.senha || "")), sha(SENHA))) {
      await banco([["INCR", chaveErros], ["EXPIRE", chaveErros, 900]]);
      return res.status(401).json({ error: "Senha errada." });
    }

    // senha de 4 números das análises da Virada: vazia = ninguém entra
    if (body.senhaAnalise !== undefined) {
      const nova = String(body.senhaAnalise);
      if (nova && !/^\d{4}$/.test(nova)) return res.status(400).json({ error: "A senha das análises precisa ter 4 números." });
      await banco([nova ? ["SET", `${P}:analise:senha`, nova] : ["DEL", `${P}:analise:senha`]]);
      return res.status(200).json({ senhaAnalise: nova });
    }

    const periodo = String(body.periodo || "hoje");
    const n = DIAS_DO_PERIODO[periodo] || 0; // 0 = desde o começo
    const dias = Array.from({ length: n }, (_, i) => diaBrasilia(i));
    const agora = Math.floor(Date.now() / 1000);

    const [, senhaAnalise, online, visitasPorDia, pessoas, ...listas] = await banco([
      ["ZREMRANGEBYSCORE", `${P}:online`, 0, agora - ONLINE_SEGUNDOS],
      ["GET", `${P}:analise:senha`],
      ["ZRANGE", `${P}:online`, 0, 999],
      ["HGETALL", `${P}:dias`],
      ["PFCOUNT", ...(n ? dias.map((d) => `${P}:pessoas:${d}`) : [`${P}:pessoas:total`])],
      ...(n ? dias.map((d) => ["HGETALL", `${P}:locais:${d}`]) : [["HGETALL", `${P}:locais:total`]]),
      ...(n ? dias.map((d) => ["HGETALL", `${P}:robos:${d}`]) : [["HGETALL", `${P}:robos:total`]]),
    ]);

    const metade = listas.length / 2;
    const locais = somarLocais(listas.slice(0, metade));
    const robos = somarLocais(listas.slice(metade));

    const porDia = somarLocais([visitasPorDia]);
    const visitas = n ? dias.reduce((t, d) => t + (porDia.get(d) || 0), 0) : [...porDia.values()].reduce((a, b) => a + b, 0);

    // a mesma pessoa com duas abas abertas conta uma vez só
    const vistos = new Set<string>();
    const locaisOnline = new Map<string, number>();
    for (const membro of online as string[]) {
      const corte = membro.indexOf("|");
      const id = membro.slice(0, corte);
      if (vistos.has(id)) continue;
      vistos.add(id);
      const local = membro.slice(corte + 1);
      locaisOnline.set(local, (locaisOnline.get(local) || 0) + 1);
    }

    return res.status(200).json({
      senhaAnalise: String(senhaAnalise || ""),
      online: vistos.size,
      onlineLocais: emLista(locaisOnline),
      visitas,
      pessoas: Number(pessoas) || 0,
      locais: emLista(locais),
      robos: [...robos.values()].reduce((a, b) => a + b, 0),
      locaisRobos: emLista(robos),
      dias: Array.from({ length: 14 }, (_, i) => diaBrasilia(13 - i)).map((dia) => ({ dia, visitas: porDia.get(dia) || 0 })),
    });
  } catch (err: any) {
    console.error("Erro no painel:", err?.message || err);
    return res.status(500).json({ error: "Não consegui ler os números agora. Tente de novo." });
  }
}
