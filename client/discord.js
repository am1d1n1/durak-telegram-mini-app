// Discord Activity: авторизация, приглашения и статус «играет в…»
// Пересборка: npm run build:discord
import { DiscordSDK } from '@discord/embedded-app-sdk';

async function boot() {
  const { clientId } = await (await fetch('/api/config')).json();
  if (!clientId) throw new Error('На сервере не задан DISCORD_CLIENT_ID');
  const sdk = new DiscordSDK(clientId);
  await sdk.ready();
  const { code } = await sdk.commands.authorize({
    client_id: clientId, response_type: 'code', state: '', prompt: 'none',
    // Profile data is enough to join the table. Activity presence is optional
    // and must not prevent Discord profile authorization.
    scope: ['identify'],
  });
  const res = await fetch('/api/token', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }),
  });
  if (!res.ok) throw new Error('Сервер не смог проверить вход (' + res.status + '). Проверь Client Secret');
  const { access_token, session, name } = await res.json();
  await sdk.commands.authenticate({ access_token });

  let last = '', timer = null, pending = null;
  return {
    session, name, instance: sdk.instanceId,
    voice: sdk.guildId && sdk.channelId ? `${sdk.guildId}:${sdk.channelId}` : '',
    invite: () => sdk.commands.openInviteDialog(),
    presence(details, state) {
      const next = details + '|' + state;
      if (next === last) return;
      last = next; pending = { details, state };
      if (timer) return; // Discord ограничивает частоту обновлений
      timer = setTimeout(() => {
        timer = null;
        sdk.commands.setActivity({ activity: { type: 0, ...pending } }).catch(() => {});
      }, 4000);
    },
  };
}
window.startDiscord(boot());
