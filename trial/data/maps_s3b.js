// 3섹션 맵(2): 사격장, 군사기지 지상동, 옛 연구동
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, P = RW.S3Maps.P;
  const carve = (b, list, t) => { for (const [x, y, w, h] of list) b.rect(x, y, w, h, t); };
  M.define('s3_range', { name: '사격장', w: 20, h: 16, music: 'base', dark: .82, noAcid: true, noSave: true, onEnter: 's3_range_enter', build(b) {
    b.fill('base_wall'); b.rect(2, 3, 16, 11, 'base_floor'); b.rect(9, 14, 2, 2, 'base_floor'); RW.S3Maps.walls(b, 'base'); b.spawn('start', 9.5, 11, 1); b.ent('gate', 10, 14.6, { gw: 64, gh: 20, openIf: 's3_three_done', art: 'gate_iron' }); b.exit(9, 15.2, 2, .8, 's3_base', 'range'); b.light(10, 8, 40, '#8899aa'); look(b, 14, 3.4, 'look_s3_mirror', { r: 8 }); b.prop('target_board', 5, 4.2); b.prop('target_board', 15.6, 4.2); b.prop('sandbags', 4, 13.6);
  } });

  M.define('s3_base', { name: '비밀 군사기지', w: 58, h: 42, music: 'base', dark: .3, onEnter: 's3_base_enter', update: (w, dt) => RW.Stealth.update(w, dt), build(b, f) {
    b.fill('base_wall');
    carve(b, [[4, 31, 20, 6], [4, 20, 15, 8], [10, 28, 3, 3], [24, 33, 4, 3], [28, 30, 13, 7], [33, 27, 3, 3], [22, 16, 18, 11], [19, 23, 3, 3], [40, 20, 6, 4], [46, 6, 8, 32], [53, 2, 4, 5]], 'base_floor');
    carve(b, [[17, 1, 26, 13], [28, 14, 4, 2], [43, 7, 3, 3]], 'base_ground'); b.rect(24, 18, 14, 7, 'base_ground'); b.rect(6, 37, 3, 2, 'base_floor'); b.rect(47, 38, 4, 3, 'base_floor'); b.rect(15, 6, 2, 3, 'base_ground');
    // 숨을 기둥
    for (const [x, y, w, h] of [[9, 33, 2, 2], [16, 32, 2, 2], [16, 35, 2, 1], [8, 23, 3, 2], [14, 24, 2, 2], [28, 19, 2, 2], [33, 22, 2, 2], [48, 13, 2, 2], [50, 24, 2, 2]]) b.rect(x, y, w, h, 'base_wall'); RW.S3Maps.walls(b, 'base');
    b.spawn('range', 7, 36.4, 1); b.exit(6, 38.2, 3, .8, 's3_range', 'start', { if: 's3_three_done' }); b.spawn('gate', 54.6, 4.4, 0); b.exit(53, 2, 4, .8, 's3_jungle', 'gate'); b.spawn('under', 48.6, 38, 1); b.ent('fuel_fixture', 48.6, 40, { detail: 'lift' }); b.exit(47, 40.2, 4, .8, 's3_under', 'base', { if: 'has_hook', deny: 's3_need_tools' });
    b.robot('sentry', 21, 34, { many: true, path: [[13, 34], [22, 34.6]] }); b.robot('sentry', 12, 25.6, { many: true, path: [[12, 26.7], [17.2, 26.7], [17.2, 22.8], [12, 22.8]] }); b.robot('sentry', 26, 21, { many: true, path: [[24, 25.6], [37, 25.6], [37, 17.4], [24, 17.4]] }); b.robot('sentry', 37, 32, { many: true, face0: Math.PI }); b.robot('searchlight', 31.4, 17.6, { many: true, a0: 1, a1: 2.7 });
    b.ent('look', 39.4, 31.6, { r: 12, label: '압수품 선반', script: 's3_toolbox', when: '!toolbox_back' }); b.prop('shelf_seized', 39.4, 31); b.prop('locker', 29.6, 31.4); b.prop('crate_mil', 30.4, 36.6); b.prop('barrel', 40, 36.4);
    b.ent('gate', 34.5, 29.4, { name: 'store', gw: 96, gh: 20, openIf: 'toolbox_back', art: 'gate_iron' }); b.ent('gate', 30, 15.8, { name: 'yard', gw: 128, gh: 20, openIf: G => G.flags.s3_power, art: 'base_gate' });
    // 막사
    b.prop('bunk', 5.4, 22.6); b.prop('bunk', 8.4, 21.8); b.prop('bunk', 12, 21.8); b.ent('s3_radio_detail', 18.35, 21.05, { detail: 'paper' }); look(b, 18.35, 21.4, null, { label: '도착한 전문', r: 8, script: 's3_telegram' }); b.prop(f.soldiers_reported ? 'radio_rack_on' : 'radio_rack', 17.6, 21); b.ent('s3_radio_detail', 17.6, 21.2, { detail: 'power' }); look(b, 17.6, 21.2, null, { r: 10, label: '통신기', script: 's3_radio', when: 'toolbox_back' });
    // 제네르의 마당
    b.prop('sandbags', 21, 4.4); b.prop('sandbags', 39, 4.4); b.prop('sandbags', 21, 12); b.prop('sandbags', 39, 12); look(b, 30, 2.4, 'look_s3_frame', { r: 14 }); b.prop(f.repaired_jener ? 'desk_command_up' : 'desk_command', 30, 2.8); b.prop('flag', 27.4, 3); b.prop('map_wall', 33.4, 2.2);
    if (!f.repaired_jener && !f.broke_jener && !f.hostile) { b.robot('jener', 30, 6); b.trigger('jener', 18, 3, 24, 10.6, 's3_jener_intro', { if: 's3_power', once: false }); } else if (f.repaired_jener) b.robot('jener', 27, 4.6);
    b.ent('gate', 44.5, 9.8, { name: 'yard2', gw: 30, gh: 96, openIf: G => G.flags.s3_jener_over || G.flags.hostile && G.flags.s3_power, art: 'gate_iron_v' });
    b.exit(15, 6, .8, 3, 's3_ash', 'west', { if: G => G.flags.s3_jener_over || G.flags.hostile && G.flags.s3_power, deny: 's3_incin_deny' }); b.spawn('yard', 18.4, 7, 3); b.spawn('yardgate', 29.9, 12.8, 1); b.trigger('hall', 28, 14, 4, 1.6, 's3_hall_go', { if: 's3_power&!ev_s3_hall&!repaired_jener&!broke_jener&!hostile' });
    // 다섯 개의 문
    for (let i = 0; i < 5; i++) b.ent('s3_lab_door', 47.3 + i * 1.36, 7.4, { index: i }); b.spawn('lab', 50, 8.8, 0);
    b.prop('crate_mil', 52.6, 17); b.prop('barrel', 47, 28); b.prop('minecart', 52, 33.4); for (const [x, y] of [[8, 31.6], [20, 31.6], [33, 31], [25, 17], [37, 18], [49, 20], [49, 35], [20, 2.6], [40, 2.6]]) { b.prop('lantern_floor', x, y, { solid: null }); b.light(x, y - 1, 130, '#ffe0a0'); }
    b.ent('chest', 5.4, 27, { id: 's3_barracks', item: ['army_ration', 'yogurz'] }); b.ent('chest', 52.6, 11, { id: 's3_corr', item: 'radio_crystal', bits: 40 });
  } });

  M.define('s3_oldlab', { name: '옛 연구동', w: 30, h: 20, music: 'glitch', dark: .35, onEnter: 's3_lab_enter', build(b, f) {
    b.fill('lab_wall'); carve(b, [[2, 4, 15, 12], [17, 9, 3, 3], [20, 4, 8, 12]], 'lab_floor'); b.rect(8, 16, 3, 3, 'lab_floor'); RW.S3Maps.walls(b, 'lab'); b.spawn('door', 9, 16.6, 1); b.exit(8, 18.2, 3, .8, 's3_base', 'lab');
    const talk = !f.program_accept && !f.program_refuse; b.prop('lab_chair', 4.6, 6.4); b.prop('lab_lamp', 14.6, 12); b.prop('lab_console', 5, 14); b.prop('bunk', 13, 7); look(b, 24, 12.5, 'look_s3_bones', { r: 12, label: '공룡 뼈' }); b.prop(f.egg5 ? 'arcade_on' : 'arcade', 9.4, 6.2); look(b, 9.4, 6.4, 'look_s3_arcade', { r: 6, when: '!s3_prog_seen' }); b.ent('look', 9.4, 6.4, { r: 8, label: '오락기', script: 's3_arcade', when: 's3_prog_seen' });
    if (talk) { b.ent('program', 4.6, 6.4, { n: 0 }); } else if (f.program_refuse && !f.program_done) b.ent('look', 14, 12, { r: 8, label: '말 걸기', script: 's3_program_again' });
    for (const [n, x, y] of [['dino_bones', 24, 12]]) b.prop(n, x, y); b.light(9, 6, 150, '#a0e0ff'); b.light(24, 9, 120, '#d8c8a0'); b.ent('chest', 26.4, 6.6, { id: 's3_lab', item: ['radio_crystal', 'bulgogi'], bits: 30 });
  } });
})(globalThis);
