// Projeto Supabase onde ficam as contas, as memórias e os comentários (Project Settings > API).
// A chave pública (publishable ou anon) pode estar aqui: quem protege os dados são as regras do
// supabase-setup.sql. Nunca ponhas a service_role nem uma secret key neste ficheiro.
// Com url e key vazios, o site funciona na mesma, mas as contas ficam só no navegador.
window.CINELISTA_CFG = {
  url: "https://dghqiccogfkowjmugycl.supabase.co",
  key: "sb_publishable_Nys1M-xAoS6sNbzC2X6YjA_YXsrQr12",
  // Põe true depois de configurares um serviço de email no Supabase (Authentication > Emails > SMTP).
  // Só então aparece "Esqueci-me da palavra-passe", porque sem SMTP o email não chega às pessoas.
  passwordReset: false,
};
