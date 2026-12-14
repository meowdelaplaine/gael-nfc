/* ---------- ISIS : chat écaille de tortue (dessiné en SVG) ---------- */
function isisSVG(p){
  const K='#2a2322',K2='#3a3130',O='#e08a2e',B='#a35a22',E='#f0c040',N='#e59aa0';
  const st=(d,w,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="4.4" ry="5" fill="${E}"/><ellipse cx="${x}" cy="${y}" rx="1.5" ry="4.2" fill="#111"/><circle cx="${x-1.6}" cy="${y-2}" r="1.1" fill="#fff"/>`;
  const sh='<ellipse cx="50" cy="93" rx="30" ry="4" fill="rgba(0,0,0,.25)"/>';
  let b='';
  if(p==='sleep'){
    b=sh+
    `<ellipse cx="52" cy="76" rx="35" ry="17" fill="${K}"/>`+
    `<ellipse cx="64" cy="70" rx="13" ry="8" fill="${O}" transform="rotate(-15 64 70)"/><ellipse cx="42" cy="82" rx="11" ry="6" fill="${B}"/><ellipse cx="78" cy="80" rx="6" ry="5" fill="${O}"/>`+
    st('M84 82Q72 93 40 91Q26 89 24 82',9,K)+st('M40 91Q26 89 24 82',6,O)+
    `<circle cx="31" cy="72" r="14" fill="${K}"/>`+
    `<path d="M19 64L18 48L30 57Z" fill="${K}"/><path d="M42 62L45 48L33 57Z" fill="${O}"/>`+
    `<path d="M32 62Q42 60 44 70Q42 80 34 80Z" fill="${O}"/>`+
    st('M23 71Q26.5 74.500 30 71',1.8,'#111')+st('M33 71Q36.5 74.500 40 71',1.8,'#111')+
    `<path d="M29.500 76L33.500 76L31.500 78.500Z" fill="${N}"/>`;
  }else if(p==='run1'||p==='run2'){
    const A=p==='run1';
    const legs=A?
      st('M28 66Q16 74 10 86',7,K2)+st('M60 66Q74 72 84 80',7,K2)+st('M34 68Q26 80 24 90',7,K)+st('M54 68Q66 80 74 88',7,K):
      st('M28 66Q30 80 36 90',7,K2)+st('M64 64Q70 76 76 84',7,K2)+st('M34 68Q42 78 46 88',7,K)+st('M58 66Q56 80 60 90',7,K);
    b='<ellipse cx="46" cy="93" rx="32" ry="3.500" fill="rgba(0,0,0,.22)"/>'+
    st('M18 54Q2 50 6 28',6.500,K)+st('M6 28Q5 36 8 41',5,O)+
    legs+
    `<ellipse cx="44" cy="58" rx="27" ry="13" fill="${K}"/>`+
    `<ellipse cx="40" cy="52" rx="10" ry="6" fill="${O}"/><ellipse cx="57" cy="62" rx="8" ry="5" fill="${B}"/><ellipse cx="29" cy="61" rx="6" ry="4" fill="${O}"/>`+
    `<circle cx="76" cy="45" r="12" fill="${K}"/>`+
    `<path d="M67 38L67 24L77 33Z" fill="${K}"/><path d="M79 34L87 23L89 38Z" fill="${O}"/>`+
    `<path d="M80 45Q91 40 90 51Q86 57 78 55Z" fill="${O}"/>`+
    `<ellipse cx="82" cy="42" rx="2.800" ry="3.200" fill="${E}"/><ellipse cx="82.500" cy="42" rx=".9" ry="2.700" fill="#111"/>`+
    `<circle cx="89.500" cy="47" r="1.600" fill="${N}"/>`+
    st('M86 50L96 52M86 52L95 56',.8,'#fff');
  }else{
    b=sh+
    st('M66 90Q92 94 90 68Q89 58 80 60',8,K)+st('M90 68Q89 58 80 60',5.500,O)+
    `<path d="M26 93Q22 62 50 54Q78 62 74 93Z" fill="${K}"/>`+
    `<ellipse cx="36" cy="75" rx="7" ry="11" fill="${O}" transform="rotate(-8 36 75)"/><ellipse cx="62" cy="68" rx="6" ry="8" fill="${B}"/><ellipse cx="60" cy="85" rx="7" ry="6" fill="${O}"/>`+
    `<path d="M38 93V76Q38 71 42.500 71Q47 71 47 76V93Z" fill="${K2}"/><path d="M53 93V76Q53 71 57.500 71Q62 71 62 76V93Z" fill="${K2}"/>`+
    `<ellipse cx="42.500" cy="92.500" rx="6.500" ry="3.500" fill="${K}"/><ellipse cx="57.500" cy="92.500" rx="6.500" ry="3.500" fill="${K}"/>`+
    `<ellipse cx="50" cy="38" rx="20" ry="17" fill="${K}"/>`+
    `<path d="M32 30L33 9L47 22Z" fill="${K}"/><path d="M68 30L67 9L53 22Z" fill="${O}"/>`+
    `<path d="M35 25L35.500 14L43 22Z" fill="${N}"/><path d="M65 25L64.500 14L57 22Z" fill="${N}"/>`+
    `<path d="M52 21Q66 21 69 33Q69 43 58 48Q53 40 52 21Z" fill="${O}"/><path d="M36 28Q41 24 45 27Q42 33 36 33Z" fill="${B}"/>`+
    eye(41,38)+eye(59,38)+
    `<path d="M47 44.500L53 44.500L50 48Z" fill="${N}"/>`+
    st('M50 48Q47.500 52 44.500 50.500',1.2,'#111')+st('M50 48Q52.500 52 55.500 50.500',1.2,'#111')+
    `<path d="M36 46L24 44M36 49L24 51M64 46L76 44M64 49L76 51" stroke="#fff" stroke-opacity=".55" stroke-width=".9" fill="none"/>`;
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
}
