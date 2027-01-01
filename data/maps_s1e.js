// 마을 집 안: 온실, 세 로봇의 집, 바이오먼트의 집, 의원, 조용한 집, 공방
(function (g) {
  'use strict';
  const RW = g.RW, M = RW.Maps, look = RW.mapLook, note = RW.mapNote, room = RW.mapRoom, flat = { solid: null }, door = (b, x, y, spawn) => { b.rect(x, y, 2, 2, 'cabin_floor'); b.exit(x, y + .9, 2, 1, 'village', spawn); b.spawn('door', x + .5, y - 1.4, 1); };

  // 온실: 가운데 화단, 위 선반 통로(층 1), 양쪽 물길. 물길 하나는 뿌리로 굳었다
  M.define('greenhouse', { name: '온실', w: 28, h: 22, indoor: true, music: 'greenhouse', build(b, f) {
    const on = !!f.repaired_prat, ch = on ? 'water' : 'ditch', crop = on ? 'crop_green' : 'crop_dead'; b.fill('void'); b.rect(1, 0, 26, 20, 'gh_wall'); b.rect(2, 1, 24, 1, 'gh_wall_face'); b.rect(2, 2, 24, 1, 'gh_wall_base'); b.rect(2, 3, 24, 16, 'glass_floor'); b.rect(12, 14, 4, 5, 'gh_brick'); b.blob(5, 13, 2.4, 3, 'gh_wet', .3); b.blob(20, 15, 2.6, 2, 'gh_wet', .3); b.rect(2, 6, 24, 1, 'gh_brick');
    b.raise(2, 3, 24, 2, 1, { face: 'stone' }); b.stairs(3, 5, 2, 1); b.stairs(23, 5, 2, 1); b.rect(9, 8, 10, 6, on ? 'soil_wet' : 'soil'); b.rect(11, 9, 6, 4, on ? 'grass' : 'soil'); b.rect(6, 8, 1, 9, ch); b.rect(21, 7, 1, 9, ch); b.rect(6, 11, 3, 1, ch); b.rect(19, 11, 2, 1, ch); if (on) { b.set(6, 14, 'bridge_h'); b.set(21, 13, 'bridge_h'); }
    for (const x of [2, 3, 4, 23, 24, 25]) for (let y = 9; y < 17; y += 3) { b.set(x, y, on ? 'soil_wet' : 'soil'); b.deco(x, y, crop); } for (let x = 7; x < 21; x += 2) b.deco(x, 3, crop);
    b.robot('prat', 14, 10.6); b.ent('root_valve', 6.5, 7.4, { name: 'v1' }); b.ent('valve', 21.5, 17, { name: 'v2', script: 'prat_valve' }); b.trigger('prat', 5, 6.6, 18, 11, 'prat_meet', { if: '!repaired_prat&!broke_prat' });
    b.ent('pickup', 13, 3.9, { id: 'tarp', item: 'tarp' }); note(b, 11.6, 3.8, f.got_tarp ? '지붕의 찢어진 자리로 하늘이 보인다. 비 오는 날에는 여기가 제일 잘 자란다.' : '찢어진 지붕 비닐이 선반 위에 걷혀 있다. 초록색이고 질기다.', { r: 4 }); b.prop('pipe', 8.6, 17.8); b.prop('barrel', 24.4, 7.6); b.prop('barrel', 3.4, 7.6); b.prop('garden_bed', 18, 17.6, flat); b.ent('chest', 25, 4, { id: 'green', item: 'bio_candy', bits: 6 });
    note(b, 17.6, 4, '모종마다 이름표. 「오이. 말수 적음」 「고추. 화남」 「이름 모름. 그래도 물은 줄 것」.', { r: 4 }); if (f.broke_prat) note(b, 14, 14.4, '뿌리가 유리를 하나 깨고 나가려다 멎었다. 햇빛 쪽이었다.', { r: 10 }); b.light(14, 8, 230, '#e8ffd0');
    b.rect(13, 19, 2, 2, 'glass_floor'); b.exit(13, 20, 2, .9, 'village', 'greenhouse'); b.spawn('door', 13.5, 17.4, 1);
  } });

  M.define('trio_house', { name: '세 로봇의 집', w: 20, h: 15, indoor: true, music: 'village', build(b, f) {
    room(b, 2, 4, 16, 9); b.raise(2, 4, 5, 3, 1, { face: 'step' }); b.stairs(4, 7, 1, 1, 'wood_stairs'); b.prop('ai_device', 10, 5); look(b, 10, 5.3, null, { r: 14, label: '공용 장치', script: 'trio_device' });
    b.prop('mat', 4, 5.6, flat); note(b, 4, 5.8, '충전 자리가 셋. 셋이 똑같이 한쪽으로 기울었다. 자면서도 장치 쪽을 본다.', { r: 6 }); b.prop('crate', 14.6, 4.7); b.prop('barrel', 16.8, 4.7); note(b, 15.6, 4.9, '상자에 셋의 글씨. 「빠른 것」 「조용한 것」 「안 떨어지는 것」. 열어 보니 다 같은 나사다.', { r: 8 }); b.prop('woodpile', 16.4, 11.6);
    b.prop('cab_dining', 6, 10.4, { solid: [-22, -16, 44, 16] }); note(b, 6, 10.6, f.repaired_secon && f.repaired_terby && f.repaired_firut ? '의자 셋. 셋 다 앉은 자국이 있다. 오늘 아침 것이다.' : '의자가 셋. 먼지가 앉은 의자를 보니 누가 요새 못 들어왔는지 알겠다.', { r: 8 }); b.prop('cab_window', 14, 3.85, flat); b.light(14, 6, 130, '#fff0c8'); b.light(10, 5, 110, '#9ad0ff'); b.trigger('hello', 3, 8, 14, 4.6, 'trio_hello'); door(b, 9, 13, 'trio');
  } });

  M.define('home_bio', { name: '바이오먼트의 집', w: 18, h: 14, indoor: true, music: 'village', onEnter: 'bio_supper', build(b, f) {
    room(b, 2, 4, 14, 8); b.prop(f.ev_bio_supper ? 'cabin_story_stove' : 'cab_stove', 5, 4.7, { solid: [-14, -14, 28, 14] }); note(b, 5, 5, '화덕이다. 빵틀 열둘. 아홉은 큰 손에 맞고, 셋은 아주 작다.', { r: 6 }); b.prop('cab_dining', 9, 8, { solid: [-30, -20, 60, 20] }); b.prop('bread_basket', 9, 8.04, { solid: null }); b.prop('cab_rug', 8.6, 10.6, flat); note(b, 9, 8.2, '바구니 손잡이를 줄인 자국. 묶은 매듭이 여러 번 바뀌었다. 누군가의 키에 맞춰 온 것 같다.', { r: 10 }); b.prop('cab_calendar', 12, 3.2, flat); note(b, 12, 4.2, '달력에 겨울마다 동그라미. 「둘」 「셋」 「둘」. 네 해 전부터는 「하나 반」.', { r: 6 }); 
    b.prop('cabin_story_chair', 9, 6.4, { solid: [-16, -9, 32, 9] }); b.prop('cab_chair', 9, 9.6, { solid: [-10, -8, 20, 8] }); b.prop('cabin_story_bed', 13.9, 9.3, { solid: [-37, -70, 74, 70] }); note(b, 9.7, 9.8, '의자가 하나 작다. 사람이 앉는 높이다. 밑면에 연필 글씨. 「언젠가」.'); b.prop('pot', 3, 5); b.prop('fern_cave', 15, 5, flat); note(b, 14.8, 5.2, '떨어진 이끼를 모아 심은 화분. 자기 어깨에서 떨어진 것도 버리지 않는다.'); b.ent('chest', 3.4, 10.6, { id: 'bio', item: 'redbean_bread', bits: 4 }); if (!f.ev_bio_supper) b.light(5, 5, 130, '#ff9a5a'); b.light(10, 6, 130, '#ffe0a0'); door(b, 8, 12, 'bio');
  } });

  M.define('clinic', { name: '메디카 의원', w: 18, h: 14, indoor: true, music: 'village', build(b, f) {
    room(b, 2, 4, 14, 8); b.raise(11, 4, 5, 3, 1, { face: 'step' }); b.stairs(12, 7, 2, 1, 'wood_stairs'); b.prop('mat', 14.2, 5.8, flat); note(b, 13.4, 6, '진찰대가 둘. 하나는 쇠, 하나는 솜. 솜 쪽은 한 번도 눌린 적이 없다. 그래도 매주 턴다.', { r: 10 }); b.prop('cab_shelf', 4, 4.7, { solid: [-13, -10, 26, 10] }); note(b, 4, 5, '약병 이름. 「끼긱에」 「덜컹에」 「밤에 나는 소리에」. 마지막 병은 비었는데 라벨만 자꾸 새로 붙였다.', { r: 6 }); b.prop('cab_drawer', 7, 4.7, { solid: [-14, -14, 28, 14] }); note(b, 7, 5, f.ev_medica ? '녹음기다. 틀어 보니 쿵, 쿵, 쿵. 아론의 심장 소리. 표지에 「사람. 진짜」.' : '녹음기가 있다. 테이프에 「심장 소리 — 비어 있음」이라고 적혀 있다.', { r: 4 });
    b.prop('cab_dining', 6, 9, { solid: [-22, -16, 44, 16] }); note(b, 6, 9.2, '접수부. 오늘 환자 일곱. 아픈 데 칸마다 다른 글씨로 「없음」. 메디카 글씨로 「있음」.', { r: 8 });  b.light(8, 7, 180, '#f4fff4'); door(b, 8, 12, 'clinic');
  } });

  M.define('home_quiet', { name: '조용한 집', w: 16, h: 13, indoor: true, music: 'tunnel_rest', build(b, f) {
    const night = RW.s1Hour({ flags: f }) === 3; if (night) b.dark = .4; room(b, 2, 4, 12, 7); b.prop('mat', 5, 5.8, flat); b.prop('cab_window', 9, 3.85, flat); note(b, 9, 4.2, '창문 안쪽에 빗장이 셋. 밖에서는 하나도 안 보인다.', { r: 6 }); b.prop('cab_dining', 11, 8, { solid: [-22, -16, 44, 16] }); note(b, 11, 8.2, f.vc_trust ? '식탁에 솜 세 뭉치. 그 옆에 종이. 「빌린 것. 안 돌려줘도 된대」.' : '식탁에 나사 셋이 가지런하다. 그 위에 그릇을 엎어 놓았다. 보고 싶지도 않고 버리지도 못하는 것이다.', { r: 8 }); b.prop('crate', 3, 10.4); b.prop('cab_firewood', 12.6, 4.6); if (night) b.ent('npc', 5.4, 6.6, { sprite: 'villager_c', name: 'villager_c', talk: 'villager_c_talk' }); b.ent('chest', 13, 10.2, { id: 'quiet', item: 'bio_choco', bits: 5, when: 'vc_trust' }); note(b, 12.2, 10.4, '상자에 쪽지. 「손님용. 손님이 생기면」.', { when: '!vc_trust' }); b.light(9, 5, 110, night ? '#9ad0ff' : '#fff0c8'); door(b, 7, 11, 'quiet');
  } });

  M.define('workshop', { name: '마을 공방', w: 20, h: 15, indoor: true, music: 'village', build(b, f) {
    room(b, 2, 4, 16, 9); b.raise(2, 4, 16, 3, 1, { face: 'step' }); b.stairs(4, 7, 2, 1, 'wood_stairs'); b.ladder(15, 7, 1); b.ent('bench', 9.6, 5.4, { script: 'bench' }); b.prop('cab_shelf', 13, 4.7, { solid: [-13, -10, 26, 10] }); note(b, 13, 5, '부품 선반. 칸마다 「몇 번째 주인」이 적혀 있다. 가장 큰 숫자는 아홉. 그 나사는 닳아서 동그랗다.', { r: 6 }); b.prop('machine', 6, 11.6); note(b, 6, 12, '멈춘 선반 기계. 설계할 줄 아는 이가 없어서 섰다. 빈 도면 맨 위 장에 동그라미 하나. 그리다 만 바퀴다.', { r: 24 }); b.prop('crate', 12, 11); b.prop('barrel', 16.8, 11.4); b.ent('chest', 16.6, 5, { id: 'workshop', item: ['bent_plate', 'rubber_belt'], bits: 10 }); note(b, 3, 5, f.repaired_construp ? '일정표. 「터널: 다시 함」. 다시, 에 밑줄이 두 번.' : '일정표. 「터널: 허리 나으면」. 허리라는 글자가 여러 번 고쳐 쓰였다.', { r: 2 }); b.light(9.6, 5, 150, '#ffcf7a'); b.light(6, 10, 120, '#ffcf7a'); door(b, 9, 13, 'workshop');
  } });
})(globalThis);
