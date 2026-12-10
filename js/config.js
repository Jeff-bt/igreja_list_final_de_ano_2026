// Configuração do site. Único arquivo que precisa ser editado para colocar no ar.
export const CONFIG = {
  // Supabase: Project Settings > API (ou "Connect"). Deixe vazio para rodar em MODO DEMO
  // (dados só no seu navegador, útil para ver o layout).
  // A chave anon/publishable é pública por design: a proteção está nas regras do sql/schema.sql.
  supabaseUrl: "https://bzsixmbzmydzfwzrbszf.supabase.co",
  supabaseAnonKey: "sb_publishable_hwhq-44xyRku08z5-r0Esg_zXPlLoA2",

  evento: {
    titulo: "Réveillon",           // linha grande, letra de pincel
    subtitulo: "lista de pratos",  // linha mostarda logo abaixo
    ano: 2027,                     // vai na pincelada mostarda
    // Texto livre; deixe "" para esconder. Ex.: "Quinta, 31/12 · 20h · Templo Sede"
    quando: "",
  },
};
