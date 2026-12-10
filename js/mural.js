// Decoração temática (colagem cristã). Puramente visual: aria-hidden e sem cliques.
//
// 1) SPRITE: cada figura é um <symbol> desenhado UMA vez; o resto da página reutiliza com
//    <svg><use href="#f-pao"/></svg>. Cores fixas onde a figura tem cor própria (pão, trigo);
//    nas demais, "currentColor" = a cor do CSS (classes .c-tinta, .c-oliva, .c-mostarda).
// 2) MURAL: camada atrás do conteúdo com figuras e frases nas laterais da coluna central.

const SPRITE = `
<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">
  <symbol id="f-cruz" viewBox="0 0 40 64">
    <path d="M20 4v56M7 19h26" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
  </symbol>
  <symbol id="f-peixe" viewBox="0 0 64 32">
    <path d="M4 16C14 3 34 3 46 16 34 29 14 29 4 16Zm42 0 12-10m-12 10 12 10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </symbol>
  <symbol id="f-biblia" viewBox="0 0 64 50">
    <g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 10C24 4 12 4 4 7v34c8-3 20-3 28 3 8-6 20-6 28-3V7c-8-3-20-3-28 3Z" fill="#FBF8F2"/>
      <path d="M32 10v34"/>
      <path d="M10 15c5-1.5 11-1.5 16 1M10 22c5-1.5 11-1.5 16 1M10 29c5-1.5 11-1.5 16 1M38 16c5-2.5 11-2.5 16-1M38 23c5-2.5 11-2.5 16-1M38 30c5-2.5 11-2.5 16-1" stroke-width="1.6"/>
    </g>
    <path d="M45 8v19l3-3 3 3V7Z" fill="#D1A84B"/>
  </symbol>
  <symbol id="f-calice" viewBox="0 0 48 60">
    <path d="M11 12h26c-1 9-6 15-13 15s-12-6-13-15Z" fill="currentColor" opacity=".22"/>
    <g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M8 6h32c0 16-7 24-16 24S8 22 8 6Z"/><path d="M24 30v18M14 55h20M17 51c2-1.5 12-1.5 14 0"/>
    </g>
  </symbol>
  <symbol id="f-pao" viewBox="0 0 72 44">
    <path d="M6 34C4 20 18 8 36 8s32 12 30 26c-1 4-4 6-8 6H14c-4 0-7-2-8-6Z" fill="#DCC9A6" stroke="#2A2724" stroke-width="2.5"/>
    <path d="M22 16l-5 9M36 13l-5 10M50 16l-5 9" fill="none" stroke="#2A2724" stroke-width="2.5" stroke-linecap="round"/>
  </symbol>
  <symbol id="f-pomba" viewBox="0 0 64 48">
    <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 32c9 2 15-1 21-6l7-7c4-4 10-5 14-2l6 4-6 1c-2 9-9 15-19 17-6 1-11 0-15-2l-6 6 1-9Z" fill="#FBF8F2"/>
      <path d="M27 24C24 13 29 4 40 2c-2 7-1 13 3 18"/>
      <path d="M52 20l8-2"/>
      <path d="M44 38c4 2 9 2 13 0M50 34c3 2 6 6 6 9" stroke="#66714F"/>
    </g>
    <circle cx="45" cy="19" r="1.4" fill="currentColor"/>
  </symbol>
  <symbol id="f-ancora" viewBox="0 0 56 64">
    <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="28" cy="8" r="5"/>
      <path d="M28 13v46M16 22h24M8 40c0 11 9 19 20 19s20-8 20-19M8 40l-4 5M8 40l6 2M48 40l4 5M48 40l-6 2"/>
    </g>
  </symbol>
  <symbol id="f-estrela" viewBox="0 0 24 24">
    <path d="M12 2c.6 5.2 2.8 7.4 8 8-5.2.6-7.4 2.8-8 8-.6-5.2-2.8-7.4-8-8 5.2-.6 7.4-2.8 8-8Z" fill="currentColor"/>
  </symbol>
  <symbol id="f-belem" viewBox="0 0 24 40">
    <path d="M12 0c.8 6 2.2 8.2 7 9.4-4.8 1.2-6.2 3.4-7 30.6-.8-27.2-2.2-29.4-7-30.6 4.8-1.2 6.2-3.4 7-9.4Z" fill="currentColor"/>
  </symbol>
  <symbol id="f-coracao" viewBox="0 0 24 22">
    <path d="M12 21S1.5 14 1.5 7.2A5 5 0 0 1 12 5a5 5 0 0 1 10.5 2.2C22.5 14 12 21 12 21Z" fill="currentColor"/>
  </symbol>
  <symbol id="f-monte" viewBox="0 0 90 58">
    <path d="M0 58c10-16 28-26 45-26s35 10 45 26Z" fill="#8C7A5B" opacity=".55"/>
    <g fill="none" stroke="currentColor" stroke-linecap="round">
      <path d="M45 4v34M37 14h16" stroke-width="3.6"/>
      <path d="M24 20v22M18 27h12M66 20v22M60 27h12" stroke-width="2.6"/>
    </g>
  </symbol>
  <symbol id="f-oliveira" viewBox="0 0 72 40">
    <path d="M4 36C20 29 40 19 68 6" fill="none" stroke="#4D5739" stroke-width="2" stroke-linecap="round"/>
    <g fill="currentColor">
      <ellipse cx="16" cy="27" rx="7" ry="2.6" transform="rotate(-55 16 27)"/>
      <ellipse cx="20" cy="34" rx="7" ry="2.6" transform="rotate(25 20 34)"/>
      <ellipse cx="30" cy="20" rx="7" ry="2.6" transform="rotate(-55 30 20)"/>
      <ellipse cx="34" cy="27" rx="7" ry="2.6" transform="rotate(25 34 27)"/>
      <ellipse cx="44" cy="13" rx="7" ry="2.6" transform="rotate(-55 44 13)"/>
      <ellipse cx="48" cy="21" rx="7" ry="2.6" transform="rotate(25 48 21)"/>
      <ellipse cx="62" cy="11" rx="7" ry="2.6" transform="rotate(-10 62 11)"/>
    </g>
  </symbol>
  <symbol id="f-trigo" viewBox="0 0 40 80">
    <path d="M20 78V14" fill="none" stroke="#8C6A1C" stroke-width="2.2" stroke-linecap="round"/>
    <g fill="#D1A84B">
      <ellipse cx="14" cy="22" rx="4" ry="8" transform="rotate(-30 14 22)"/>
      <ellipse cx="26" cy="22" rx="4" ry="8" transform="rotate(30 26 22)"/>
      <ellipse cx="14" cy="36" rx="4" ry="8" transform="rotate(-30 14 36)"/>
      <ellipse cx="26" cy="36" rx="4" ry="8" transform="rotate(30 26 36)"/>
      <ellipse cx="14" cy="50" rx="4" ry="8" transform="rotate(-30 14 50)"/>
      <ellipse cx="26" cy="50" rx="4" ry="8" transform="rotate(30 26 50)"/>
      <ellipse cx="20" cy="10" rx="3.5" ry="7"/>
    </g>
  </symbol>
  <symbol id="f-vela" viewBox="0 0 30 62">
    <path d="M15 4c5 6 6 10 0 16-6-6-5-10 0-16Z" fill="#D1A84B"/>
    <g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M15 20v5"/><rect x="8" y="25" width="14" height="33" rx="2" fill="#FBF8F2"/>
    </g>
  </symbol>
  <symbol id="f-uva" viewBox="0 0 48 58">
    <path d="M24 16c0-6 3-10 8-12" fill="none" stroke="#4D5739" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M26 12c6-6 14-6 18-2-5 5-12 6-18 2Z" fill="#8A9479"/>
    <g fill="currentColor">
      <circle cx="14" cy="22" r="5.5"/><circle cx="25" cy="22" r="5.5"/><circle cx="36" cy="22" r="5.5"/>
      <circle cx="19" cy="32" r="5.5"/><circle cx="31" cy="32" r="5.5"/>
      <circle cx="25" cy="42" r="5.5"/><circle cx="20" cy="51" r="4.5" opacity=".9"/>
    </g>
  </symbol>
  <symbol id="f-coroa" viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="23" fill="#66714F"/>
    <path d="M12 31 10 17l8 7 6-10 6 10 8-7-2 14Z" fill="none" stroke="#FBF8F2" stroke-width="2.2" stroke-linejoin="round"/>
  </symbol>
  <symbol id="f-brilho" viewBox="0 0 60 28">
    <path d="M30 2v16M12 8l7 12M48 8l-7 12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </symbol>
</svg>`;

