import { useId } from 'react';

const heights = { branch: 394, loop: 296, rip: 190, uml: 318, ordering: 178 };

function Box({ x, y, width, children }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-width / 2} y="-16" width={width} height="32" rx="5" />
    <text y="5">{children}</text>
  </g>;
}

function Decision({ y, children }) {
  return <g transform={`translate(142 ${y})`}>
    <path fill="#fff4de" d="M-71 0 0 -27 71 0 0 27Z" />
    <text y="5">{children}</text>
  </g>;
}

export default function RestoredDiagram({ block }) {
  const id = useId();
  const arrow = `url(#${id})`;
  const { kind, description } = block;
  return <figure className="restored-figure">
    <svg viewBox={`-5 0 370 ${heights[kind]}`} role="img" aria-label={description} textAnchor="middle" stroke="#42648c" strokeWidth="1.6" fill="#edf5ff">
      <defs><marker id={id} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
        <path d="M0 0 6 3.5 0 7" fill="none" stroke="#42648c" strokeWidth="1.2" />
      </marker></defs>
      {kind === 'branch' && <>
        <g fill="none" markerEnd={arrow}>
          <path d="M142 38V64" /><path d="M213 91H253" /><path d="M142 118V155" />
          <path d="M304 107V171H220" /><path d="M142 187V214" />
          <path d="M142 246V272" /><path d="M71 299H14V22H49" /><path d="M142 326V354" />
        </g>
        <Box x={142} y={22} width={186}>① POINTER = FALSE</Box>
        <Decision y={91}>② X &gt; K</Decision>
        <text x="233" y="82">참</text><text x="163" y="142">거짓</text>
        <rect x="253" y="68" width="102" height="46" rx="5" />
        <text x="304" y="87">③ POINTER</text><text x="304" y="105">= TRUE</text>
        <Box x={142} y={171} width={156}>④ X = X + 2</Box>
        <Box x={169} y={230} width={282}>⑤ CALL SUB(X, POINTER, RESULT)</Box>
        <Decision y={299}>⑥ RESULT &gt; 1</Decision>
        <text x="42" y="290">참</text><text x="163" y="345">거짓</text>
        <Box x={142} y={370} width={164}>⑦ PRINT RESULT</Box>
      </>}
      {kind === 'loop' && <>
        <g fill="none" markerEnd={arrow}>
          <path d="M142 38V57" /><path d="M142 111V126" /><path d="M142 180V198" />
          <path d="M142 230V257" /><path d="M182 273H332V84H213" />
          <path d="M71 153H24V273H102" /><path d="M71 84H32V38" />
        </g>
        <Box x={142} y={22} width={80}>①</Box><Decision y={84}>②</Decision><Decision y={153}>③</Decision>
        <Box x={142} y={214} width={80}>④</Box><Box x={142} y={273} width={80}>⑤</Box>
        <Box x={32} y={22} width={52}>⑥</Box>
      </>}
      {kind === 'rip' && <>
        <path fill="none" d="M27 146 106 36V146H27 M106 146 246 36V146H333L246 36" />
        {[[27,146,'A'],[106,36,'B'],[106,146,'D'],[246,36,'C'],[246,146,'E'],[333,146,'F']].map(([x,y,name]) =>
          <g key={name}><circle cx={x} cy={y} r="20" /><text x={x} y={y+5}>{name}</text></g>)}
        {[[51,84,2],[120,96,2],[66,166,1],[164,80,2],[231,96,1],[304,83,5],[289,166,2]].map(([x,y,cost]) =>
          <text key={x} x={x} y={y}>{cost}</text>)}
      </>}
      {kind === 'uml' && <>
        {[0, 119].map((y, i) => <g key={y} transform={`translate(0 ${y})`}>
          <text x="32" y="30">{i ? '②' : '①'}</text>
          <Box x={180} y={24} width={84}>차</Box>
          <path fill="none" d="M54 78V62H306V78 M180 78V40" />
          {i === 1 && <path fill="white" d="M180 40 171 55H189Z" />}
          {(i ? ['버스', '택시', '승용차'] : ['타이어', '바퀴', '엔진']).map((name, j) =>
            <Box key={name} x={54 + j*126} y={94} width={94}>{name}</Box>)}
        </g>)}
        <text x="24" y="282">③</text>
        <Box x={100} y={277} width={112}>텔레비전</Box>
        <path strokeDasharray="5 4" d="M156 277H241" markerEnd={arrow} />
        <Box x={292} y={277} width={102}>리모컨</Box>
      </>}
      {kind === 'ordering' && <>
        <path strokeDasharray="5 4" d="M114 45H246" markerEnd={arrow} />
        <path strokeDasharray="5 4" fill="none" d="M62 66V140H246" markerEnd={arrow} />
        <text x="155" y="130">«import»</text>
        {[[10,24,'ordering'],[246,24,'pricing'],[246,119,'products']].map(([x,y,name]) =>
          <g key={name} transform={`translate(${x} ${y})`}>
            <rect y="-12" width="40" height="12" /><rect width="104" height="42" /><text x="52" y="26">{name}</text>
          </g>)}
      </>}
    </svg>
    <details><summary>그림을 글로 보기</summary>{description}</details>
  </figure>;
}
