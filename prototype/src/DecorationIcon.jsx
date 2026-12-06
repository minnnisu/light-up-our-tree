import React from 'react';
function GiftIcon({ wrap }) {
  const clipId = React.useId();
  const { size: [width, height], round, pattern, accent, lid, ribbon } = wrap;
  const w = width * 59;
  const h = height * 46;
  const x = (64 - w) / 2;
  const y = 54 - h;
  const body = round
    ? <path d={`M${x} ${y}h${w}v${h}q${-w / 2} 11 ${-w} 0Z`}/>
    : <rect x={x} y={y} width={w} height={h + 5} rx="3"/>;

  return <g>
    <defs><clipPath id={clipId}>{body}</clipPath></defs>
    <g fill="currentColor">{body}</g>
    <g clipPath={`url(#${clipId})`} fill={accent}>
      {pattern === 'dots' && [19, 29, 39, 49].map((dotX, column) =>
        [31, 42, 53].map(dotY => <circle key={`${dotX}-${dotY}`} cx={dotX} cy={dotY - column % 2 * 4} r="2.6"/>))}
      {(pattern === 'plaid' || pattern === 'stripes') && [9, 17, 25, 33, 41, 49, 57].map(stripeX =>
        <rect key={stripeX} x={stripeX} y={y} width="3" height={h + 5}/>)}
      {pattern === 'plaid' && [43, 50, 57].map(stripeY =>
        <rect key={stripeY} x={x} y={stripeY} width={w} height="2.5" opacity=".65"/>)}
    </g>
    {round
      ? <ellipse cx="32" cy={y} rx={w / 2 + 2} ry="5" fill={lid}/>
      : <rect x={x - 2} y={y - 3} width={w + 4} height="8" rx="2" fill={lid}/>}
    {round
      ? <path d={`M29 ${y - 4}h6v8h-6z`} fill={ribbon}/>
      : <path d={`M29 ${y - 3}h6v${h + 8}h-6z`} fill={ribbon}/>}
    <path d="M32 0C18 1 19-12 32 0C45-12 46 1 32 0" transform={`translate(0 ${y - 3})`}
      fill="none" stroke={ribbon} strokeWidth="3" strokeLinejoin="round"/>
  </g>;
}

export function DecorationIcon({item}) {
  const id=item.id, star='32,7 39,23 57,25 44,37 47,55 32,46 17,55 20,37 7,25 25,23';
  return <svg className="decoration-icon" viewBox="0 0 64 64" aria-hidden="true" style={{color:item.color}}>
    {id.startsWith('plush-') ? <g>
      <g fill="currentColor"><ellipse cx="32" cy="44" rx="17" ry="17"/><ellipse cx="16" cy="44" rx="6" ry="11"/><ellipse cx="48" cy="44" rx="6" ry="11"/><ellipse cx="21" cy="56" rx="10" ry="6"/><ellipse cx="43" cy="56" rx="10" ry="6"/><ellipse cx="21" cy={id==='plush-bunny'?13:17} rx="7" ry={id==='plush-bunny'?13:7}/><ellipse cx="43" cy={id==='plush-bunny'?13:17} rx="7" ry={id==='plush-bunny'?13:7}/><ellipse cx="32" cy="28" rx="19" ry="16"/></g>
      {id==='plush-deer'&&<path d="M23 16 19 4m1 5-7-4m28 11 4-12m-1 5 7-4" stroke="#927759" strokeWidth="3" strokeLinecap="round"/>}
      <ellipse cx="32" cy="46" rx="11" ry="10" fill="#f4eee2"/><ellipse cx="32" cy="33" rx="10" ry="7" fill="#f4eee2"/><g fill="#453c34"><circle cx="25" cy="26" r="1.8"/><circle cx="39" cy="26" r="1.8"/><ellipse cx="32" cy="31" rx="2.7" ry="2"/></g><path d="M32 33v3m-3 0q3 3 6 0" stroke="#453c34" fill="none"/><path d="M19 39q13 6 26 0m-5 2-1 11" stroke="#526554" fill="none" strokeWidth="5"/>
    </g> : id.startsWith('ball-') ? <><path d="M29 9h6v8h-6z" fill="#b8a16e"/><circle cx="32" cy="35" r="21" fill="currentColor"/><ellipse cx="25" cy="27" rx="7" ry="9" fill="#fff" opacity=".30"/><path d="M20 49q20 9 29-14" fill="none" stroke="#584e3e" opacity=".16" strokeWidth="4"/></> :
    id==='garland' ? <g fill="none" strokeLinecap="round">
      <path d="M8 20Q32 38 56 20" stroke="currentColor" strokeWidth="6"/>
      <path d="M11 23l-1 8m7-5-1 9m7-7-1 9m7-8v9m7-9v9m6-10 1 9m5-11 1 9m5-12 1 8" stroke="#e5bb73" strokeWidth="2.6"/>
      <path d="M8 18Q32 36 56 18" stroke="#f3d58b" strokeWidth="2"/>
    </g> :
    id==='ribbon' ? <g fill="currentColor"><path d="M31 29C5 3 2 40 29 34L18 55l13-5 4-17 9 22 10-2-15-20C66 42 61 3 35 29Z"/><circle cx="33" cy="30" r="6" fill="#c6aa6d"/></g> :
    id==='pinecone' ? <g fill="currentColor" stroke="#b99b76" strokeWidth="1.5"><ellipse cx="32" cy="34" rx="16" ry="23"/>{[20,29,38,47].map(y=><path key={y} d={`M18 ${y}l9 6 5-6 6 6 9-6`}/>)}</g> :
    ['topper','paper-star','star-light'].includes(id) ? <><path d="M32 0v12" stroke="#b8a16e"/><polygon points={star} fill="currentColor" stroke={id==='star-light'?'#fff1a8':'none'} strokeWidth="3" strokeLinejoin="round"/><path d="M32 7v29l25-11-25 21-15 9 15-19L7 25" fill="#fff" opacity=".2"/></> :
    id==='snowflake' ? <g stroke="#628477" strokeWidth="2.4" strokeLinecap="round">{[0,60,120].map(a=><g key={a} transform={`rotate(${a} 32 32)`}><path d="M32 6v52M24 12l8 8 8-8M24 52l8-8 8 8"/></g>)}</g> :
    id==='hanging' ? <><path d="M32 2v29" stroke="#b49b66"/><path d="M28 28h8v5h-8" fill="#b49b66"/><circle cx="32" cy="45" r="14" fill="currentColor"/><path d="M22 43l10-8 10 8-10 10Z" fill="#fff" opacity=".35"/></> :
    id==='led'||id==='curtain' ? <g stroke="#b8a16e" fill="#ffe7a0" strokeWidth="1.5">{id==='led'?<><path d="M5 15Q32 65 59 15" fill="none"/>{[[9,23],[18,35],[32,41],[46,35],[55,23]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4"/>)}</>:<><path d="M7 9h50"/>{[11,21,32,43,53].map((x,i)=><g key={x}><path d={`M${x} 9v${i%2?36:46}`}/>{[22,34,46].map(y=><circle key={y} cx={x} cy={y} r="3"/>)}</g>)}</>}</g> :
    item.wrap ? <GiftIcon wrap={item.wrap}/> : null}
  </svg>;
}
