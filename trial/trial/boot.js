// 시험판의 저장 칸. 공개판과 같은 주소를 쓰므로 모든 저장 이름 앞에 표를 붙여 따로 둔다. 다른 스크립트보다 먼저 불러야 한다
(function (g) {
  'use strict';
  const P = 'rw-trial-ch1:', real = g.localStorage, mine = () => Object.keys(real).filter(k => k.startsWith(P));
  const box = { getItem: k => real.getItem(P + k), setItem: (k, v) => real.setItem(P + k, v), removeItem: k => real.removeItem(P + k), clear: () => mine().forEach(k => real.removeItem(k)), key: i => (mine()[i] || '').slice(P.length) || null, get length() { return mine().length; } };
  Object.defineProperty(g, 'localStorage', { configurable: true, get: () => box });
})(window);
