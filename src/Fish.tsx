import { elbowFor, monkPose, SHOULDER } from './monkMotion';
import { useMonkMotion } from './useMonkMotion';

type Props = { pulse: number; combo: number; active: boolean; cycle: number; reducedMotion: boolean; onDrawn: () => void };
const outline = '#503523';

export function Fish({ pulse, combo, active, cycle, reducedMotion, onDrawn }: Props) {
  const { draw, impact, reduce } = useMonkMotion(active, cycle, pulse, reducedMotion, onDrawn);
  const { hand, mallet, holding } = monkPose(draw, impact);
  const elbow = elbowFor(hand);
  const sleeve = `M${SHOULDER.x} ${SHOULDER.y} L${elbow.x} ${elbow.y} L${hand.x} ${hand.y}`;
  const comboActive = combo >= 3;
  return (
    <svg className="fish-art monk-art" viewBox="0 0 280 184" fill="none" aria-hidden="true"
      data-active={active} data-draw={draw.toFixed(4)} data-impact={impact.toFixed(4)} data-reduced={reduce} data-holding={holding}>
      <defs>
        <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff3d9"/><stop offset="1" stopColor="#f7d7a7"/></linearGradient>
        <linearGradient id="robe" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#7e8179"/><stop offset="1" stopColor="#4d5755"/></linearGradient>
        <linearGradient id="saffron" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#ffd47e"/><stop offset="1" stopColor="#e6a44c"/></linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#efbd74"/><stop offset="1" stopColor="#b9773e"/></linearGradient>
        <linearGradient id="cushion" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ad92bb"/><stop offset="1" stopColor="#78678e"/></linearGradient>
        <radialGradient id="monk-aura"><stop stopColor="#fbd28b" stopOpacity=".38"/><stop offset="1" stopColor="#fbd28b" stopOpacity="0"/></radialGradient>
      </defs>
      {comboActive && <ellipse cx="164" cy="90" rx="120" ry="84" fill="url(#monk-aura)"/>}
      {/* Sitting cushion and cross-legged robes. */}
      <ellipse cx="181" cy="169" rx="68" ry="12" fill="#1f241e" opacity=".2"/>
      <path d="M116 166Q122 151 151 148H211Q240 150 251 166Q227 177 183 178Q139 177 116 166Z" fill="url(#cushion)" stroke={outline} strokeWidth="2.2" strokeLinejoin="round"/>
      <g stroke={outline} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M149 76Q134 80 126 102L118 142Q125 156 154 159H212Q239 153 239 140L229 106Q224 83 202 77Z" fill="url(#robe)"/>
        <path d="M153 79Q165 98 181 101L209 77L222 88Q206 115 204 145L231 148Q222 159 194 159H141L151 121L158 103Z" fill="url(#saffron)"/>
        <path d="M203 78L217 83L205 111L195 103Z" fill="#eeb466"/>
        <path d="M149 134Q173 140 199 131" stroke="#a66b38" strokeWidth="1.5"/>
        <path d="M139 147Q161 139 184 149Q205 141 228 147Q239 155 227 162Q208 169 183 164Q158 169 139 162Q128 156 139 147Z" fill="#606965"/>
        <path d="M155 153Q169 157 183 154M183 154Q200 157 213 151" stroke="#454e4c" strokeWidth="1.5"/>
      </g>
      {/* Round peaceful face, soft cheeks and ears. */}
      <g stroke={outline} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M137 42Q126 36 125 48Q125 59 137 58M219 42Q231 36 232 48Q232 59 219 58" fill="url(#skin)"/>
        <path d="M135 44C135 15 151 4 178 4C205 4 221 15 221 44C221 70 202 86 178 87C154 86 135 70 135 44Z" fill="url(#skin)"/>
        <path d="M146 24Q159 11 181 12" stroke="#fff9e9" strokeWidth="3"/>
        <path d="M151 36Q157 32 164 35M192 35Q199 32 205 36" stroke="#755137" strokeWidth="2"/>
        <path d="M152 50Q158 59 165 50M192 50Q199 59 205 50" stroke="#60402d" strokeWidth="2.8"/>
        <path d="M177 55Q175 59 179 59" stroke="#b57e56" strokeWidth="1.8"/>
        <path d="M168 68Q178 75 188 68" stroke="#74492d" strokeWidth="2.1"/>
      </g>
      <ellipse cx="148.5" cy="58" rx="8" ry="4.5" fill="#eba995" opacity=".72"/>
      <ellipse cx="207.5" cy="58" rx="8" ry="4.5" fill="#eba995" opacity=".72"/>
      {/* Fixed prayer hand, prayer beads and right sleeve. */}
      <g stroke={outline} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M225 95Q232 112 215 127Q201 138 188 121L183 107L197 99L206 112L213 99Z" fill="#66726a"/>
        <path d="M184 116Q177 110 177 98L177 86Q177 82 180 82Q183 82 184 86L188 97L188 87Q188 83 191 84Q194 85 195 91L197 107Q196 117 190 119Z" fill="url(#skin)"/>
        <path d="M184 94L187 108M190 96L191 107" stroke="#aa7952" strokeWidth="1.4"/>
        <path d="M180 116Q171 130 179 141Q187 150 194 135Q197 129 192 120" stroke="#704c31" strokeWidth="2"/>
        {[[178,120],[175,125],[175,131],[178,137],[183,141],[188,138],[192,133],[193,127]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.65" fill="#95623c" strokeWidth="1"/>)}
        <path d="M183 142L180 153L186 149L190 152L188 142" fill="#9b73ab"/>
      </g>
      {/* Animated bent sleeve. The hand and mallet share one grip location. */}
      <path d={sleeve} stroke={outline} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={sleeve} stroke="url(#robe)" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={`M${elbow.x+3} ${elbow.y-5} L${hand.x+2} ${hand.y-5}`} stroke="#93a093" opacity=".45" strokeWidth="2.2" strokeLinecap="round"/>
      <g transform={`translate(${mallet.x} ${mallet.y}) rotate(${mallet.angle})`} stroke={outline} strokeWidth="2" strokeLinejoin="round">
        <rect x="-49" y="-3.7" width="61" height="7.4" rx="3.7" fill="#c58d4b"/>
        <path d="M-39 -1.5H8" stroke="#f1c38b" strokeWidth="1.4" strokeLinecap="round"/>
        <circle cx="-51" cy="0" r="9" fill="url(#wood)"/>
        <path d="M-55 -4Q-52 -7 -48 -5" stroke="#ffdb9c" strokeWidth="1.6" strokeLinecap="round"/>
      </g>
      <g transform={`translate(${hand.x} ${hand.y}) rotate(${holding ? mallet.angle : -18})`} stroke={outline} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-7 -4Q-7 -10 0 -8Q8 -9 10 -2L9 4Q5 10 -2 7Q-8 6 -7 -4Z" fill="url(#skin)"/>
        {holding ? <path d="M-4 -3Q-1 1 3 -2M-3 1Q0 5 4 1" stroke="#a57850" strokeWidth="1.2"/> : <path d="M-3 0L3 3M0 -3L6 0" stroke="#a57850" strokeWidth="1.2"/>}
      </g>
      {/* The fish is in front of the stored mallet, naturally occluding the head/shaft as it slides out. */}
      <ellipse cx="66" cy="166" rx="47" ry="10" fill="#1f241e" opacity=".2"/>
      <path d="M27 161Q26 149 48 147H84Q107 148 108 160Q100 172 67 172Q34 172 27 161Z" fill="url(#cushion)" stroke={outline} strokeWidth="2.2"/>
      <g transform={`translate(66 157) scale(${1+impact*.015} ${1-impact*.035}) translate(-66 -157)`} stroke={outline} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 132Q21 116 38 104Q55 91 74 99Q89 104 97 116Q106 116 109 124Q113 133 103 140Q93 151 74 156Q40 163 27 144Z" fill="url(#wood)"/>
        <path d="M31 117Q45 103 62 106" stroke="#ffdc9a" strokeWidth="2.7"/>
        <path d="M31 130Q55 145 87 132Q95 129 100 131" stroke="#704426" strokeWidth="5"/>
        <path d="M32 136Q63 151 86 139" stroke="#e4aa67" strokeWidth="1.6"/>
        <path d="M42 114Q48 120 55 114M55 111Q61 117 68 111M68 114Q74 120 81 114" stroke="#a66c3a" strokeWidth="1.3"/>
        <circle cx="89" cy="131" r="3.5" fill="#704426" stroke="none"/>
      </g>
      {impact>.7 && <g stroke="#ffcc78" strokeWidth="2" strokeLinecap="round" opacity={impact}>
        <path d="M48 96L42 89M64 90L63 81M79 93L85 86"/>
      </g>}
      {comboActive && <g fill="#f9c777">
        <path d="M25 80l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><path d="M249 59l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
        <circle cx="113" cy="32" r="2.3"/>
      </g>}
    </svg>
  );
}
