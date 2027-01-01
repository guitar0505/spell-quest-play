// SPELL QUEST 서비스 워커 (Step H) — 셸 프리캐시 + Network-First + 오프라인 폴백.
// 설치 시 앱 셸·핵심 에셋(월드2 포함)을 프리캐시 → 오프라인에서도 흰 화면 없이 구동.
// 일반 요청: Network-First(정상 200만 캐시). 네비게이션 실패 시 캐시된 index.html 폴백.
// /audio/tts/ MP3(수백 개): 프리캐시 없이 Cache-First 런타임 캐싱.
//   · iOS Safari 206 Partial Content 크래시 방어: res.ok && status===200 일 때만 put.
const CACHE = 'spellquest-v58'; // 자물쇠 그림
// 들은 음성은 새 버전이 나와도 남겨 둔다. 음성을 다시 만들면 이 번호를 올릴 것
const VOICE = 'spellquest-voice-1';

// 앱 셸 + 심사용 오프라인 안정성 핵심 에셋(월드2 신규 포함). 실패해도 설치는 진행.
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './fonts/SpellwingSans-Regular.woff2',
  './fonts/SpellwingSans-Bold.woff2',
  './assets/logo_spellwing.png',
  './assets/bg_char_select.png',
  './assets/bg_world_select.png', // 시작 화면·오프닝
  './assets/opening_book.png',
  ...['story', 'read', 'write', 'listen', 'boss', 'title'].map((n) => `./audio/opening/op_${n}.mp3`),
  './assets/bg_world1_meadow.png',
  './assets/bg_world1_forest.png',
  './assets/bg_world1_gold.png',
  './assets/npc_wizard_elder.png',
  './assets/npc_shopkeeper.png',
  './assets/npc_tom.png',
  './assets/npc_mimi.png',
  './assets/npc_frog.png',
  './assets/npc_captain.png',
  './assets/npc_farmer.png',
  './assets/npc_grandpa.png',
  './assets/npc_poppy.png',
  './assets/npc_stone.png',
  './assets/prop_tablet.png',
  './assets/npc_lucas.png',
  './assets/npc_smith.png',
  './assets/npc_spring.png',
  './assets/prop_library.png',
  './assets/npc_armsmith.png',
  './assets/bg_world_2.png', // 월드2 배경
  './assets/npc_lumi.png',
  './assets/npc_pong.png',
  './assets/npc_bo.png',
  './assets/boss_crystal_mole.png',
  './assets/prop_cave_sign.png',
  './assets/prop_cave_note.png',
  './assets/bg_w2_lake.png',
  './assets/bg_w2_workshop.png',
  './assets/bg_w2_light.png',
  // 월드 3 · 모래 사막
  './assets/npc_nari.png',
  './assets/npc_miro.png',
  './assets/npc_duri.png',
  './assets/boss_storm_camel.png',
  './assets/prop_desert_sign.png',
  './assets/prop_desert_note.png',
  './assets/bg_w3_dune.png',
  './assets/bg_w3_market.png',
  './assets/bg_w3_tailor.png',
  './assets/bg_w3_palace.png',
  // 월드 4 · 파도 항구
  './assets/npc_mori.png',
  './assets/npc_danbi.png',
  './assets/npc_mumu.png',
  './assets/boss_wave_octopus.png',
  './assets/prop_harbor_sign.png',
  './assets/prop_harbor_note.png',
  './assets/bg_w4_dock.png',
  './assets/bg_w4_street.png',
  './assets/bg_w4_mapshop.png',
  './assets/bg_w4_lighthouse.png',
  // 월드 5 · 눈보라 설산
  './assets/npc_koko.png',
  './assets/npc_hari.png',
  './assets/npc_moka.png',
  './assets/boss_snow_yeti.png',
  './assets/prop_snow_sign.png',
  './assets/prop_snow_note.png',
  './assets/bg_w5_village.png',
  './assets/bg_w5_lake.png',
  './assets/bg_w5_teahouse.png',
  './assets/bg_w5_peak.png',
  // 월드 6 · 마법 숲
  './assets/npc_toto.png',
  './assets/npc_finn.png',
  './assets/npc_lala.png',
  './assets/boss_time_deer.png',
  './assets/prop_magic_sign.png',
  './assets/prop_magic_note.png',
  './assets/bg_w6_path.png',
  './assets/bg_w6_village.png',
  './assets/bg_w6_library.png',
  './assets/bg_w6_tower.png',
  // 월드 7 · 화산 성채
  './assets/npc_roro.png',
  './assets/npc_tam.png',
  './assets/npc_sasa.png',
  './assets/boss_volcano_dragon.png',
  './assets/prop_fire_sign.png',
  './assets/prop_fire_note.png',
  './assets/bg_w7_bridge.png',
  './assets/bg_w7_forge.png',
  './assets/bg_w7_spring.png',
  './assets/bg_w7_hall.png',
  // 월드 8 · 천공 왕국
  './assets/npc_bibi.png',
  './assets/npc_momo.png',
  './assets/npc_kai.png',
  './assets/boss_cloud_whale.png',
  './assets/prop_sky_sign.png',
  './assets/prop_sky_note.png',
  './assets/bg_w8_bridge.png',
  './assets/bg_w8_village.png',
  './assets/bg_w8_garden.png',
  './assets/bg_w8_palace.png',
  './assets/prop_item_chest.png',
  './assets/prop_item_box.png',
  './assets/prop_item_box_open.png',
  './assets/coin_gold.png',
  './assets/icon_lock.png',
  './assets/prop_portal_chain.png',
  // 몬스터(src/data/monsters.ts 와 같은 목록)
  ...[
    'dew_frog', 'dew_frog_pink', 'leaf_hedgehog', 'honey_bee',
    'acorn_beetle', 'purple_bat', 'purple_bat_sunset', 'moss_golem',
    'dew_frog_gold', 'moss_golem_gold',
    'crystal_slime', 'crystal_slime_pink', 'crystal_snail', 'crystal_bat',
    'crystal_bat_gold', 'crystal_lizard', 'crystal_golem', 'sand_cactus',
    'sand_cactus_sunset', 'sand_whirl', 'sand_scarab', 'sand_scarab_ruby',
    'sand_scorpion', 'sand_golem', 'wave_crab', 'wave_crab_blue',
    'wave_jelly', 'wave_fish', 'wave_fish_rose', 'wave_puffer',
    'wave_barrel', 'snow_ball', 'snow_ball_berry', 'snow_cloud',
    'snow_moth', 'snow_moth_violet', 'snow_mammoth', 'snow_golem',
    'magic_pinecone', 'magic_pinecone_plum', 'magic_wisp', 'magic_book',
    'magic_book_red', 'magic_clock', 'magic_golem',
    'fire_ember', 'fire_ember_blue', 'fire_lantern', 'fire_bird',
    'fire_bird_violet', 'fire_kettle', 'fire_golem',
    'sky_star', 'sky_star_violet', 'sky_feather', 'sky_kite',
    'sky_kite_blue', 'sky_drum', 'sky_golem',
  ].map((n) => `./assets/mob_${n}.png`),
];

