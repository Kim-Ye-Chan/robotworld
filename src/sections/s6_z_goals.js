// 4·5섹션의 지금 할 일. 한 섹션 내내 같은 한 줄이 아니라, 막 일어난 일 다음의 한 걸음을 적는다
(function (g) {
  'use strict';
  const RW = g.RW, prev = RW.Objective, has = (G, i) => RW.State.count(G, i) > 0;
  const sky = (f, G) => {
    if (!f.s4_rode_bus) return has(G, 'sky_ticket') ? '부두 오른쪽의 스카이버스를 탄다.' : f.s4_cargo_paid || G.bits >= 200 ? '부두 매표소에서 하늘로 가는 표를 산다.' : '표값 200비트를 모은다. 부두 감독이 짐 옮길 사람을 찾는다.';
    if (G.map === 's4_nest') return f.ev_nest_asked ? '플라인을 따라 전망대로 돌아간다.' : f.ev_nest ? '플라인의 집을 둘러본다.' : '플라인을 따라 다리를 건넌다.'; if (!f.s4_wind_gate) return !f.s4_laundry ? '미데어랜드의 바람개비 셋을 돌려 동쪽 문을 연다. 하나는 빨래에 걸려 있다.' : f.repaired_chaiplan ? '바람개비가 모두 돈다. 동쪽 문으로 간다.' : '남쪽 바람개비를 쳐서 돌리고, 멈추기 전에 동쪽 문까지 간다.';
    if (!f.s4_storm_done && f.ev_s4_storm) return f.repaired_flyin ? '플라인 뒤에 붙어 폭풍을 건넌다.' : '바람이 잦아들 때 기둥 사이를 건넌다.';
    if (!f.has_jetpack) return '바람 고속도로의 휴게소에서 제트팩을 빌린다.';
    if (!f.greedy_air_done) return f.ev_s4_air ? '굴뚝 옆의 공기 그리디를 상대한다.' : '상승 기류를 타고 동쪽 섬으로 건너간다.';
    return '도착 광장의 승강기로 인더스트 번화가에 내려간다.';
  };
  const factory = f => {
    if (!f.s4_caught) return !f.ev_taxi ? '번화가를 지나 북동쪽의 택시를 탄다. 로봇공장으로 간다.' : '공장 창고의 사다리로 천장에 올라, 들키지 않고 건넌다.';
    if (!f.repaired_mischet && !f.broke_mischet) return '하역장에서 부공장장 미스쳇을 상대한다.';
    if (!f.s4_in_assembly && !f.s4_prank_on) return '동쪽 생산동으로 간다. 꼬리표를 바꿔 단 상자에 숨어 조립실로 들어간다.';
    if (f.broke_mischet || f.s4_prank_over || f.s4_prank_on) return '차단기를 내리고, 비상 전원이 켜지기 전에 북쪽 직통문으로 나간다.';
    return '조립실의 미스쳇에게 계획을 듣는다.';
  };
  const space = f => {
    if (!f.s5_short && !f.s5_scale_ok) return '우주개발소 동쪽, 중력 시험동을 지난다. 보라색 판을 밟으면 방이 뒤집힌다.';
    if (!f.s5_short) return f.knows_name ? '자료실 동쪽 문으로 시험동의 마지막 방을 지나 나로에게 간다.' : '시험동 아래의 자료실을 살핀다.';
    if (f.s5_farewell_on) return '로켓에 오른다.'; if (f.s5_white_open) return '연구실 북쪽의 하얀 문으로 들어간다.';
    if (f.s5_ready) return f.s5_true ? '동쪽 발사장에서 친구들을 돕고 로켓에 오른다.' : '연구실 동쪽 문으로 나간다.'; return '연구실의 나로와 이야기한다.';
  };
  RW.Objective = G => { const f = G.flags; if (G.section === 4 && !f.section4_done) return f.s4_city_open || f.ev_s4_city ? factory(f) : sky(f, G); if (G.section === 5 && !f.section5_done) return space(f); return prev ? prev(G) : ''; };
})(globalThis);
