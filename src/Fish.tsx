import { elbowFor, monkPose, SHOULDER, MALLET_HEAD_OFFSET } from './monkMotion';
import { useMonkMotion } from './useMonkMotion';

type Props = { pulse: number; combo: number; active: boolean; cycle: number; reducedMotion: boolean; onDrawn: () => void };
const ink = '#48313a';

export function Fish({ pulse, combo, active, cycle, reducedMotion, onDrawn }: Props) {
  const { draw, impact, reduce } = useMonkMotion(active, cycle, pulse, reducedMotion, onDrawn);
  const { hand, mallet, holding } = monkPose(draw, impact);
  const elbow = elbowFor(hand);
  // Round the cloth over the elbow, while the underlying joint and grip remain fixed.
  const before = { x: elbow.x + (SHOULDER.x-elbow.x)*.22, y: elbow.y + (SHOULDER.y-elbow.y)*.22 };
  const after = { x: elbow.x + (hand.x-elbow.x)*.25, y: elbow.y + (hand.y-elbow.y)*.25 };
  const sleeve = `M${SHOULDER.x} ${SHOULDER.y} L${before.x} ${before.y} Q${elbow.x} ${elbow.y} ${after.x} ${after.y} L${hand.x} ${hand.y}`;
  const cuffAngle = Math.atan2(hand.y-elbow.y,hand.x-elbow.x)*180/Math.PI;
  const comboActive = combo >= 3;
  return (
    <svg className="fish-art monk-art" viewBox="0 0 280 184" fill="none" aria-hidden="true"
      data-active={active} data-draw={draw.toFixed(4)} data-impact={impact.toFixed(4)} data-reduced={reduce} data-holding={holding}>
      <defs>
        <radialGradient id="face" cx="37%" cy="26%" r="77%"><stop stopColor="#fff8e1"/><stop offset=".48" stopColor="#f8dcaa"/><stop offset=".84" stopColor="#e2a06c"/><stop offset="1" stopColor="#ac6250"/></radialGradient>
        <linearGradient id="skin" x1="15%" y1="0%" x2="85%" y2="100%"><stop stopColor="#fff2d6"/><stop offset=".52" stopColor="#eec090"/><stop offset="1" stopColor="#ad664d"/></linearGradient>
        <radialGradient id="cheek"><stop stopColor="#ef8474" stopOpacity=".7"/><stop offset="1" stopColor="#ed9879" stopOpacity="0"/></radialGradient>
        <linearGradient id="robe" x1="10%" y1="0%" x2="96%" y2="95%"><stop stopColor="#8298a3"/><stop offset=".35" stopColor="#536c7e"/><stop offset=".72" stopColor="#354659"/><stop offset="1" stopColor="#213142"/></linearGradient>
        <linearGradient id="fold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b6c5ce"/><stop offset=".5" stopColor="#748d9b"/><stop offset="1" stopColor="#395366"/></linearGradient>
        <linearGradient id="gold" x1="8%" y1="0%" x2="80%" y2="93%"><stop stopColor="#fff0ad"/><stop offset=".36" stopColor="#f0b85c"/><stop offset=".69" stopColor="#cc8132"/><stop offset="1" stopColor="#8f4628"/></linearGradient>
        <linearGradient id="trim" x1="0%" y1="0%" x2="95%" y2="100%"><stop stopColor="#fff0b1"/><stop offset=".48" stopColor="#ce8b47"/><stop offset="1" stopColor="#78412d"/></linearGradient>
        <radialGradient id="wood" cx="29%" cy="20%" r="85%"><stop stopColor="#f9d18b"/><stop offset=".32" stopColor="#db9d52"/><stop offset=".7" stopColor="#a75f2c"/><stop offset="1" stopColor="#603821"/></radialGradient>
        <linearGradient id="handle" x1="0%" y1="0%" x2="0%" y2="100%"><stop stopColor="#f2c68b"/><stop offset=".5" stopColor="#ba763d"/><stop offset="1" stopColor="#754329"/></linearGradient>
        <linearGradient id="cushion" x1="0%" y1="0%" x2="0%" y2="100%"><stop stopColor="#ae93c3"/><stop offset=".55" stopColor="#755789"/><stop offset="1" stopColor="#453453"/></linearGradient>
        <radialGradient id="bead" cx="28%" cy="23%" r="75%"><stop stopColor="#f7c77a"/><stop offset=".4" stopColor="#bb8246"/><stop offset="1" stopColor="#603b2b"/></radialGradient>
        <radialGradient id="monk-aura"><stop stopColor="#fbd28b" stopOpacity=".42"/><stop offset="1" stopColor="#fbd28b" stopOpacity="0"/></radialGradient>
        <filter id="ground"><feGaussianBlur stdDeviation="2.4"/></filter>
      </defs>
      {comboActive && <ellipse cx="163" cy="90" rx="119" ry="83" fill="url(#monk-aura)"/>}
      <ellipse cx="181" cy="171" rx="70" ry="8" fill="#161925" opacity=".43" filter="url(#ground)"/>
      <path d="M116 166Q119 151 146 147L214 147Q240 149 252 165L250 170Q231 179 184 179Q137 179 116 170Z" fill="url(#cushion)" stroke={ink} strokeWidth="1.8"/>
      <path d="M120 163Q139 153 182 153Q225 153 247 163M124 169Q181 178 244 169" stroke="#c9afd8" strokeWidth="1.4" opacity=".83"/>
      <path d="M122 165Q136 168 145 163M217 163Q232 168 246 165" stroke="#483752" strokeWidth="1.1"/>
      {/* Tailored layered robes and sitting legs. */}
      <g stroke={ink} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M151 76Q136 78 128 99L118 140Q116 151 144 158L212 160Q243 154 240 140L230 103Q225 83 205 76Z" fill="url(#robe)"/>
        <path d="M149 82Q155 107 147 133L137 150Q159 151 187 145Q211 156 230 147L215 123Q209 101 220 90L205 78Q187 94 173 95Z" fill="url(#gold)"/>
        <path d="M157 79L174 99L205 77L217 84L178 112L148 89Z" fill="url(#trim)"/>
        <path d="M157 85L177 104L208 82M151 91L171 112" stroke="#ffebae" strokeWidth="1.25"/>
        <path d="M179 113L170 133L159 143M195 110L200 137L216 145" stroke="#a86b31" strokeWidth="1.5"/>
        <path d="M145 135Q160 130 176 132L199 131" stroke="#854c2c" strokeWidth="3.5"/>
        <path d="M137 146Q161 135 183 149Q208 138 229 147Q243 155 228 163Q210 171 184 165Q157 170 138 162Q126 156 137 146Z" fill="url(#robe)"/>
        <path d="M138 148Q155 143 175 150L158 156Q148 153 138 155M190 150Q210 142 225 149L207 156Q198 152 190 150Z" fill="url(#fold)" stroke="none" opacity=".89"/>
        <path d="M142 159Q162 165 183 157Q205 165 225 158" stroke="#293b4e" strokeWidth="1.5"/>
        <path d="M151 151Q159 153 169 152M200 152Q212 151 218 149" stroke="#a2b4bf" strokeWidth="1.25"/>
      </g>
      {/* Three-quarter head; asymmetrical ears and modeled face. */}
      <g stroke={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M137 38Q126 32 124 45Q123 55 136 59" fill="url(#skin)"/>
        <path d="M216 39Q232 30 235 46Q234 61 218 63Z" fill="url(#skin)"/>
        <path d="M224 44Q232 40 231 49Q230 54 224 54M131 43Q127 44 130 50" stroke="#aa674e"/>
        <path d="M132 42C130 16 149 3 175 3C207 2 226 19 225 43C224 66 206 85 179 87C155 87 135 73 132 53Z" fill="url(#face)"/>
        <path d="M138 26C146 12 161 9 176 10" stroke="#fff7d9" strokeWidth="4" opacity=".74"/>
        <path d="M213 27Q224 40 216 59Q210 75 194 81" stroke="#c98462" strokeWidth="2" opacity=".65"/>
        <path d="M144 36Q151 31 160 34M179 34Q190 29 199 34" stroke="#714439" strokeWidth="2.7"/>
      </g>
      <ellipse cx="143" cy="59" rx="11" ry="7" fill="url(#cheek)"/>
      <ellipse cx="203" cy="59" rx="13" ry="8" fill="url(#cheek)"/>
      {active ? <g stroke={ink} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M143 43Q151 36 161 42L161 49Q153 57 145 51Z" fill="#fff5d7"/>
        <path d="M179 42Q190 34 201 42L200 50Q191 58 181 51Z" fill="#fff5d7"/>
        <ellipse cx="150" cy="46" rx="5" ry="7" fill="#593a34"/><ellipse cx="188" cy="46" rx="6" ry="7.5" fill="#593a34"/>
        <ellipse cx="149" cy="43" rx="2" ry="2.2" fill="#fffbea" stroke="none"/><ellipse cx="187" cy="43" rx="2.3" ry="2.4" fill="#fffbea" stroke="none"/>
        <path d="M143 43Q151 37 161 42M179 42Q190 35 201 42" stroke="#55343a" strokeWidth="1.9"/>
      </g> : <g stroke="#604036" strokeWidth="2.7" strokeLinecap="round">
        <path d="M144 49Q152 57 161 49M181 49Q191 57 201 49"/>
      </g>}
      <path d="M172 52Q166 57 172 59" stroke="#b67255" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M161 67Q173 76 185 66" stroke="#815047" strokeWidth="2.1" strokeLinecap="round"/>
      <path d="M167 72Q173 74 179 71" stroke="#fbd0a6" strokeWidth="1.3" strokeLinecap="round"/>
      {/* Articulated sleeve and gold cuff: geometry follows the existing arm rig. */}
      <path d={sleeve} stroke={ink} strokeWidth="23" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={sleeve} stroke="url(#robe)" strokeWidth="19.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={`M${SHOULDER.x-4} ${SHOULDER.y-2} L${before.x-3} ${before.y-4} Q${elbow.x-3} ${elbow.y-4} ${after.x-1} ${after.y-5} L${hand.x-1} ${hand.y-6}`} stroke="#a5b9c6" opacity=".52" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
      <g transform={`translate(${hand.x} ${hand.y}) rotate(${cuffAngle})`} stroke={ink} strokeWidth="1.35" strokeLinejoin="round">
        <path d="M-14 -9Q-8 -10 -3 -7L-3 7Q-8 10 -14 9Z" fill="url(#trim)"/>
        <path d="M-12 -7V7M-6 -5V5" stroke="#ffe5a2" strokeWidth="1"/>
        {/* Wrist and palm are attached to the cuff even while the hand rotates the tool. */}
        <path d="M-5 -5Q0 -7 5 -5L8 0Q9 5 3 7L-5 5Z" fill="url(#skin)"/>
      </g>
      <g transform={`translate(${mallet.x} ${mallet.y}) rotate(${mallet.angle})`} stroke="#533521" strokeWidth="1.6" strokeLinejoin="round">
        <rect x={-MALLET_HEAD_OFFSET+2} y="-3.2" width={MALLET_HEAD_OFFSET+9} height="6.4" rx="3.2" fill="url(#handle)"/>
        <path d={`M${-MALLET_HEAD_OFFSET+11} -1.2H9`} stroke="#ffe1a5" strokeWidth="1" strokeLinecap="round"/>
        <circle cx={-MALLET_HEAD_OFFSET} cy="0" r="8.5" fill="url(#wood)"/>
        <path d={`M${-MALLET_HEAD_OFFSET-5} -3Q${-MALLET_HEAD_OFFSET-1} -6 ${-MALLET_HEAD_OFFSET+3} -4`} stroke="#ffe1a5" strokeWidth="1.5" strokeLinecap="round"/>
        {holding && <g stroke={ink} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Four curled fingers over the shaft, then the opposing thumb. */}
          <path d="M-6 1Q-6 -1 -3 -1L5 -1Q9 0 8 3L6 6Q3 8 -1 6L-5 4Q-7 3 -6 1Z" fill="url(#skin)"/>
          <path d="M-3 0L-2 4M0 -1L1 4M3 -1L4 4" stroke="#ae7251" strokeWidth=".85"/>
          <path d="M3 -5Q6 -6 7 -3Q7 -1 4 0L-1 1Q-4 1 -4 -1Q-4 -3 -1 -3Z" fill="url(#skin)"/>
          <path d="M0 -4L3 -5" stroke="#fff0cf" strokeWidth=".9"/>
        </g>}
      </g>
      {!holding && <g transform={`translate(${hand.x} ${hand.y}) rotate(${cuffAngle})`} stroke={ink} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-5 -5Q1 -8 5 -5Q8 -4 9 0Q10 5 5 7Q1 8 -5 5Z" fill="url(#skin)"/>
        <path d="M3 -4Q7 -2 6 3M0 -4Q4 -2 3 4M-2 -3Q1 0 0 4" stroke="#ae7251" strokeWidth=".9"/>
        <path d="M-4 -4Q-1 -7 2 -5Q4 -3 1 -2L-1 -1" fill="url(#skin)"/>
      </g>}
      {/* Still prayer hand and beads. */}
      <g stroke={ink} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M223 94Q238 110 218 127Q202 138 189 120L184 108L199 100L207 111L215 99Z" fill="url(#robe)"/>
        <path d="M225 100Q224 114 212 122L202 122" stroke="#99aeb9" strokeWidth="2" opacity=".73"/>
        <path d="M184 116Q175 110 175 98L175 86Q175 81 179 81Q182 81 183 86L187 97L187 86Q187 82 191 84Q194 85 195 91L197 107Q196 117 190 120Z" fill="url(#skin)"/>
        <path d="M182 94L186 108M190 95L191 106" stroke="#af7656" strokeWidth="1.1"/>
        <path d="M182 115Q171 130 178 141Q188 151 195 135Q197 129 192 120" stroke="#623e2b" strokeWidth="1.5"/>
        {[[179,118],[176,123],[175,129],[177,135],[182,140],[188,139],[193,133],[194,127]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3.1" fill="url(#bead)" strokeWidth=".85"/>)}
        <path d="M182 141L178 152L184 149L187 153L191 150L188 141Z" fill="url(#cushion)" strokeWidth="1.3"/>
      </g>
      {/* Lacquered wooden fish, sculpted lip, carp relief and dimensional cushion. */}
      <ellipse cx="66" cy="166" rx="47" ry="8" fill="#141821" opacity=".42" filter="url(#ground)"/>
      <path d="M27 161Q26 149 48 147H84Q107 148 108 160L106 165Q99 173 67 173Q34 173 27 165Z" fill="url(#cushion)" stroke={ink} strokeWidth="1.8"/>
      <path d="M30 160Q66 169 104 160M31 157Q46 151 66 151" stroke="#c3a7d4" strokeWidth="1.2"/>
      <g transform={`translate(66 157) scale(${1+impact*.015} ${1-impact*.035}) translate(-66 -157)`} stroke="#60361f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 132Q21 116 38 104Q55 91 74 99Q89 104 97 116Q106 116 109 124Q113 133 103 140Q93 151 74 156Q40 163 27 144Z" fill="url(#wood)"/>
        <path d="M30 121Q40 104 63 103" stroke="#ffda98" strokeWidth="3" opacity=".92"/>
        <path d="M29 139Q45 159 70 151Q88 147 95 138" stroke="#774322" strokeWidth="2.5" opacity=".7"/>
        <path d="M29 130Q53 145 85 131Q94 128 101 130" stroke="#59331c" strokeWidth="6"/>
        <path d="M30 134Q58 149 88 135Q96 132 101 134" stroke="#f1b66d" strokeWidth="1.5"/>
        {[[42,115],[53,111],[65,111],[76,115],[47,124],[59,121],[72,123]].map(([x,y],i)=><path key={i} d={`M${x-4} ${y-2}Q${x} ${y+4} ${x+4} ${y-2}`} stroke="#a56834" strokeWidth="1.25"/>)}
        <circle cx="90" cy="129" r="4.5" fill="#7c4b29" stroke="#e4ac62" strokeWidth="1"/>
      </g>
      {impact>.7 && <g stroke="#ffe2a3" strokeWidth="2.2" strokeLinecap="round" opacity={impact}>
        <path d="M48 96L42 89M64 90L63 81M79 93L85 86"/>
      </g>}
      {comboActive && <g fill="#ffda8a">
        <path d="M25 80l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><path d="M249 59l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
        <circle cx="113" cy="32" r="2.3"/>
      </g>}
    </svg>
  );
}
