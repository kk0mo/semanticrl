// Self-contained SVG. The same drawing is used on the page and for export.
function architectureSVG(training, narrow) {
  const blue = '#194fe8', grey = '#677b97', rust = '#bb510c';
  const icons = [
    '<path d="M3 8h5l2.8-4h9L23 8h6a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z"/><circle cx="16" cy="17" r="6"/><path d="M25 12h1"/>',
    '<path d="M4 12V5h7m10 0h7v7M4 20v7h7m10 0h7v-7M3 16h6l4-6 5 12 4-6h7"/>',
    '<rect x="11" y="2" width="10" height="8" rx="2"/><rect x="2" y="22" width="10" height="8" rx="2"/><rect x="20" y="22" width="10" height="8" rx="2"/><path d="M16 10v6m-9 6v-6h18v6"/>',
    '<path d="M2 29h19l-2-4H5l-3 4Zm6-4-3-9m7 9-1-10M6 10l10-6m-4 8 7-4m4-1 6 5-5 5-6-6m6 6v5l3 2m2-12 2 6-1 3"/><circle cx="8.4" cy="13.2" r="3.5"/><circle cx="19.5" cy="6.5" r="4"/>',
    '<path d="m16 2 13 7v14l-13 7-13-7V9Zm0 28V16m-13-7 13 7 13-7M9.5 5.5l13 7v6"/>'
  ];
  const names = [['Observations','RGB-D & robot state'],['Measurement','Opening and grip'],['High-level policy','Choose an Effect'],['Low-level policy','Generate motions'],['Environment','Apply the action']];
  const terms = ['Supervision','Task reward','Effect reward'];
  const W = narrow ? 370 : 1168;
  const H = narrow ? (training ? 607 : 534) : (training ? 364 : 265);
  const name = 'SemanticRL hierarchical policy · ' + (training ? 'Training' : 'Execution');
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="archTitle archDesc" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif">
    <title id="archTitle">${name}</title>
    <desc id="archDesc">${'Observations feed measurement and the low-level policy. The high-level policy uses measurements and the goal to select an Effect. The environment returns new observations after each action.'}${training ? ' Simulator ground truth only supplies supervision and training rewards.' : ''}</desc>
    <defs>${[blue,grey,rust].map((color,i)=>`<marker id="tip${i}" viewBox="0 0 8 8" markerWidth="6.4" markerHeight="6.4" refX="7.4" refY="4" orient="auto"><path d="M0 0 8 4 0 8 1.45 4Z" fill="${color}"/></marker>`).join('')}</defs>`];
  const text = (x,y,str,size,color,weight=500,anchor='middle') => parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}">${str.replaceAll('&','&amp;')}</text>`);
  const rect = (x,y,w,h,r,bg,stroke='none')=>parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${bg}" stroke="${stroke}" stroke-width="1.25"/>`);
  function arrow(d,kind=0,tip=true) {
    parts.push(`<path d="${d}" fill="none" stroke="${[blue,grey,rust][kind]}" stroke-width="${kind===0?2:1.65}" stroke-linecap="round" stroke-linejoin="round" ${kind===2?'stroke-dasharray="5 5"':''} ${tip?'marker-end="url(#tip'+kind+')"':''}/>`);
  }
  function caption(x,y,str,width,color=grey) {
    rect(x-width/2,y-14,width,28,5,'white');
    text(x,y+5,str,15.5,color);
  }
  function block(idx,x,y,w,h) {
    const focus=idx===2, actor=idx===3;
    rect(x,y,w,h,12,focus ? blue : actor ? '#edf3ff' : '#fff',focus ? '#1442cd' : actor ? '#9bb7ff':'#c9d6e7');
    const ix = narrow ? x+15 : x+w/2-16, iy=narrow ? y+h/2-15 : y+18;
    parts.push(`<g transform="translate(${ix},${iy}) scale(${narrow ? .92 : 1})" stroke="${focus?'#fff':blue}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[idx]}</g>`);
    const tx=narrow ? x+56 : x+w/2, anchor=narrow ? 'start':'middle';
    text(tx, y+(narrow?30:79), names[idx][0], narrow ? 16:19.5, focus?'#fff':'#101e38', 650,anchor);
    text(tx, y+(narrow?53:105), names[idx][1], narrow ? 13.6 : 15.6,focus?'#e7efff':'#51647f', 450,anchor);
  }
  const truth = 'MuJoCo ground truth';
  const bypass = 'Observations';
  const feedback = 'Sensor feedback';
  if (!narrow) {
    const X=[118,351,584,817,1050], y=training?126:65, w=192, h=128;
    if(training) {
      const t = 57;
      rect(467,16,234,38,9,'#fff3e7','#f4c399');
      text(584,41,truth,17,rust,600);
      arrow(`M351 77V69Q351 64 358 64H810Q817 64 817 69V77`,2,false);
      arrow(`M584 ${t}V77`,2,false);
      terms.forEach((label,i)=>{
        const x=X[i+1];
        text(x,94,label,15,rust);
        arrow(`M${x} 102V${y-3}`,2);
      });
    }
    const lower=training ? 282:30;
    if (training) {
      arrow('M150 254V272Q150 282 160 282H807Q817 282 817 272V257',1);
    } else {
      arrow('M118 64V40Q118 30 128 30H807Q817 30 817 40V62',1);
    }
    caption(467,lower,bypass,120);
    arrow(`M1050 ${y+h}V${H-44}Q1050 ${H-34} 1040 ${H-34}H102Q92 ${H-34} 92 ${H-44}V${y+h+3}`,1);
    caption(571,H-34,feedback,146);
    X.forEach((x,i)=>{
      block(i,x-w/2,y,w,h);
      if(i<4)arrow(`M${x+w/2+3} ${y+64}H${X[i+1]-w/2-4}`);
    });
  } else {
    const x=training?51:70, w=training?202:226, y=training?89:23, h=74, step=103, cx=x+w/2;
    if(training){
      rect(104,15,205,41,10,'#fff3e7','#f4c399');
      text(206.5,41,truth,15,rust,600);
      arrow('M309 36H349Q357 36 357 44V435',2,false);
      terms.forEach((label,i)=>{
        const cy=y+(i+1)*step+h/2;
        arrow(`M357 ${cy}H${x+w+3}`,2);
        text(305,cy-10,label,13.5,rust);
      });
    }
    const loop=training?15:21;
    arrow(`M${x} ${y+step*4+37}H${loop+6}Q${loop} ${y+step*4+37} ${loop} ${y+step*4+31}V${y+28}Q${loop} ${y+22} ${loop+6} ${y+22}H${x-3}`,1);
    const lane=training?34:45;
    arrow(`M${x} ${y+54}H${lane+6}Q${lane} ${y+54} ${lane} ${y+60}V${y+step*3+31}Q${lane} ${y+step*3+37} ${lane+6} ${y+step*3+37}H${x-3}`,1);
    names.forEach((_,i)=>{
      block(i,x,y+i*step,w,h);
      if(i<4)arrow(`M${cx} ${y+i*step+h+2}v23`);
    });
  }
  return parts.join('')+'</svg>';
}