// Posições do mural. lado: "e" (esquerda) ou "d" (direita) da coluna central.
// top: % da altura da página; x: distância da borda da coluna; w: largura; rot: giro.
// No celular não há lateral: o mural some (CSS) e quem decora são os adesivos dos cartões.
const MURAL = [
  // ---- esquerda
  { fig: "biblia",   lado: "e", top: 3,  x: 40,  w: 78, rot: -8,  cor: "tinta" },
  { frase: "Só pela graça", estilo: "pincel", lado: "e", top: 12, x: 30, rot: -4 },
  { fig: "belem",    lado: "e", top: 19, x: 170, w: 48, rot: 6,   cor: "mostarda" },
  { mancha: "mostarda", lado: "e", top: 25, x: 20, w: 150, rot: -6 },
  { fig: "pao",      lado: "e", top: 25, x: 50,  w: 88, rot: 6 },
  { fig: "vela",     lado: "e", top: 34, x: 150, w: 64, rot: -4,  cor: "tinta" },
  { frase: "Comunhão", estilo: "kraft", lado: "e", top: 41, x: 40, rot: 3 },
  { grade: true,     lado: "e", top: 47, x: 120, w: 110, rot: 4 },
  { fig: "oliveira", lado: "e", top: 49, x: 30,  w: 100, rot: -18, cor: "oliva" },
  { fig: "coracao",  lado: "e", top: 57, x: 180, w: 26, rot: -10, cor: "mostarda" },
  { fig: "ancora",   lado: "e", top: 62, x: 70,  w: 54, rot: 8,   cor: "tinta" },
  { frase: "Deus é fiel", estilo: "pincel", lado: "e", top: 71, x: 110, rot: -3 },
  { fig: "coroa",    lado: "e", top: 77, x: 40,  w: 56, rot: -6 },
  { fig: "monte",    lado: "e", top: 85, x: 70,  w: 120, rot: 0,  cor: "tinta" },
  { fig: "estrela",  lado: "e", top: 94, x: 170, w: 22, rot: 0,   cor: "mostarda" },
  // ---- direita
  { fig: "pomba",    lado: "d", top: 3,  x: 60,  w: 80, rot: -6,  cor: "tinta" },
  { fig: "estrela",  lado: "d", top: 10, x: 190, w: 22, rot: 0,   cor: "mostarda" },
  { mancha: "kraft", lado: "d", top: 15, x: 60, w: 130, rot: 5 },
  { fig: "calice",   lado: "d", top: 15, x: 100, w: 52, rot: 4,   cor: "tinta" },
  { frase: "Soli Deo Gloria", estilo: "kraft", lado: "d", top: 23, x: 40, rot: 4 },
  { fig: "trigo",    lado: "d", top: 30, x: 180, w: 34, rot: 12 },
  { fig: "peixe",    lado: "d", top: 37, x: 50,  w: 70, rot: -4,  cor: "tinta" },
  { fig: "coracao",  lado: "d", top: 45, x: 150, w: 30, rot: 8,   cor: "mostarda" },
  { frase: "Gratidão", estilo: "pincel", lado: "d", top: 51, x: 60, rot: 3 },
  { pontos: true,    lado: "d", top: 57, x: 170, w: 60, rot: -8 },
  { fig: "uva",      lado: "d", top: 59, x: 40,  w: 50, rot: -6,  cor: "oliva" },
  { fig: "brilho",   lado: "d", top: 65.5, x: 155, w: 50, rot: 0, cor: "mostarda" },
  { fig: "cruz",     lado: "d", top: 67, x: 158, w: 48, rot: 4,   cor: "tinta" },
  { fig: "oliveira", lado: "d", top: 76, x: 50,  w: 90, rot: 20,  cor: "oliva" },
  { fig: "belem",    lado: "d", top: 86, x: 120, w: 50, rot: -6,  cor: "mostarda" },
  { frase: "Deus é bom", estilo: "kraft", lado: "d", top: 93, x: 40, rot: -3 },
];

