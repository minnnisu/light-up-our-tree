import React from 'react';
function OrnamentPattern({ clipId, pattern, accent, x, y, w, h }) {
  return (
      <g clipPath={`url(#${clipId})`} fill={accent}>
        {pattern === 'dots' && [19, 29, 39, 49].map((dotX, column) =>
          [31, 42, 53].map(dotY => <circle key={`${dotX}-${dotY}`} cx={dotX} cy={dotY - column % 2 * 4} r="2.6"/>))}
        {(pattern === 'plaid' || pattern === 'stripes') && [9, 17, 25, 33, 41, 49, 57].map(stripeX =>
          <rect key={stripeX} x={stripeX} y={y} width="3" height={h + 5}/>)}
        {pattern === 'plaid' && [43, 50, 57].map(stripeY =>
          <rect key={stripeY} x={x} y={stripeY} width={w} height="2.5" opacity=".65"/>)}
      </g>
  );
}

function GiftIcon({ wrap, hangs }) {
  const clipId = React.useId();
  const { size: [width, height], round, pattern, accent, lid, ribbon } = wrap;
  const w = hangs ? 38 : width * 59;
  const h = hangs ? 26 : height * 46;
  const x = (64 - w) / 2;
  const y = 54 - h;
  const body = round
    ? <path d={`M${x} ${y}h${w}v${h}q${-w / 2} 11 ${-w} 0Z`}/>
    : <rect x={x} y={y} width={w} height={h + 5} rx="3"/>;

  return <g>
    <defs><clipPath id={clipId}>{body}</clipPath></defs>
    <g fill="currentColor">{body}</g>
    <OrnamentPattern {...{ clipId, pattern, accent, x, y, w, h }}/>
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

function StockingIcon({ item }) {
  const clipId = React.useId();
  const body = 'M21 21h25c-2 11-1 17 2 25 3 8-7 13-21 15-11 1-17-2-17-8 0-5 4-8 13-11z';
  return <g>
    <defs><clipPath id={clipId}><path d={body}/></clipPath></defs>
    <path d="M32 18C21 4 35 1 36 16" fill="none" stroke="#c6aa6d" strokeWidth="3"/>
    <path d={body} fill="currentColor"/>
    <OrnamentPattern clipId={clipId} pattern={item.pattern} accent={item.accent} x={9} y={21} w={42} h={41}/>
    <rect x="18" y="15" width="31" height="12" rx="5" fill="#f0e9da"/>
  </g>;
}

export function DecorationIcon({item}) {
  const id=item.id, star='32,7 39,23 57,25 44,37 47,55 32,46 17,55 20,37 7,25 25,23';
  return <svg className="decoration-icon" viewBox="0 0 64 64" aria-hidden="true" style={{color:item.color}}>
    {id.startsWith('plush-') ? <g>
      <g fill="currentColor"><ellipse cx="32" cy="44" rx="17" ry="17"/><ellipse cx="16" cy="44" rx="6" ry="11"/><ellipse cx="48" cy="44" rx="6" ry="11"/><ellipse cx="21" cy="56" rx="10" ry="6"/><ellipse cx="43" cy="56" rx="10" ry="6"/><ellipse cx="21" cy={id==='plush-bunny'?13:17} rx="7" ry={id==='plush-bunny'?13:7}/><ellipse cx="43" cy={id==='plush-bunny'?13:17} rx="7" ry={id==='plush-bunny'?13:7}/><ellipse cx="32" cy="28" rx="19" ry="16"/></g>
      {id==='plush-deer'&&<path d="M23 16 19 4m1 5-7-4m28 11 4-12m-1 5 7-4" stroke="#927759" strokeWidth="3" strokeLinecap="round"/>}
      <ellipse cx="32" cy="46" rx="11" ry="10" fill="#f4eee2"/><ellipse cx="32" cy="33" rx="10" ry="7" fill="#f4eee2"/><g fill="#453c34"><circle cx="25" cy="26" r="1.8"/><circle cx="39" cy="26" r="1.8"/><ellipse cx="32" cy="31" rx="2.7" ry="2"/></g><path d="M32 33v3m-3 0q3 3 6 0" stroke="#453c34" fill="none"/><path d="M19 39q13 6 26 0m-5 2-1 11" stroke="#526554" fill="none" strokeWidth="5"/>
    </g> : id.startsWith('ball-') ? <><path d="M29 9h6v8h-6z" fill="#b8a16e"/><circle cx="32" cy="35" r="21" fill="currentColor"/><ellipse cx="25" cy="27" rx="7" ry="9" fill="#fff" opacity=".43"/><path d="M20 49q20 9 29-14" fill="none" stroke="#584e3e" opacity=".16" strokeWidth="4"/></> :
    id.startsWith('tree-stocking') ? <StockingIcon item={item}/> :
    id==='pinecone' ? <g fill="currentColor" stroke="#b99b76" strokeWidth="1.5"><ellipse cx="32" cy="34" rx="16" ry="23"/>{[20,29,38,47].map(y=><path key={y} d={`M18 ${y}l9 6 5-6 6 6 9-6`}/>)}</g> :
    ['topper','paper-star','star-light'].includes(id) ? <><path d="M32 0v12" stroke="#b8a16e"/><polygon points={star} fill="currentColor" stroke={id==='star-light'?'#fff1a8':'none'} strokeWidth="3" strokeLinejoin="round"/><path d="M32 7v29l25-11-25 21-15 9 15-19L7 25" fill="#fff" opacity=".2"/></> :
    id==='snowflake'||id==='tree-snowflake' ? <g fill="none"
      stroke={id==='tree-snowflake'?'#fff8e4':'#628477'} strokeWidth={id==='tree-snowflake'?3.4:2.4}
      strokeLinecap="round" style={id==='tree-snowflake'?{filter:'drop-shadow(0 0 2px #a66f22)'}:undefined}>
      {[0,60,120].map(a=><path key={a} transform={`rotate(${a} 32 32)`} d="M32 6v52M24 12l8 8 8-8M24 52l8-8 8 8"/>)}
    </g> :
    id==='tree-icicle' ? <g>
      <path d="M32 8v8" fill="none" stroke="#8295a2" strokeWidth="2" strokeLinecap="round"/>
      <path d="M24 18l8-4 8 4-3 17-5 23-6-23Z" fill="currentColor" stroke="#8295a2" strokeWidth="1.5" strokeLinejoin="round"/>
      <path d="M32 14l1 17-1 27 5-23 3-17Z" fill="#aac9e0"/>
      <path d="m27 19 2 13" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
    </g> :
    id==='hanging' ? <><path d="M32 2v29" stroke="#b49b66"/><path d="M28 28h8v5h-8" fill="#b49b66"/><circle cx="32" cy="45" r="14" fill="currentColor"/><path d="M22 43l10-8 10 8-10 10Z" fill="#fff" opacity=".35"/></> :
    id==='led' ? <g stroke="#b8a16e" fill="#ffe7a0" strokeWidth="1.5"><path d="M5 15Q32 65 59 15" fill="none"/>{[[9,23],[18,35],[32,41],[46,35],[55,23]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4"/>)}</g> :
    item.wrap ? <>{item.hangs && <path d="M33 24C20 6 41 1 35 23" fill="none" stroke="#b49357" strokeWidth="2"/>}<GiftIcon wrap={item.wrap} hangs={item.hangs}/></> : null}
  </svg>;
}
