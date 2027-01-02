/* =========================================================================
   마성의 김프로 · 6단계 블라인드 A/B 비교용 측면(DTL) 일러스트 12종
   - 두 선택지 모두 같은 색·같은 질문 톤을 유지해 정답이 색으로 드러나지 않게 합니다.
   - drills.json 각 stage의 photoA / photoB 에 사진 주소를 넣으면 이 그림 대신 사진이 표시됩니다.
   ========================================================================= */
(function () {
  const INK = "#284D41";
  const INK2 = "#3F6B5D";
  const CLUB = "#B5851F";
  const CLUB2 = "#8A6410";
  const REF = "#8FA39A";

  function miniSvg(body) {
    return '<svg class="ab-svg" viewBox="0 0 180 200" role="img" aria-hidden="true">' +
      '<rect x="0" y="0" width="180" height="200" rx="14" fill="#EFF4EE"/>' +
      '<line x1="12" y1="180" x2="168" y2="180" stroke="#B7C6BE" stroke-width="2" stroke-linecap="round"/>' +
      body +
      '<circle cx="157" cy="175" r="4.5" fill="#FFFFFF" stroke="' + INK + '" stroke-width="2"/>' +
      '</svg>';
  }

  const V = {};

  /* 01 어드레스 */
  V.address_comp = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M74 116 L64 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M94 118 L104 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M54 182 L74 182 M98 182 L122 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M68 112 L102 118 L106 132 L66 126 Z" fill="' + INK + '"/>' +
      '<path d="M90 48 L114 44 L102 118 L68 112 Z" fill="' + INK + '"/>' +
      '<circle cx="100" cy="32" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M82 42 l-5 -7 M116 38 l5 -7 M106 48 l8 -2" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M108 52 L128 76 L134 98" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M100 54 L122 80 L130 102" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="132" cy="100" r="5" fill="' + INK + '"/>' +
      '<path d="M132 100 L158 152" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M153 152 L169 156" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M161 160 L161 174" stroke="' + CLUB + '" stroke-width="1.5" stroke-dasharray="3 3" fill="none"/>' +
      '<path d="M156 161 l5 -4 l5 4 M156 173 l5 4 l5 -4" fill="none" stroke="' + CLUB + '" stroke-width="1.4"/>' +
      '<path d="M146 98 l8 3 M146 90 l9 -1" stroke="' + CLUB + '" stroke-width="1.5"/>' +
    '</g>'
  );
  V.address_struct = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M62 116 L58 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M96 118 L100 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M46 182 L66 182 M94 182 L116 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M60 112 L96 116 L98 130 L58 126 Z" fill="' + INK + '"/>' +
      '<path d="M82 48 L110 44 L98 116 L60 112 Z" fill="' + INK + '"/>' +
      '<circle cx="94" cy="32" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M104 54 L118 80 L126 100" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M96 56 L110 82 L122 102" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="124" cy="102" r="5" fill="' + INK + '"/>' +
      '<path d="M124 102 L143 172" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M137 174 L152 178" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<circle cx="55" cy="174" r="4" fill="none" stroke="' + CLUB + '" stroke-width="1.4"/>' +
      '<circle cx="103" cy="174" r="4" fill="none" stroke="' + CLUB + '" stroke-width="1.4"/>' +
      '<path d="M84 44 l0 9 m-3 -4 l3 4 l3 -4" fill="none" stroke="' + CLUB + '" stroke-width="1.6"/>' +
    '</g>'
  );

  /* 02 백스윙(견갑) */
  V.backswing_comp = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M74 116 L66 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M96 118 L104 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M56 182 L76 182 M98 182 L122 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M68 112 L102 116 L106 132 L66 126 Z" fill="' + INK + '"/>' +
      '<path d="M84 50 L112 46 L100 116 L66 112 Z" fill="' + INK + '"/>' +
      '<circle cx="96" cy="34" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M106 54 L96 82 L80 62" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M98 56 L88 78 L76 64" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="78" cy="63" r="4.5" fill="' + INK + '"/>' +
      '<path d="M78 62 L60 26" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M54 26 L68 22" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M114 68 a15 15 0 1 1 -12 -12" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M102 52 l1 8 l7 -4" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
      '<path d="M128 78 a34 34 0 0 1 -20 -40" fill="none" stroke="' + REF + '" stroke-width="1.6" stroke-dasharray="4 4"/>' +
      '<path d="M84 56 a7 7 0 1 1 9 6" fill="none" stroke="' + INK + '" stroke-width="2.4"/>' +
    '</g>'
  );
  V.backswing_struct = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M74 116 L66 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M96 118 L104 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M56 182 L76 182 M98 182 L122 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M68 112 L102 116 L106 132 L66 126 Z" fill="' + INK + '"/>' +
      '<path d="M62 58 L98 48 L100 116 L68 112 Z" fill="' + INK + '"/>' +
      '<circle cx="80" cy="34" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M94 52 L72 50" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M84 56 L68 52" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="70" cy="51" r="4.5" fill="' + INK + '"/>' +
      '<path d="M70 51 L38 18" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M32 20 L44 12" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M134 98 a58 58 0 0 1 -46 -70" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M82 26 l8 -5 l3 9" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M86 52 a10 10 0 0 0 8 10" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M92 47 a14 14 0 0 0 11 14" fill="none" stroke="' + CLUB + '" stroke-width="1.5" opacity=".8"/>' +
    '</g>'
  );

  /* 03 다운스윙(전환) */
  V.downswing_comp = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M150 176 L76 50" fill="none" stroke="' + REF + '" stroke-width="1.6" stroke-dasharray="5 5"/>' +
      '<path d="M74 116 L68 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M98 118 L108 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M58 182 L78 182 M102 182 L126 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M68 112 L104 116 L108 132 L66 126 Z" fill="' + INK + '"/>' +
      '<path d="M80 52 L112 46 L104 116 L68 112 Z" fill="' + INK + '"/>' +
      '<circle cx="94" cy="34" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M108 54 L126 78 L132 98" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M100 56 L120 80 L128 100" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="132" cy="99" r="5" fill="' + INK + '"/>' +
      '<path d="M132 99 L142 172" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M136 172 L154 176" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M102 18 L120 64" fill="none" stroke="' + CLUB + '" stroke-width="3"/>' +
      '<path d="M114 54 l6 10 l-10 2" fill="none" stroke="' + CLUB + '" stroke-width="2.2"/>' +
      '<path d="M138 80 l8 2 M136 88 l8 6" stroke="' + CLUB + '" stroke-width="1.6"/>' +
    '</g>'
  );
  V.downswing_struct = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M150 176 L76 50" fill="none" stroke="' + REF + '" stroke-width="1.6" stroke-dasharray="5 5"/>' +
      '<path d="M74 116 L68 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M98 118 L108 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M58 182 L78 182 M102 182 L126 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M68 112 L104 116 L108 132 L66 126 Z" fill="' + INK + '"/>' +
      '<path d="M66 58 L100 50 L106 116 L70 112 Z" fill="' + INK + '"/>' +
      '<circle cx="82" cy="38" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M94 54 L108 74 L112 84" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M86 58 L100 78 L106 86" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="110" cy="86" r="5" fill="' + INK + '"/>' +
      '<path d="M110 86 L66 68" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M60 68 L72 62" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M92 26 a40 40 0 0 1 -8 42" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M78 58 l6 10 l8 -8" fill="none" stroke="' + CLUB + '" stroke-width="2.2"/>' +
      '<path d="M62 88 a34 34 0 0 1 30 -32" fill="none" stroke="' + CLUB + '" stroke-width="1.6" stroke-dasharray="3 4"/>' +
    '</g>'
  );

  /* 04 하체·골반 */
  const wallComp =
    '<line x1="52" y1="28" x2="52" y2="180" stroke="' + REF + '" stroke-width="1.8" stroke-dasharray="5 5"/>' +
    '<path d="M42 40 L52 32 M42 60 L52 52 M42 80 L52 72 M42 100 L52 92 M42 120 L52 112 M42 140 L52 132 M42 160 L52 152" stroke="#B7C6BE" stroke-width="1.2"/>';
  V.hip_comp = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' + wallComp +
      '<path d="M66 128 L96 40" fill="none" stroke="' + REF + '" stroke-width="1.4" stroke-dasharray="3 4"/>' +
      '<path d="M92 124 L88 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M116 126 L126 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M80 182 L100 182 M122 182 L144 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M86 108 L122 112 L126 128 L84 122 Z" fill="' + INK + '"/>' +
      '<path d="M94 50 L126 44 L118 112 L86 108 Z" fill="' + INK + '"/>' +
      '<circle cx="108" cy="32" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M118 52 L134 78 L140 96" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<circle cx="140" cy="97" r="5" fill="' + INK + '"/>' +
      '<path d="M140 97 L150 172" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M144 172 L160 176" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M54 116 L82 112" stroke="' + CLUB + '" stroke-width="3" fill="none"/>' +
      '<path d="M74 106 l8 6 l-8 6" stroke="' + CLUB + '" stroke-width="2.4" fill="none"/>' +
      '<path d="M118 52 L126 32" stroke="' + CLUB + '" stroke-width="2.6" fill="none"/>' +
      '<path d="M120 38 l6 -8 l6 6" stroke="' + CLUB + '" stroke-width="2.2" fill="none"/>' +
    '</g>'
  );
  const wallStruct =
    '<line x1="58" y1="28" x2="58" y2="180" stroke="' + REF + '" stroke-width="1.8" stroke-dasharray="5 5"/>' +
    '<path d="M48 40 L58 32 M48 60 L58 52 M48 80 L58 72 M48 100 L58 92 M48 120 L58 112 M48 140 L58 132 M48 160 L58 152" stroke="#B7C6BE" stroke-width="1.2"/>';
  V.hip_struct = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' + wallStruct +
      '<path d="M56 136 L100 26" fill="none" stroke="' + REF + '" stroke-width="1.6" stroke-dasharray="5 5"/>' +
      '<path d="M74 124 L68 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M104 126 L112 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M62 182 L82 182 M108 182 L132 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M66 108 L102 112 L104 128 L64 122 Z" fill="' + INK + '"/>' +
      '<path d="M78 50 L112 46 L102 112 L66 108 Z" fill="' + INK + '"/>' +
      '<circle cx="92" cy="34" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M104 52 L122 78 L128 96" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M96 56 L114 80 L124 98" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="128" cy="96" r="5" fill="' + INK + '"/>' +
      '<path d="M128 96 L145 172" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M139 174 L154 178" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M62 110 a8 8 0 0 1 0 16" fill="none" stroke="' + CLUB + '" stroke-width="2.2"/>' +
      '<path d="M70 150 a34 34 0 0 1 42 -30" fill="none" stroke="' + CLUB + '" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<path d="M104 116 l8 4 l-6 7" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
    '</g>'
  );

  /* 05 임팩트·릴리즈 */
  const refLinesImpact =
    '<line x1="112" y1="30" x2="112" y2="180" stroke="' + REF + '" stroke-width="1.6" stroke-dasharray="5 5"/>' +
    '<path d="M150 176 L82 46" fill="none" stroke="' + REF + '" stroke-width="1.6" stroke-dasharray="5 5"/>';
  V.impact_comp = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' + refLinesImpact +
      '<path d="M70 116 L62 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M94 118 L106 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M54 182 L74 182 M100 182 L124 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M66 112 L102 116 L106 132 L64 126 Z" fill="' + INK + '"/>' +
      '<path d="M76 50 L108 46 L102 116 L66 112 Z" fill="' + INK + '"/>' +
      '<circle cx="92" cy="34" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M104 54 L128 78 L140 92" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M96 58 L120 82 L134 96" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="140" cy="93" r="5" fill="' + INK + '"/>' +
      '<path d="M140 93 L146 170" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M140 172 L158 176" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M148 88 a10 10 0 1 1 -8 -12" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M138 80 l4 -6 l6 4" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
      '<path d="M106 104 L132 100" fill="none" stroke="' + CLUB + '" stroke-width="1.8" stroke-dasharray="3 3"/>' +
      '<path d="M110 100 l-5 4 l5 4 M128 96 l5 4 l-5 4" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
    '</g>'
  );
  V.impact_struct = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' + refLinesImpact +
      '<path d="M70 116 L62 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M94 118 L106 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M54 182 L74 182 M100 182 L124 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M66 112 L102 116 L106 132 L64 126 Z" fill="' + INK + '"/>' +
      '<path d="M76 50 L108 46 L102 116 L66 112 Z" fill="' + INK + '"/>' +
      '<circle cx="92" cy="34" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M104 54 L116 76 L118 92" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M96 58 L108 80 L112 94" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="114" cy="93" r="5" fill="' + INK + '"/>' +
      '<path d="M114 93 L146 168" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M140 170 L158 176" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M84 128 a36 36 0 1 0 28 -38" fill="none" stroke="' + CLUB + '" stroke-width="2.2"/>' +
      '<path d="M104 84 l10 2 l-4 9" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
      '<circle cx="114" cy="93" r="9" fill="none" stroke="' + CLUB + '" stroke-width="1.4" stroke-dasharray="3 3"/>' +
    '</g>'
  );

  /* 06 팔로우·피니시 */
  V.finish_comp = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M72 122 L84 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M102 124 L110 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M68 182 L90 182 M106 182 L128 182" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M64 116 L98 120 L102 134 L62 128 Z" fill="' + INK + '"/>' +
      '<path d="M54 60 L88 52 L94 118 L60 116 Z" fill="' + INK + '"/>' +
      '<circle cx="60" cy="44" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M84 58 L112 68 L98 46" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M78 62 L104 74 L92 52" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="96" cy="48" r="4.5" fill="' + INK + '"/>' +
      '<path d="M96 48 L128 34" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M126 30 L139 38" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M118 62 a14 14 0 0 1 -10 14" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M98 150 L72 150" fill="none" stroke="' + CLUB + '" stroke-width="2.6"/>' +
      '<path d="M80 145 l-8 5 l8 5" fill="none" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<path d="M70 92 a22 22 0 0 1 20 -16 M136 150 l6 -12 M130 162 l10 -8" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
    '</g>'
  );
  V.finish_struct = miniSvg(
    '<g stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M90 122 L92 180" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M64 122 L74 172" fill="none" stroke="' + INK + '" stroke-width="10"/>' +
      '<path d="M84 182 L104 182 M62 174 L82 178" stroke="#1F3D33" stroke-width="6"/>' +
      '<path d="M78 116 L110 118 L112 132 L78 130 Z" fill="' + INK + '"/>' +
      '<path d="M88 54 L122 50 L114 118 L82 116 Z" fill="' + INK + '"/>' +
      '<circle cx="106" cy="38" r="12" fill="#EFF4EE" stroke="' + INK + '" stroke-width="5"/>' +
      '<path d="M116 56 L136 72" fill="none" stroke="' + INK + '" stroke-width="8"/>' +
      '<path d="M106 60 L130 74" fill="none" stroke="' + INK2 + '" stroke-width="6"/>' +
      '<circle cx="134" cy="73" r="5" fill="' + INK + '"/>' +
      '<path d="M134 73 L98 92" fill="none" stroke="' + CLUB + '" stroke-width="4"/>' +
      '<path d="M94 96 L108 98" fill="none" stroke="' + CLUB2 + '" stroke-width="6"/>' +
      '<path d="M104 52 L94 176" fill="none" stroke="' + REF + '" stroke-width="1.4" stroke-dasharray="4 4"/>' +
      '<circle cx="128" cy="140" r="17" fill="#FFFFFF" stroke="' + CLUB + '" stroke-width="2"/>' +
      '<text x="128" y="145" text-anchor="middle" font-size="12" font-weight="800" fill="' + CLUB2 + '" font-family="Pretendard, sans-serif">3s</text>' +
      '<path d="M62 164 a10 10 0 0 0 12 -6 M58 154 a16 16 0 0 0 18 -8" fill="none" stroke="' + CLUB + '" stroke-width="1.8"/>' +
    '</g>'
  );

  window.STAGE_VISUALS = V;
})();
