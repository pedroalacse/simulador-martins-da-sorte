// api/visita.ts
// Conta visitas de forma anônima: um código aleatório do aparelho + a cidade aproximada que a Vercel informa.
// Não guarda nome, e-mail nem o IP de quem visita.
// Usa um banco Redis (Upstash) ligado ao projeto na Vercel; sem ele, o site funciona igual e nada é contado.
const URL_BANCO = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
// prévias de teste contam separado do site de verdade
const P = process.env.VERCEL_ENV === "production" ? "visitas" : "teste";

const DIA = 86400;
const ONLINE_SEGUNDOS = 150; // sem sinal por esse tempo = saiu do site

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

// robôs que se identificam (Google, Vercel, prévias de link, programas). "Cubot" é marca de celular, não robô.
const ROBO = /(?<!cu)bot\b|crawl|spider|slurp|headless|screenshot|lighthouse|externalhit|inspectiontool|mediapartners|prerender|puppeteer|playwright|phantomjs|selenium|python|curl\/|wget|axios|node-fetch|go-http/i;

const hojeBrasilia = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);

function limpar(valor: unknown): string {
  let t = String(valor || "");
  try { t = decodeURIComponent(t); } catch { /* já veio sem codificação */ }
  return t.replace(/[|\u0000-\u001f]/g, " ").trim().slice(0, 60);
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  if (!URL_BANCO || !TOKEN) return res.status(204).end();

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const id = String(body.id || "");
    if (!/^[a-z0-9]{16,32}$/.test(id)) return res.status(400).json({ error: "Código inválido" });

    const h = req.headers;
    const local = [h["x-vercel-ip-country"], h["x-vercel-ip-country-region"], h["x-vercel-ip-city"]].map(limpar).join("|");
    const agora = Math.floor(Date.now() / 1000);
    const navegador = String(h["user-agent"] || "");

    // robô não conta como pessoa, visita nem online: fica numa lista separada
    if (body.robo === true || !navegador || ROBO.test(navegador)) {
      if (body.nova === true) {
        const dia = hojeBrasilia();
        await banco([
          ["HINCRBY", `${P}:robos:${dia}`, local, 1],
          ["EXPIRE", `${P}:robos:${dia}`, 40 * DIA],
          ["HINCRBY", `${P}:robos:total`, local, 1],
        ]);
      }
      return res.status(204).end();
    }

    const comandos: (string | number)[][] = [["ZADD", `${P}:online`, agora, `${id}|${local}`]];

    if (body.nova === true) {
      const dia = hojeBrasilia();
      comandos.push(
        ["ZREMRANGEBYSCORE", `${P}:online`, 0, agora - ONLINE_SEGUNDOS],
        ["HINCRBY", `${P}:dias`, dia, 1],
        ["PFADD", `${P}:pessoas:${dia}`, id],
        ["EXPIRE", `${P}:pessoas:${dia}`, 40 * DIA],
        ["PFADD", `${P}:pessoas:total`, id],
        ["HINCRBY", `${P}:locais:${dia}`, local, 1],
        ["EXPIRE", `${P}:locais:${dia}`, 40 * DIA],
        ["HINCRBY", `${P}:locais:total`, local, 1],
      );
    }
    await banco(comandos);
  } catch (err: any) {
    console.error("Erro ao contar visita:", err?.message || err);
  }
  return res.status(204).end();
}
