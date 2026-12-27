/** Original artwork: a poodle mid-treatment, peeking out from under one cucumber slice. */
const Slice = ({ x, y, r = 25 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 25})`}>
    <circle r="25" fill="#4f8a3c" /><circle r="21.500" fill="#d9efb4" /><circle r="13" fill="#eaf7d0" />
    {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy="-9" rx="2" ry="3.800" fill="#a9cf7c" transform={`rotate(${a})`} />)}
  </g>
);
const Dots = ({ c, fill }: { c: number[][]; fill: string }) => <g fill={fill}>{c.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>;

export function SpaDog() {
  return (
    <svg className="dog" viewBox="0 0 520 400" role="img" aria-label="A pampered poodle in a bubble bath, with a towel on her head and a cucumber slice over one eye">
      <g fill="#fff" fillOpacity=".75" stroke="#ffb58f" strokeWidth="2.500">
        <circle className="bub" cx="82" cy="150" r="17" /><circle className="bub b2" cx="440" cy="112" r="22" /><circle className="bub b3" cx="122" cy="88" r="10" /><circle className="bub b3" cx="474" cy="182" r="11" /><circle className="bub" cx="52" cy="216" r="9" />
      </g>
      {/* ears */}
      <Dots fill="#e2a06c" c={[[160, 190, 32], [148, 226, 36], [160, 262, 32], [360, 190, 32], [372, 226, 36], [360, 262, 32]]} />
      {/* neck and head */}
      <Dots fill="#f3bf90" c={[[260, 300, 62], [218, 296, 38], [302, 296, 38]]} />
      <ellipse cx="260" cy="208" rx="92" ry="86" fill="#f7cda4" />
      {/* towel */}
      <path d="M166 172c-8-60 38-112 96-112 62 0 104 50 94 112-52-34-136-36-190 0z" fill="#fff" />
      <path d="M234 66c-14-32 8-58 44-54 38 4 50 36 30 62-20 14-54 10-74-8z" fill="#fff" />
      <path d="M166 172c54-36 138-34 190 0l-3 20c-52-30-132-32-184 0z" fill="#ff5c00" />
      <path d="M206 128c22-36 58-52 98-48M246 122c18-20 44-28 76-22M262 50c8-14 26-18 38-8" fill="none" stroke="#f0d9cb" strokeWidth="5" strokeLinecap="round" />
      {/* covered eye, then the eye of the insured */}
      <Slice x={218} y={214} r={27} />
      <g>
        <ellipse cx="304" cy="214" rx="17" ry="20" fill="#2a1a12" /><circle cx="310" cy="206" r="6.500" fill="#fff" /><circle cx="299" cy="222" r="3" fill="#fff" fillOpacity=".7" />
        <path d="M287 203c8-14 26-16 36-3M318 196l10-9M323 203l13-5M308 191l5-11" fill="none" stroke="#2a1a12" strokeWidth="4.500" strokeLinecap="round" />
      </g>
      {/* muzzle */}
      <Dots fill="#fff1e3" c={[[242, 256, 27], [278, 256, 27], [260, 268, 24]]} />
      <path d="M243 238c4-9 30-9 34 0 3 9-9 19-17 19s-20-10-17-19z" fill="#2a1a12" /><ellipse cx="254" cy="239" rx="5" ry="2.500" fill="#fff" fillOpacity=".55" />
      <path d="M260 257v9M260 266c-6 11-20 12-27 3M260 266c6 11 20 12 27 3" fill="none" stroke="#2a1a12" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="192" cy="250" rx="14" ry="9" fill="#ff9a7a" fillOpacity=".55" /><ellipse cx="328" cy="250" rx="14" ry="9" fill="#ff9a7a" fillOpacity=".55" />
      {/* lifted paw with the other slice */}
      <path d="M392 322c4-34 4-56 14-84" stroke="#f3bf90" strokeWidth="38" strokeLinecap="round" fill="none" />
      <Slice x={424} y={196} r={27} />
      <Dots fill="#f7cda4" c={[[410, 238, 28], [390, 220, 13], [407, 212, 13], [426, 217, 13]]} />
      <g fill="#ff5c00"><ellipse cx="387" cy="211" rx="6" ry="7.500" /><ellipse cx="406" cy="202" rx="6" ry="7.500" /><ellipse cx="427" cy="207" rx="6" ry="7.500" /></g>
      {/* foam and tub */}
      <Dots fill="#fff" c={[[110, 316, 28], [150, 304, 32], [198, 310, 30], [244, 318, 28], [290, 312, 30], [336, 306, 32], [382, 314, 30], [418, 320, 24]]} />
      <Dots fill="#fff1e8" c={[[132, 318, 15], [222, 322, 16], [312, 322, 16], [400, 326, 13]]} />
      <path d="M76 326h368c6 0 10 4 10 10s-4 10-10 10h-6c-10 34-36 46-72 46H154c-36 0-62-12-72-46h-6c-6 0-10-4-10-10s4-10 10-10z" fill="#ff5c00" />
      <path d="M76 326h368c6 0 10 4 10 10s-4 10-10 10H76c-6 0-10-4-10-10s4-10 10-10z" fill="#ff8a4a" />
      {/* resting paw */}
      <Dots fill="#f7cda4" c={[[128, 322, 24], [112, 336, 12], [129, 341, 12], [146, 336, 12]]} /><g fill="#d14600"><ellipse cx="111" cy="342" rx="5.500" ry="6.500" /><ellipse cx="129" cy="348" rx="5.500" ry="6.500" /><ellipse cx="147" cy="342" rx="5.500" ry="6.500" /></g>
    </svg>
  );
}
