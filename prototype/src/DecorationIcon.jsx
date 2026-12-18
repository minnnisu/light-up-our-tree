import React from 'react';
import { WISH_KIND } from './wish.js';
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
  const { size: [width, height], round, pattern, accent, lid, ribbon, illuminated, glow } = wrap;
  const w = hangs ? 38 : Math.min(48, width * 59);
  const h = hangs ? 26 : Math.min(37, height * 46);
  const x = (64 - w) / 2;
  const y = 54 - h;
  const body = round
    ? <path d={`M${x} ${y}h${w}v${h}q${-w / 2} 11 ${-w} 0Z`}/>
    : <rect x={x} y={y} width={w} height={h + 5} rx="3"/>;

  return <g>
    <defs>
      <clipPath id={clipId}>{body}</clipPath>
      {glow && <radialGradient id={`${clipId}-glow`}>
        <stop offset="28%" stopColor="#fff"/>
        <stop offset="67%" stopColor={glow}/>
        <stop offset="100%" stopColor="currentColor"/>
      </radialGradient>}
    </defs>
    <g fill={glow ? `url(#${clipId}-glow)` : 'currentColor'}>{body}</g>
    <OrnamentPattern {...{ clipId, pattern, accent, x, y, w, h }}/>
    {illuminated && [[.2, .26], [.78, .2], [.25, .67], [.8, .73]].map(([u, v]) =>
      <circle key={u} cx={x + w * u} cy={y + h * v} r="1.5" fill="#ffcf76"/>)}
    {round
      ? <ellipse cx="32" cy={y} rx={w / 2 + 2} ry="5" fill={lid}/>
      : <rect x={glow ? x : x - 2} y={y - 3} width={glow ? w : w + 4} height="8" rx="2" fill={lid}/>}
    {round
      ? <path d={`M29 ${y - 4}h6v8h-6z`} fill={ribbon}/>
      : <path d={`M${glow ? 28 : 29} ${y - 3}h${glow ? 8 : 6}v${h + 8}H${glow ? 28 : 29}z`} fill={ribbon}/>}
    <path d="M32 0C18 1 19-12 32 0C45-12 46 1 32 0" transform={`translate(0 ${y - 3})`}
      fill="none" stroke={ribbon} strokeWidth={glow ? 4 : 3} strokeLinejoin="round"/>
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
    </g> : id.startsWith('ball-') ? <g>
      <path d="M29 9h6v8h-6z" fill="#b8a16e"/>
      <circle cx="32" cy="35" r="21" fill="currentColor"/>
      <ellipse cx="25" cy="27" rx="7" ry="9" fill="#fff" opacity=".43"/>
      <path d="M24 19q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7Z" fill="#fff" opacity=".82"/>
      {item.glitter && <g fill="#fff7e4">
        <circle cx="36" cy="20" r="1"/><circle cx="42" cy="27" r="1.5"/>
        <circle cx="32" cy="34" r="1"/><circle cx="45" cy="38" r="1"/>
        <circle cx="19" cy="38" r="1.4"/><circle cx="36" cy="44" r="1.6"/>
        <circle cx="25" cy="48" r="1"/>
      </g>}
      <path d="M20 49q20 9 29-14" fill="none" stroke="#584e3e" opacity=".16" strokeWidth="4"/>
    </g> :
    id===WISH_KIND ? <g>
      <path d="M32 6v9" stroke="#b89654" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="32" cy="35" r="21" fill="currentColor"/>
      <circle cx="32" cy="35" r="17" fill="none" stroke="#ad8843" strokeWidth="2" strokeDasharray="2 4"/>
      <path d="M25 31h14m-14 5h11m-11 5h14" stroke="#50362a" strokeWidth="2" strokeLinecap="round"/>
    </g> :
    id==='tree-candy-cane' ? <g fill="none" strokeLinecap="round">
      <path d="M22 53V23a12 12 0 0 1 24 0v5" stroke="#f0e9da" strokeWidth="10"/>
      <path d="m18 45 8-5m-8-7 8-5m-7-8 9 1m3-10 5 7m7-1-4 8" stroke="currentColor" strokeWidth="4"/>
    </g> :
    id==='tree-bell' ? <g>
      <path d="M32 8v9" stroke="#b8a16e" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="32" cy="49" r="6" fill="#b9954c"/>
      <path d="M32 15c-10 0-13 7-14 16-1 8-4 11-7 15h42c-3-4-6-7-7-15-1-9-4-16-14-16Z" fill="currentColor"/>
      <path d="M24 33c0-6 2-10 5-12" fill="none" stroke="#fff3ca" strokeWidth="3" strokeLinecap="round"/>
      <path d="M12 46h40" stroke="#b9954c" strokeWidth="3" strokeLinecap="round"/>
    </g> :
    id==='tree-ribbon' ? <g fill="currentColor">
      <path d="M24 28h16l9 25-10-4-4 7-3-21-3 21-4-7-10 4Z"/>
      <path d="M31 25C12 5 4 18 8 29c3 9 16 7 23 2m2-6C52 5 60 18 56 29c-3 9-16 7-23 2" stroke="#a57b36" strokeWidth="2"/>
      <rect x="26" y="22" width="12" height="13" rx="4" stroke="#f8dea0" strokeWidth="2"/>
    </g> :
    id==='tree-gingerbread' ? <g>
      <path d="M26 24C16 7 48 7 38 24c25-2 22 15 3 10 0 8 14 18 3 21-5 2-10-6-12-10-2 4-7 12-12 10-11-3 3-13 3-21-19 5-22-12 3-10Z" fill="currentColor"/>
      <g fill="#fff3de">
        <circle cx="28" cy="18" r="1.6"/><circle cx="36" cy="18" r="1.6"/>
        <circle cx="32" cy="31" r="1.8"/><circle cx="32" cy="37" r="1.8"/>
      </g>
      <path d="M28 22q4 4 8 0" fill="none" stroke="#fff3de" strokeWidth="1.5" strokeLinecap="round"/>
    </g> :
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
    item.wrap ? <>{item.hangs && <path d="M33 24C20 6 41 1 35 23" fill="none" stroke="#b49357" strokeWidth="2"/>}<GiftIcon wrap={item.wrap} hangs={item.hangs}/></> : null}
  </svg>;
}
