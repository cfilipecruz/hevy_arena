import {html} from 'hono/html'

type Contact = {PRIVACY_CONTROLLER?:string, PRIVACY_EMAIL?:string, PRIVACY_TRANSFERS?:string, PRIVACY_TRANSFERS_PT?:string}

export function notice(pt:boolean, config:Contact = {}){
  const email=config.PRIVACY_EMAIL
  const ready=config.PRIVACY_CONTROLLER && email && /^[^\s@:?]+@[^\s@:?]+\.[^\s@:?]+$/.test(email)
    && config.PRIVACY_TRANSFERS && config.PRIVACY_TRANSFERS_PT
  const choose=(en:string,portuguese:string)=>pt?portuguese:en
  const title=choose('Privacy in Hevy Arena','Privacidade na Hevy Arena')
  return html`<!doctype html><html lang="${pt?'pt-PT':'en'}"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <style>body{margin:2rem auto;padding:0 1rem;max-width:65ch;background:#10131a;color:#fff;font:1.125rem/1.6 system-ui;overflow-wrap:anywhere}a{color:#99edff;padding:.4rem 0}h1,h2{line-height:1.2}a:focus-visible{outline:3px solid gold}</style></head>
    <body><main><nav><a href="/privacy" lang="en">English</a> · <a href="/privacy/pt-PT" lang="pt-PT">Português</a></nav>
    <h1>${title}</h1>
    ${ready?html`<p>${choose('Controller and rights contact','Responsável pelo tratamento e contacto para exercer direitos')}: ${config.PRIVACY_CONTROLLER} · <a href="mailto:${email}">${email}</a></p><p>${pt?config.PRIVACY_TRANSFERS_PT:config.PRIVACY_TRANSFERS}</p>`
      :html`<strong>${choose('Review draft. Controller, rights contact and transfer safeguards await confirmation. Invitations are restricted.','Versão para revisão. Falta confirmar o responsável, o contacto para exercer direitos e as garantias de transferência. Os convites são restritos.')}</strong>`}
    ${pt?html`
    <h2>O que escolhes</h2>
    <p>A Arena é independente do Hevy. Podes usar a demonstração sem ligar uma conta. A base proposta é o teu consentimento, incluindo consentimento explícito antes de tratar dados que revelem saúde. Podes recusar ou retirar o consentimento sem afetar o tratamento anterior. Sem autorização não há sincronização. Guardar o progresso exige consentimento separado e continua desativado no piloto.</p>
    <h2>Dados e finalidade</h2>
    <p>Ao ligares a conta, usamos um cookie de sessão necessário e lemos os teus treinos e alterações via Hevy para mostrar a contagem e o estado da sincronização. Guardamos identificadores transformados em resumos digitais, datas, cursores de sincronização e credenciais cifradas. Conservamos temporariamente o identificador cifrado de um treino comunicado pelo Hevy. Não guardamos respostas completas, títulos, notas ou fotografias.</p>
    <p>Se autorizado, o perfil privado usará datas e critérios de participação para calcular personalidade, XP, prémios e cartões. Guardará fuso horário, escolhas, reações, planos, desafios, resultados, itens e última visita. As correções podem alterar resultados. Uma pausa nos treinos não apaga a conta nem causa perda permanente de XP. Estas estimativas lúdicas não têm efeitos jurídicos nem servem para decisões clínicas.</p>
    <h2>Conservação e eliminação</h2>
    <p>A sessão dura até 24 horas. O objetivo é eliminar a ligação e os dados associados nas 24 horas seguintes à expiração. Sair remove a ligação e mantém o progresso opcional. Propomos apagá-lo após 12 meses sem consultar ou guardar o perfil com autenticação, para permitir o regresso após uma pausa prolongada. A eliminação automática está desativada.</p>
    <p>Apaga o progresso ou desliga e apaga os dados na Arena. Se já saíste, volta a ligar a mesma conta. A revogação detetada durante a ligação apaga o progresso. Após saíres, revogar apenas no Hevy pode passar despercebido. Revoga também no Hevy. Para pedir ajuda contacta o responsável assim que estiver identificado. Propomos acusar a receção em dois dias úteis e concluir o apagamento em sete dias após a verificação. O apagamento assistido exige confirmação segura da titularidade e da tua intenção. Este procedimento aguarda validação. Nunca envies palavras-passe, códigos de acesso ou treinos.</p>
    <p>Se ativares a caixa de entrada independente, usamos um cookie próprio, pseudónimo, identificador aleatório, convites, contactos, bloqueios e objetivos para gerir o grupo. A identidade expira em 30 dias e a limpeza ocorre depois. Os participantes veem os dados que partilhas no grupo. Os códigos manuais ficam no navegador.</p>
    <h2>Destinatários e direitos</h2>
    <p>A Cloudflare aloja a aplicação e a base D1. A recuperação no plano Free abrange sete dias. Antes de reabrir o serviço após uma recuperação é necessário reaplicar as eliminações. As preferências locais e os cartões transferidos ficam no dispositivo até os apagares. Não partilhamos treinos com amigos, anunciantes ou serviços de IA.</p>
    <p>Podes pedir acesso, retificação, apagamento, limitação, portabilidade ou oposição quando aplicável e apresentar reclamação à autoridade de controlo, incluindo a CNPD em Portugal.</p>`:html`
    <h2>Your choices</h2>
    <p>Arena is independent of Hevy. You can try the demo without connecting. The proposed basis is your consent, including explicit consent before processing information revealing health. You may refuse or withdraw without affecting prior processing. Sync requires authorization. Saving progress needs separate consent and remains disabled in the pilot.</p>
    <h2>Data and purpose</h2>
    <p>When you connect, we use an essential session cookie and read your workouts and changes from Hevy to show the count and sync status. We store hashed identifiers, timestamps, sync cursors and encrypted credentials. We temporarily keep an encrypted workout ID from a Hevy notification. We do not store full responses, titles, notes or photos.</p>
    <p>If authorized, private profiles will use dates and eligibility to calculate personality, XP, awards and cards. They will store your time zone, choices, reactions, plans, challenges, results, items and last visit. Corrections can change results. Training breaks never delete your account or permanently reduce XP. These playful estimates have no legal effect or clinical purpose.</p>
    <h2>Retention and deletion</h2>
    <p>Sessions last up to 24 hours. We aim to remove the connection and associated records within 24 hours of expiry. Signing out clears the connection and keeps optional progress. To allow a return after extended breaks we propose deleting saved profiles after 12 months without an authenticated profile view or save. Automatic profile deletion is disabled.</p>
    <p>Erase progress or disconnect and erase data in Arena. If signed out, reconnect the same account. Detected revocation while connected erases progress. After sign-out we may miss revocation in Hevy. Revoke separately in Hevy too. For assistance contact the controller when listed. We propose acknowledging requests within two business days and completing verified erasure within seven days. For assisted erasure we require reliable proof of ownership and deletion intent. The assisted route awaits verification. Never send passwords, access codes or workouts.</p>
    <p>If you enable the separate inbox we use its own cookie, alias, random identifier, invites, contacts, blocks and goals to manage the group. The identity expires after 30 days with cleanup afterwards. Participants see what you share with the group. Manual codes stay in your browser.</p>
    <h2>Recipients and rights</h2>
    <p>Cloudflare hosts the app and D1 database. Free plan recovery covers seven days. Deletions must be reapplied before reopening after recovery. Local preferences and downloaded cards stay on your device until you remove them. We do not share workouts with friends, advertisers or AI services.</p>
    <p>You may request access, correction, erasure, restriction, portability or objection where applicable and complain to your supervisory authority, including Portugal’s CNPD.</p>`}
    <a href="/">Hevy Arena</a></main></body></html>`
}
