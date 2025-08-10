
// Johnny Dashboard - минимален Discord музикален бот
// Работи с discord-player v6 и YouTube екстрактора от @discord-player/extractor

import 'dotenv/config';
import express from 'express';
import { Client, GatewayIntentBits } from 'discord.js';
import { Player } from 'discord-player';
import { YouTubeExtractor, SpotifyExtractor, SoundCloudExtractor } from '@discord-player/extractor';

// ---- Healthcheck http сървър (за Railway/Render) ----
const app = express();
app.get('/', (_req, res) => res.send('Johnny up: ' + new Date().toISOString()));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`HTTP health on :${PORT}`));

// ---- Discord клиент + плейър ----
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const player = new Player(client);

client.once('ready', async () => {
  // Зареждаме екстракторите (YouTube е задължителен, другите са опционални)
  await player.extractors.loadDefault();
  await player.extractors.register(YouTubeExtractor, {});
  await player.extractors.register(SpotifyExtractor, {});
  await player.extractors.register(SoundCloudExtractor, {});
  console.log(`✅ Логнат като ${client.user.tag}`);
});

// Малко помощна функция - чисти YouTube линкове с плейлисти/параметри
function normalizeYouTube(urlOrQuery) {
  try {
    const u = new URL(urlOrQuery);
    const host = u.hostname.replace(/^www\./, '');
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      // Опитай да извадиш само видео id
      let id = u.searchParams.get('v');
      if (!id && host.includes('youtu.be')) id = u.pathname.split('/').filter(Boolean).pop();
      if (id) return `https://www.youtube.com/watch?v=${id}`;
    }
    return urlOrQuery; // не пипаме ако не е ютюб
  } catch {
    return urlOrQuery;
  }
}

// Прости текстови команди с префикс !
client.on('messageCreate', async (message) => {
  if (!message.guild || message.author.bot) return;
  const args = message.content.trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();

  if (command === '!play') {
    const vc = message.member?.voice?.channel;
    if (!vc) return message.reply('Влез първо в гласов канал 🙂');
    const original = args.join(' ');
    if (!original) return message.reply('Дай име на песен или линк!');

    const query = normalizeYouTube(original);
    try {
      const res = await player.play(vc, query, { requestedBy: message.author });
      return message.reply(`▶️ Пускам: **${res.track.title}**`);
    } catch (e1) {
      // fallback – търсене
      try {
        const res = await player.play(vc, `ytsearch:${original}`, { requestedBy: message.author });
        return message.reply(`▶️ Пускам: **${res.track.title}**`);
      } catch (e2) {
        console.error('PLAY ERROR (both attempts):', e1?.message || e1, '|', e2?.message || e2);
        return message.reply('Не успях да пусна това 🙈 Дай чист YouTube линк (без &list=...) или друго име.');
      }
    }
  }

  if (command === '!skip') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue || !queue.currentTrack) return message.reply('Няма какво да прескоча.');
    queue.node.skip();
    return message.reply('⏭️ Прескочих.');
  }

  if (command === '!pause') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue) return message.reply('Няма опашка.');
    queue.node.setPaused(true);
    return message.reply('⏸️ Пауза.');
  }

  if (command === '!resume') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue) return message.reply('Няма опашка.');
    queue.node.setPaused(false);
    return message.reply('▶️ Продължих.');
  }

  if (command === '!stop') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue) return message.reply('Няма опашка.');
    queue.delete();
    return message.reply('⏹️ Спрях и излязох.');
  }

  if (command === '!queue') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue) return message.reply('Опашката е празна.');
    const list = [queue.currentTrack, ...queue.tracks.toArray()].slice(0, 10)
      .map((t, i) => `${i === 0 ? '▶️' : `${i}.`} ${t.title}`).join('\n');
    return message.reply(`**Опашка:**\n${list}`);
  }
});

// Логове за безопасност
player.events.on('error', (_, err) => console.error('Player error:', err));
process.on('unhandledRejection', e => console.error('UnhandledRejection:', e));
process.on('uncaughtException', e => console.error('UncaughtException:', e));

// Старт
const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ Липсва DISCORD_TOKEN в средата (.env / Railway env vars)');
  process.exit(1);
}
client.login(token);
