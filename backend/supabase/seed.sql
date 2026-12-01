-- BeatVault — демо-данные каталога (выполнить ПОСЛЕ schema.sql)
insert into public.items (section, title, tags, size, hot) values
-- Плагины
('plugins','Saturator X','{trap,warm,vocal}','84 MB',true),
('plugins','Tape Warmth','{warm,lofi}','62 MB',true),
('plugins','Glue Comp','{drums,loud}','47 MB',false),
('plugins','Air EQ','{vocal,synth}','38 MB',false),
('plugins','Vocal Rider','{vocal,pop}','29 MB',false),
('plugins','Limiter Pro','{loud,master}','55 MB',true),
-- Драм-киты
('kits','Trap Essentials','{trap,808,drums}','142 MB',true),
('kits','Boom Bap Kit','{boom bap,drums}','120 MB',false),
('kits','Drill Pack','{drill,808}','96 MB',true),
('kits','LoFi Drums','{lofi,warm}','88 MB',false),
('kits','Hardwave Kit','{hard,bass}','110 MB',false),
-- Сэмплы
('samples','Dark Piano Loops','{dark,piano}','210 MB',true),
('samples','Vocal Chops','{vocal,trap}','340 MB',true),
('samples','808 One-Shots','{808,bass}','76 MB',false),
('samples','Guitar Plucks','{guitar,dark}','150 MB',false),
('samples','Vinyl Crackle','{lofi,warm}','18 MB',false),
-- MIDI
('midi','Piano Chords','{piano,dark}','2 MB',true),
('midi','Trap Melodies','{trap,melody}','3 MB',false),
('midi','Drill Basses','{drill,bass}','1 MB',false),
('midi','Chord Progressions','{piano,progressions}','2 MB',false),
-- Пресеты
('presets','Vocal Trap','{vocal,trap}','1 MB',true),
('presets','Master Loud','{loud,master}','1 MB',false),
('presets','Master Warm','{warm,master}','1 MB',false),
('presets','Bass Growl','{bass,synth}','1 MB',false),
-- Проекты
('projects','Beat Template','{trap,template}','24 MB',false),
('projects','Mix Template','{master,template}','31 MB',false),
('projects','Vocal Chain Project','{vocal,preset}','18 MB',false),
-- Темы / Банки / Коннекты
('themes','Neon Studio','{ui,theme}','4 MB',false),
('banks','Sound Bank Vol.1','{bank,samples}','1.2 GB',false),
('connects','Artist Connect','{connect,collab}','—',false),
('connects','Producer Connect','{connect,collab}','—',false)
ON CONFLICT DO NOTHING;

-- Подарочный код: +50 AI-кредитов, 100 активаций
insert into public.gift_codes (code, credits, uses_left, active) values ('VAULT2026', 50, 100, true)
on conflict (code) do nothing;
