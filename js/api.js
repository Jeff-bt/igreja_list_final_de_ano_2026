// Camada de dados (padrão Repositório): a tela (app.js) só conhece esta interface
//   carregar() -> { categorias, itens, escolhas }
//   adicionar({ pessoa, categoriaId, itemId, prato, quantidade }) -> { id, token }
//   remover(id, token) -> boolean
//   assinar(aoMudar) -> função para cancelar
// e não sabe se os dados vêm do Supabase ou do localStorage (modo demo).
import { CONFIG } from "./config.js";

export async function criarRepositorio() {
  // "?demo" na URL força o modo demo: dá para mexer no visual sem tocar nos dados reais.
  const forcarDemo = new URLSearchParams(location.search).has("demo");
  if (!forcarDemo && CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) return criarSupabaseRepo();
  console.warn("[lista] Supabase não configurado em js/config.js: rodando em MODO DEMO (localStorage).");
  return criarDemoRepo();
}

// ---------------------------------------------------------------- Supabase
async function criarSupabaseRepo() {
  // Import dinâmico: a lib (~50 KB) só é baixada quando há Supabase configurado.
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  const sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);

  const falhar = (error) => { throw new Error(error.message || "Erro ao falar com o servidor."); };

  return {
    modo: "supabase",

    async carregar() {
      const [c, i, e] = await Promise.all([
        sb.from("categorias").select("*").order("ordem"),
        sb.from("itens").select("*").order("ordem"),
        sb.from("escolhas").select("*").order("criado_em"),
      ]);
      for (const r of [c, i, e]) if (r.error) falhar(r.error);
      return { categorias: c.data, itens: i.data, escolhas: e.data };
    },

    async adicionar({ pessoa, categoriaId, itemId, prato, quantidade = 1 }) {
      const { data, error } = await sb.rpc("adicionar_escolha", {
        p_pessoa: pessoa, p_categoria: categoriaId, p_item_id: itemId ?? null, p_prato: prato ?? null,
        p_quantidade: quantidade,
      });
      if (error) falhar(error);
      return data; // { id, token }
    },

    async remover(id, token) {
      const { data, error } = await sb.rpc("remover_escolha", { p_id: id, p_token: token });
      if (error) falhar(error);
      return data === true;
    },

    // Realtime: qualquer INSERT/DELETE em "escolhas" dispara aoMudar(). Não usamos o
    // payload do evento; a tela simplesmente recarrega (mais simples e sempre consistente).
    assinar(aoMudar) {
      const canal = sb.channel("escolhas")
        .on("postgres_changes", { event: "*", schema: "public", table: "escolhas" }, () => aoMudar())
        .subscribe();
      return () => sb.removeChannel(canal);
    },
  };
}

// ---------------------------------------------------------------- Demo (localStorage)
const CHAVE_DEMO = "lista-fim-ano-2026:demo";

const CARDAPIO_DEMO = {
  categorias: [
    { id: "salgados", nome: "Pratos Salgados", emoji: "🍗", ordem: 1 },
    { id: "sobremesas", nome: "Sobremesas", emoji: "🍮", ordem: 2 },
    { id: "frutas", nome: "Frutas", emoji: "🍇", ordem: 3 },
    { id: "bebidas", nome: "Bebidas", emoji: "🥤", ordem: 4, pede_quantidade: true, unidade: "unidade" },
  ],
  itens: {
    salgados: ["Chester", "Frango Assado", "Pernil", "Peru", "Salpicão", "Maionese", "Farofa",
      "Feijão Tropeiro", "Salada Tropical", "Arroz Branco", "Arroz Colorido", "Fricassé", "Lasanha"],
    sobremesas: ["Mousse de Morango", "Pudim", "Pavê", "Manjar", "Mousse", "Gelatina Colorida",
      "Rabanada", "Torta Doce", "Gelado de Abacaxi", "Bombom de Travessa"],
    frutas: ["Uva", "Maçã", "Melão", "Melancia", "Manga", "Abacaxi", "Pêssego", "Ameixa"],
    bebidas: ["Sucos", "Refrigerante"],
  },
  unidades: { Sucos: "litro", Refrigerante: "garrafa de 2L" },
};

function criarDemoRepo() {
  let id = 0;
  const itens = Object.entries(CARDAPIO_DEMO.itens).flatMap(([cat, nomes]) =>
    nomes.map((nome, i) => ({ id: ++id, categoria_id: cat, nome, ordem: i + 1,
      unidade: CARDAPIO_DEMO.unidades[nome] ?? null })));

  const ler = () => JSON.parse(localStorage.getItem(CHAVE_DEMO) || '{"escolhas":[],"tokens":{}}');
  const gravar = (db) => localStorage.setItem(CHAVE_DEMO, JSON.stringify(db));
  const limpar = (s) => (s ?? "").replace(/\s+/g, " ").trim();

  return {
    modo: "demo",

    async carregar() {
      return { categorias: CARDAPIO_DEMO.categorias, itens, escolhas: ler().escolhas };
    },

    // Espelha as validações de adicionar_escolha() no SQL.
    async adicionar({ pessoa, categoriaId, itemId, prato, quantidade = 1 }) {
      const db = ler();
      pessoa = limpar(pessoa);
      prato = limpar(prato);
      if (pessoa.length < 2) throw new Error("Informe seu nome.");
      if (itemId != null) {
        const item = itens.find((i) => i.id === itemId);
        if (!item) throw new Error("Item não encontrado.");
        prato = item.nome; categoriaId = item.categoria_id;
      } else if (prato.length < 2) throw new Error("Escreva o nome do prato.");

      const cat = CARDAPIO_DEMO.categorias.find((c) => c.id === categoriaId);
      if (!cat) throw new Error("Categoria inválida.");
      if (!cat.pede_quantidade) quantidade = 1;
      if (!(quantidade >= 1 && quantidade <= 20)) throw new Error("Quantidade deve ser de 1 a 20.");

      const igual = (a, b) => a.toLowerCase() === b.toLowerCase();
      if (db.escolhas.some((e) => igual(e.pessoa, pessoa) && e.categoria_id === categoriaId && igual(e.prato, prato)))
        throw new Error(`Você já está levando ${prato}. Para mudar a quantidade, desista e escolha de novo.`);

      const nova = { id: crypto.randomUUID(), categoria_id: categoriaId, item_id: itemId ?? null,
        prato, pessoa, quantidade, criado_em: new Date().toISOString() };
      const token = crypto.randomUUID();
      db.escolhas.push(nova);
      db.tokens[nova.id] = token;
      gravar(db);
      return { id: nova.id, token };
    },

    async remover(idEscolha, token) {
      const db = ler();
      if (db.tokens[idEscolha] !== token) return false;
      db.escolhas = db.escolhas.filter((e) => e.id !== idEscolha);
      delete db.tokens[idEscolha];
      gravar(db);
      return true;
    },

    // Outras abas do mesmo navegador recebem o evento "storage": simula o realtime.
    assinar(aoMudar) {
      const fn = (ev) => { if (ev.key === CHAVE_DEMO) aoMudar(); };
      window.addEventListener("storage", fn);
      return () => window.removeEventListener("storage", fn);
    },
  };
}
