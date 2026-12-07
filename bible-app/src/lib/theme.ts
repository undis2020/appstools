// 어르신이 보기 쉽도록 대비가 높은 색과 큰 글씨를 기본으로 한다.
export const colors = {
  background: '#FFFBF2', // 눈이 덜 피로한 따뜻한 흰색
  surface: '#FFFFFF',
  text: '#1A1A1A',
  subtext: '#5A5148',
  verseNumber: '#A0522D',
  primary: '#1F4E8C',
  primaryPressed: '#163A69',
  onPrimary: '#FFFFFF',
  border: '#D9CFC0',
  highlight: '#FFE9A8', // 읽어주는 중인 절
  danger: '#B3261E',
};

export const FONT_MIN = 20;
export const FONT_MAX = 48;
export const FONT_STEP = 4;
export const FONT_DEFAULT = 28;

/** 버튼 글자가 휴대폰 글자 크기 설정 때문에 넘치지 않도록 제한 */
export const MAX_SCALE = 1.3;
