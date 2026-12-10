// Tela da lista. Fluxo:
//   iniciar() -> repo.carregar() -> estado -> render()
//   clique "Eu levo"/"Adicionar" -> repo.adicionar() -> guarda token -> recarregar()
//   alguém em outro celular escolhe -> realtime -> recarregar()
import { CONFIG } from "./config.js";
import { criarRepositorio } from "./api.js";
import { montarMural, adesivo } from "./mural.js";

// Figura-adesivo no canto de cada categoria (categoria nova sem entrada aqui ganha a estrela).
const ADESIVO_CATEGORIA = { salgados: "pao", sobremesas: "coracao", frutas: "uva", bebidas: "calice" };

const CHAVE_NOME = "lista-fim-ano-2026:nome";
const CHAVE_MINHAS = "lista-fim-ano-2026:minhas"; // { [idEscolha]: token }

const $ = (id) => document.getElementById(id);

let repo;
let estado = { categorias: [], itens: [], escolhas: [] };
let ocupado = false; // trava cliques enquanto uma gravação está em andamento
// Quantidade escolhida em cada seletor "− 2 +". Fica fora do DOM porque a lista é
// redesenhada a cada mudança (realtime) e o valor não pode voltar para 1 no meio da escolha.
const qtdSel = new Map();

// Categoria visível vem do hash da URL (#bebidas): voltar do celular, F5 e link
// compartilhado mantêm a aba. Sem hash (ou hash inválido) = primeira categoria.
const categoriaDoHash = () => decodeURIComponent(location.hash.slice(1));
function categoriaAtiva() {
  const id = categoriaDoHash();
  return estado.categorias.some((c) => c.id === id) ? id : estado.categorias[0]?.id;
}
const QTD_MAX = 20;

// ---------- localStorage ----------
const lerMinhas = () => JSON.parse(localStorage.getItem(CHAVE_MINHAS) || "{}");
const gravarMinhas = (m) => localStorage.setItem(CHAVE_MINHAS, JSON.stringify(m));
const ehMinha = (escolha) => escolha.id in lerMinhas();
const nomeAtual = () => $("campo-nome").value.replace(/\s+/g, " ").trim();

// ---------- helper de DOM ----------
// Monta elementos com textContent (nunca innerHTML): nomes digitados por visitantes
// não conseguem injetar HTML/JS na página dos outros (XSS).
function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) el.append(f);
  return el;
}

// ---------- inicialização ----------
async function iniciar() {
  montarMural();   // decoração primeiro: não depende dos dados
  const { evento } = CONFIG;
  $("titulo-evento").textContent = evento.titulo;
  $("subtitulo-evento").textContent = evento.subtitulo ?? "";
  $("ano-evento").textContent = evento.ano;
  if (evento.quando) { $("quando-evento").textContent = evento.quando; $("quando-evento").hidden = false; }

  const campo = $("campo-nome");
  campo.value = localStorage.getItem(CHAVE_NOME) || "";
  campo.addEventListener("input", () => {
    localStorage.setItem(CHAVE_NOME, nomeAtual());
    campo.classList.remove("campo--erro");
  });

  try {
    repo = await criarRepositorio();
    $("aviso-demo").hidden = repo.modo !== "demo";
    await recarregar();
    // Debounce: várias mudanças seguidas viram uma recarga só.
    let t;
    repo.assinar(() => { clearTimeout(t); t = setTimeout(recarregar, 300); });
    // Celular que ficou em segundo plano pode ter perdido eventos: recarrega ao voltar.
    document.addEventListener("visibilitychange", () => { if (!document.hidden) recarregar(); });
    // Trocar de aba não busca nada no servidor: só redesenha com o estado que já temos.
    window.addEventListener("hashchange", () => {
      render();
      // Se o começo da categoria ficou escondido sob a barra de abas fixa, rola até ele.
      // Compara com a BASE da barra (não com 0): ao trocar para uma categoria curta, o navegador
      // limita a rolagem ao novo fim da página e a lista para embaixo da barra sem ficar negativa.
      // Rola até o conteúdo, não até as abas (sticky "já está visível": scrollIntoView não faria nada);
      // o scroll-padding-top do CSS desconta a altura da barra.
      const lista = $("categorias");
      if (lista.getBoundingClientRect().top < $("abas").getBoundingClientRect().bottom) {
        lista.scrollIntoView({ block: "start" });
      }
    });
  } catch (e) {
    console.error(e);
    $("categorias").replaceChildren(h("p", { class: "aviso aviso--erro" },
      "Não foi possível carregar a lista. Verifique sua internet e atualize a página."));
  }
}

