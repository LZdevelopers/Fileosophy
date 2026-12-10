// YouTube pelo serviço externo (plano B, ver _lib/youtube-externo.js).
//
// GET /api/youtube-externo?v=<id>&formato=<1080|720|480|360|mp3|m4a>
//   → { tarefa } — começa a preparar o arquivo (gasta cota; limite por pessoa)
// GET /api/youtube-externo?tarefa=<id>
//   → { progresso: 0..1, url } — `url` (o arquivo, como anexo) quando pronto
//   ← { erro: "desativado" | "cota-externa" | "limite-pessoa" | "falhou" | … }
//
// Nenhum arquivo passa por aqui: o navegador salva direto do link do serviço.

import { ErroHttp, exigirGet, parametros, responder, rota } from "./_lib/http.js";
import { externoAtivo, formatoExternoValido, iniciarExterno, progressoExterno, registrarPedido } from "./_lib/youtube-externo.js";

const ID = /^[A-Za-z0-9_-]{11}$/;

/** IP de quem pediu (a Vercel põe o do visitante primeiro). */
const ipDe = (req) => String(req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? "").split(",")[0].trim() || "desconhecido";

export default rota(async (req, res) => {
  exigirGet(req);
  if (!externoAtivo()) throw new ErroHttp(403, "desativado");

  const busca = parametros(req);
  const tarefa = busca.get("tarefa");
  if (tarefa) return responder(res, 200, await progressoExterno(tarefa));

  const id = busca.get("v") ?? "";
  const formato = busca.get("formato") ?? "";
  if (!ID.test(id) || !formatoExternoValido(formato)) throw new ErroHttp(400, "parametros");
  registrarPedido(ipDe(req));
  responder(res, 200, { tarefa: await iniciarExterno(id, formato) });
});