function estilo(o) {
  return `--top:${o.top}%;--x:${o.x}px;--w:${o.w ?? 0}px;--rot:${o.rot ?? 0}deg`;
}

// Injeta o catálogo de figuras (uma vez). Usado pelo site e pela página que gera a imagem de compartilhamento.
export function injetarSprite() {
  if (document.getElementById("f-cruz")) return;
  document.body.insertAdjacentHTML("afterbegin", SPRITE);   // texto fixo nosso, sem dado de usuário
}

export function montarMural() {
  injetarSprite();

  const mural = document.createElement("div");
  mural.className = "mural";
  mural.setAttribute("aria-hidden", "true");
  mural.innerHTML = MURAL.map((o) => {
    const attrs = `data-lado="${o.lado}" style="${estilo(o)}"`;
    if (o.fig) return `<svg class="fig c-${o.cor ?? "tinta"}" ${attrs}><use href="#f-${o.fig}"/></svg>`;
    if (o.frase) return `<span class="frase frase--${o.estilo}" ${attrs}>${o.frase}</span>`;
    if (o.mancha) return `<span class="mancha mancha--${o.mancha}" ${attrs}></span>`;
    if (o.grade) return `<span class="grade" ${attrs}></span>`;
    if (o.pontos) return `<span class="pontos" ${attrs}></span>`;
    return "";
  }).join("");
  document.body.prepend(mural);
}

// Adesivo de uma figura (para cartões). Devolve um elemento pronto.
export function adesivo(fig, classe = "") {
  const span = document.createElement("span");
  span.className = `adesivo ${classe}`.trim();
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg><use href="#f-${fig}"/></svg>`;   // fig vem do nosso mapa, nunca do usuário
  return span;
}
