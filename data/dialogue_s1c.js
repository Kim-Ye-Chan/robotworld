/* 1섹션에서도 만나는 스파너 앤트비의 장면. dialogue_s7.js의 글을 그대로 옮겼다(배포판에는 7섹션 파일이 없다). 고칠 때는 두 곳을 함께. */
(function (g) {
  var T = `
#spanner_antbee_meet
스파너 친척들|실례합니다. 실례합니다. 실례합니다. 저희 조카를 찾습니다. 다리가 일곱 개 반입니다.
#spanner_antbee_fixed
스파너 친척들|저희가 다 같이 실례했습니다. 아픈 이를 앞에 세우는 게 예의인 줄 알았지 뭡니까.
#spanner_antbee_broke
-|천장이 조용해졌다. 창문 닫아 줄 이가 한꺼번에 줄었다.
`;
  Object.assign(g.RW.DIALOGUE, g.RW.parseScenes(T));
  if (typeof module !== 'undefined') module.exports = g.RW.DIALOGUE;
})(typeof window !== 'undefined' ? window : globalThis);
