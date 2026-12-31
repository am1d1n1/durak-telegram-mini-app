// Discord Activity: авторизация, приглашения и статус «играет в…»
// Пересборка: npm run build:discord
import { DiscordSDK } from '@discord/embedded-app-sdk';

let sdk, sdkReady;
const step = async (name, promise, ms) => {
  let t;
  try {
    return await (ms ? Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error('нет ответа')), ms); })]) : promise);
  } catch (e) {
    throw new Error(name + ': ' + (e?.message || e?.code || e));
  } finally { clearTimeout(t); }
};

async function boot() {
  const { clientId, redirectUri } = await step('настройки сервера', fetch('/api/config').then(r => r.json()), 90000);
  if (!clientId) throw new Error('на сервере не задан DISCORD_CLIENT_ID');
  if (!sdk) { sdk = new DiscordSDK(clientId); sdkReady = sdk.ready(); }
  await step('связь с Discord', sdkReady, 20000);
  // без тайм-аута: пользователь может долго думать над окном разрешения
  const { code } = await step('разрешение', sdk.commands.authorize({
    client_id: clientId, response_type: 'code', state: '', prompt: 'none',
    redirect_uri: redirectUri, scope: ['identify'],
  }));
  const res = await step('запрос токена', fetch('/api/token', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }),
  }), 30000);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.session) throw new Error(`сервер отклонил вход (${res.status} ${data.error || ''})`);
  await step('подтверждение', sdk.commands.authenticate({ access_token: data.access_token }), 20000);

  return {
    session: data.session, name: data.name, photo: data.photo, instance: sdk.instanceId,
    voice: sdk.guildId && sdk.channelId ? `${sdk.guildId}:${sdk.channelId}` : '',
    invite: () => sdk.commands.openInviteDialog(),
    presence() {}, // статус требует scope rpc.activities.write, его не запрашиваем
  };
}
window.startDiscord(boot);