async function recarregar() {
  estado = await repo.carregar();
  // Limpa tokens de escolhas que não existem mais (ex.: removidas pela organização).
  const ids = new Set(estado.escolhas.map((e) => e.id));
  const minhas = lerMinhas();
  for (const id of Object.keys(minhas)) if (!ids.has(id)) delete minhas[id];
  gravarMinhas(minhas);
  render();
}

// ---------- ações ----------
async function adicionar({ categoriaId, itemId = null, prato = null, chaveQtd = null }) {
  if (ocupado) return false;
  const pessoa = nomeAtual();
  if (pessoa.length < 2) {
    const campo = $("campo-nome");
    campo.classList.add("campo--erro");
    campo.scrollIntoView({ behavior: "smooth", block: "center" });
    campo.focus({ preventScroll: true });
    toast("Primeiro escreva seu nome 🙂", "erro");
    return false;
  }
  ocupado = true;
  document.body.classList.add("ocupado");
  try {
    const quantidade = chaveQtd ? (qtdSel.get(chaveQtd) ?? 1) : 1;
    const { id, token } = await repo.adicionar({ pessoa, categoriaId, itemId, prato, quantidade });
    gravarMinhas({ ...lerMinhas(), [id]: token });
    if (chaveQtd) qtdSel.delete(chaveQtd);
    await recarregar();
    toast("Anotado! Obrigado 🙏");
    return true;
  } catch (e) {
    toast(e.message, "erro");
    return false;
  } finally {
    ocupado = false;
    document.body.classList.remove("ocupado");
  }
}

async function remover(escolha) {
  if (ocupado) return;
  const token = lerMinhas()[escolha.id];
  if (!token) return;
  ocupado = true;
  document.body.classList.add("ocupado");
  try {
    const ok = await repo.remover(escolha.id, token);
    if (!ok) throw new Error("Não foi possível remover. Fale com a organização.");
    const m = lerMinhas(); delete m[escolha.id]; gravarMinhas(m);
    await recarregar();
    toast(`${escolha.prato} removido da sua lista.`);
  } catch (e) {
    toast(e.message, "erro");
  } finally {
    ocupado = false;
    document.body.classList.remove("ocupado");
  }
}

// ---------- render ----------
function render() {
  const { categorias, itens, escolhas } = estado;
  const raiz = $("categorias");
  raiz.removeAttribute("aria-busy");

  const ativa = categoriaAtiva();

  // Abas = filtro. O número mostra as escolhas de cada categoria, mesmo das que não estão abertas.
  $("abas").replaceChildren(...categorias.map((c) => {
    const qtd = escolhas.filter((e) => e.categoria_id === c.id).length;
    const ehAtiva = c.id === ativa;
    return h("a", { class: `aba${ehAtiva ? " aba--ativa" : ""}`, href: `#${c.id}`, "data-cat": c.id,
        "aria-current": ehAtiva ? "page" : null },
      `${c.emoji ?? ""} ${c.nome}`, h("span", { class: "aba__qtd" }, String(qtd)));
  }));

  const cat = categorias.find((c) => c.id === ativa);
  raiz.replaceChildren(cat
    ? renderCategoria(cat, itens.filter((i) => i.categoria_id === cat.id),
        escolhas.filter((e) => e.categoria_id === cat.id))
    : h("p", { class: "carregando" }, "Nenhuma categoria cadastrada."));

  renderMinhas();

  const pessoas = new Set(escolhas.map((e) => e.pessoa.toLowerCase())).size;
  $("resumo").textContent = escolhas.length
    ? `${escolhas.length} ${escolhas.length === 1 ? "prato confirmado" : "pratos confirmados"} por ${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}.`
    : "Ninguém escolheu ainda. Seja o primeiro!";
}