// 서버가 Vary: Origin 을 붙이면 저장된 번들을 못 찾으므로 Vary 는 무시한다
const MATCH = { ignoreVary: true };
const cached = (r) => caches.match(r, MATCH);

// 빌드마다 이름이 바뀌는 JS/CSS 번들은 index.html 에서 찾아 저장
async function cacheBundle(c) {
  const html = await (await fetch('./index.html')).text();
  const urls = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => m[1]);
  await Promise.allSettled(urls.map((u) => c.add(u)));
}

// 서비스 워커가 켜지기 전에 페이지가 이미 받은 파일(이미지 등)을 뒤늦게 저장
self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'CACHE_URLS') return;
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.allSettled(
        e.data.urls
          .filter((u) => new URL(u).origin === self.location.origin && !u.includes('/audio/tts/'))
          .map(async (u) => (await c.match(u, MATCH)) || c.add(u)),
      ),
    ),
  );
});

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      // 개별 실패가 전체 설치를 막지 않도록 allSettled
      .then((c) => Promise.allSettled([...PRECACHE.map((u) => c.add(u)), cacheBundle(c)]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== VOICE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// 정상 200 응답만 캐시에 저장(206 Partial Content 예외 방어 포함)
function cacheable(res) {
  return res && res.ok && res.status === 200 && res.type !== 'opaqueredirect';
}

// 전체 응답에서 요청한 바이트 범위만 잘라 206 으로 돌려준다(사파리는 206 이 아니면 소리를 내지 않는다)
async function partOf(res, req) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // ── 네비게이션(문서): 오프라인 시 캐시된 index.html → 흰 화면 방지 ──
  if (req.mode === 'navigate') {
    e.respondWith(
      // no-cache: 브라우저가 들고 있던 옛 문서 대신 항상 서버의 새 버전을 확인
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((res) => {
          if (cacheable(res)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached(req).then((hit) => hit || cached('./index.html'))),
    );
    return;
  }

  // ── AI TTS MP3: Cache-First 런타임 캐싱 ──────────────────────────
  if (url.pathname.includes('/audio/tts/')) {
    e.respondWith(
      cached(req.url).then((hit) => {
        if (hit) return partOf(hit, req);
        // 오디오는 조각(Range)으로 요청해 206 이 오므로, 전체 파일을 받아 저장한 뒤 조각을 잘라 준다
        return fetch(req.url, { credentials: 'same-origin' }).then((res) => {
          if (!cacheable(res)) return res;
          const copy = res.clone();
          e.waitUntil(caches.open(VOICE).then((c) => c.put(req.url, copy)).catch(() => {}));
          return partOf(res, req);
        }); // 네트워크 실패 + 미캐시 → 그대로 실패(폴백은 앱이 처리)
      }),
    );
    return;
  }

  // ── 그 외: Network-First(오프라인 시 캐시 폴백) ─────────────────
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (cacheable(res)) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => cached(req)),
  );
});