function renderCategoria(cat, itens, escolhas) {
  const porItem = agrupar(escolhas, (e) => e.item_id); // item_id null = "outro prato"
  const outros = porItem.get(null) ?? [];

  const lista = h("ul", { class: "itens" }, itens.map((item) => {
    const quem = porItem.get(item.id) ?? [];
    const minha = quem.find(ehMinha);
    const chaveQtd = `${cat.id}:${item.id}`;
    const unidade = item.unidade ?? cat.unidade;
    const total = quem.reduce((s, e) => s + (e.quantidade ?? 1), 0);
    const botaoLevar = h("button", { class: "botao", type: "button",
      onclick: () => adicionar({ categoriaId: cat.id, itemId: item.id, chaveQtd: cat.pede_quantidade ? chaveQtd : null }) },
      "Eu levo");
    return h("li", { class: `item${quem.length ? " item--tem" : ""}${minha ? " item--meu" : ""}` },
      // bolinha de checklist do planner: vazia, check pastel (alguém leva) ou check azul (você leva)
      h("span", { class: "item__marca", "aria-hidden": "true" }, minha ? "✓" : quem.length ? "✓" : ""),
      h("div", { class: "item__info" },
        h("span", { class: "item__nome" }, item.nome,
          // Total somado: é o número que a organização precisa ("7 garrafas de 2L").
          cat.pede_quantidade && total > 0 && h("span", { class: "item__total" }, rotuloQtd(total, unidade))),
        quem.length
          ? h("span", { class: "item__quem" }, quem.map((e) => chipPessoa(e, cat.pede_quantidade)))
          : h("span", { class: "item__vazio" }, "Ainda ninguém")),
      minha
        ? h("button", { class: "botao botao--meu", type: "button", title: "Desistir deste prato",
            onclick: () => remover(minha) }, "✓ Você leva")
        : cat.pede_quantidade
          ? h("div", { class: "item__acoes" }, seletorQtd(chaveQtd, unidade, item.nome), botaoLevar)
          : botaoLevar);
  }));

  const outrosEl = outros.length
    ? h("div", { class: "outros" },
        h("h3", { class: "outros__titulo" }, "Outros pratos"),
        h("ul", { class: "outros__lista" }, outros.map((e) =>
          h("li", { class: `outro${ehMinha(e) ? " outro--meu" : ""}` },
            h("span", { class: "outro__prato" }, e.prato,
              cat.pede_quantidade && h("span", { class: "item__total" }, rotuloQtd(e.quantidade ?? 1, cat.unidade))),
            chipPessoa(e),
            ehMinha(e) && h("button", { class: "link-remover", type: "button",
              "aria-label": `Remover ${e.prato}`, onclick: () => remover(e) }, "remover")))))
    : null;

  const campo = h("input", { class: "campo campo--pequeno", type: "text", maxlength: "60",
    placeholder: `Outro prato (${exemploOutro(cat.id)})`, "aria-label": `Outro prato em ${cat.nome}` });
  const chaveOutro = `${cat.id}:outro`;
  const form = h("form", { class: `form-outro${cat.pede_quantidade ? " form-outro--qtd" : ""}`, onsubmit: async (ev) => {
      ev.preventDefault();
      const ok = await adicionar({ categoriaId: cat.id, prato: campo.value,
        chaveQtd: cat.pede_quantidade ? chaveOutro : null });
      if (ok) campo.value = "";
    } },
    campo,
    cat.pede_quantidade && seletorQtd(chaveOutro, cat.unidade, "outro"),
    h("button", { class: "botao botao--acento", type: "submit" }, "Adicionar"));

  return h("section", { class: "cartao categoria", id: `cat-${cat.id}`, "data-cat": cat.id },
    adesivo(ADESIVO_CATEGORIA[cat.id] ?? "estrela", "adesivo--categoria"),
    h("header", { class: "categoria__topo" },
      h("h2", { class: "categoria__titulo" },
        h("span", { class: "categoria__emoji", "aria-hidden": "true" }, cat.emoji ?? ""), cat.nome),
      h("span", { class: "categoria__qtd" },
        `${escolhas.length} ${escolhas.length === 1 ? "escolha" : "escolhas"}`)),
    lista, outrosEl, form);
}

function renderMinhas() {
  const minhas = estado.escolhas.filter(ehMinha);
  $("minhas").hidden = minhas.length === 0;
  const cats = Object.fromEntries(estado.categorias.map((c) => [c.id, c]));
  const itens = Object.fromEntries(estado.itens.map((i) => [i.id, i]));
  $("minhas-lista").replaceChildren(...minhas.map((e) => {
    const cat = cats[e.categoria_id];
    const qtd = cat?.pede_quantidade
      ? ` · ${rotuloQtd(e.quantidade ?? 1, itens[e.item_id]?.unidade ?? cat.unidade)}` : "";
    return h("li", { class: "minha" },
      h("span", {}, h("b", {}, e.prato), h("small", {}, `${qtd} · ${cat?.nome ?? ""}`)),
      h("button", { class: "link-remover", type: "button", onclick: () => remover(e) }, "desistir"));
  }));
}

const chipPessoa = (e, comQtd = false) => h("span", { class: `chip${ehMinha(e) ? " chip--eu" : ""}` },
  (ehMinha(e) ? "Você" : e.pessoa) + (comQtd ? ` · ${e.quantidade ?? 1}` : ""));

// "3" + "garrafa de 2L" -> "3 garrafas de 2L". Plural simples (só põe "s" na 1ª palavra):
// serve para garrafa, litro, caixa, unidade, fardo; não serviria para "pão" -> "pães".
function rotuloQtd(n, unidade) {
  if (!unidade) return `× ${n}`;
  return `${n} ${n === 1 ? unidade : unidade.replace(/^(\S+)/, "$1s")}`;
}

// Seletor "− 2 +". Atualiza só o número na tela (sem redesenhar a lista toda).
function seletorQtd(chave, _unidade, nomeItem) {
  const valor = () => qtdSel.get(chave) ?? 1;
  const saida = h("output", { class: "qtd__valor", "aria-live": "polite" }, String(valor()));
  const mudar = (delta) => {
    const novo = Math.min(QTD_MAX, Math.max(1, valor() + delta));
    qtdSel.set(chave, novo);
    saida.textContent = String(novo);
    menos.disabled = novo <= 1;
    mais.disabled = novo >= QTD_MAX;
  };
  const menos = h("button", { class: "qtd__btn", type: "button", "aria-label": `Diminuir quantidade de ${nomeItem}`,
    onclick: () => mudar(-1), disabled: valor() <= 1 }, "−");
  const mais = h("button", { class: "qtd__btn", type: "button", "aria-label": `Aumentar quantidade de ${nomeItem}`,
    onclick: () => mudar(+1), disabled: valor() >= QTD_MAX }, "+");
  return h("span", { class: "qtd", title: "Quantidade" }, menos, saida, mais);
}

const exemploOutro = (cat) => ({ salgados: "ex.: Bacalhoada", sobremesas: "ex.: Brigadeiro",
  frutas: "ex.: Kiwi", bebidas: "ex.: Água" }[cat] ?? "ex.: …");

// Mesmo que Map.groupBy, que ainda falta em iPhones com iOS antigo.
function agrupar(lista, chave) {
  const m = new Map();
  for (const x of lista) { const k = chave(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
  return m;
}

// ---------- toast ----------
let tToast;
function toast(msg, tipo = "ok") {
  const el = $("toast");
  el.textContent = msg;
  el.className = `toast toast--visivel toast--${tipo}`;
  clearTimeout(tToast);
  tToast = setTimeout(() => el.classList.remove("toast--visivel"), 3200);
}

iniciar();
