export function Fish({ pulse, combo }: { pulse: number; combo: number }) {
  return <svg className={'fish-art '+(combo>=3?'combo-art':'')} viewBox="0 0 280 184" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="a" cx="0" cy="0" r="1" gradientTransform="translate(105 53) rotate(46) scale(173 120)" gradientUnits="userSpaceOnUse"><stop stopColor="#E7AE64"/><stop offset=".38" stopColor="#C17B3E"/><stop offset=".78" stopColor="#854622"/><stop offset="1" stopColor="#573018"/></radialGradient>
      <linearGradient id="b" x1="88" y1="27" x2="189" y2="147" gradientUnits="userSpaceOnUse"><stop stopColor="#F3C28B"/><stop offset=".46" stopColor="#C17B3C"/><stop offset="1" stopColor="#773B20"/></linearGradient>
      <linearGradient id="c" x1="75" y1="103" x2="194" y2="145" gradientUnits="userSpaceOnUse"><stop stopColor="#472416"/><stop offset=".52" stopColor="#210E0A"/><stop offset="1" stopColor="#58311B"/></linearGradient>
      <linearGradient id="d" x1="63" y1="130" x2="211" y2="164" gradientUnits="userSpaceOnUse"><stop stopColor="#B9905B"/><stop offset="1" stopColor="#68402A"/></linearGradient>
      <linearGradient id="e" x1="188" y1="23" x2="252" y2="95" gradientUnits="userSpaceOnUse"><stop stopColor="#EAC791"/><stop offset=".44" stopColor="#BD8A52"/><stop offset="1" stopColor="#66402A"/></linearGradient>
      <radialGradient id="f"><stop stopColor="#EFBA6D" stopOpacity=".55"/><stop offset="1" stopColor="#EFBA6D" stopOpacity="0"/></radialGradient>
      <filter id="shadow"><feGaussianBlur stdDeviation="5"/></filter>
      <clipPath id="body"><path d="M35 95C39 57 81 28 131 29c56 0 97 30 108 68 8 31-10 54-32 60-18 5-40 1-62 1-29 0-50 7-74-3C45 144 32 123 35 95Z"/></clipPath>
    </defs>
    <ellipse cx="138" cy="157" rx="108" ry="15" fill="#231611" opacity=".3" filter="url(#shadow)"/>
    <g className="fish-body" key={'fish'+pulse}>
      <path d="M61 144c22-13 52-13 79-12 29 0 58-1 79 12l-9 19H68Z" fill="url(#d)" stroke="#704127" strokeWidth="1.5"/>
      <path d="M35 95C39 57 81 28 131 29c56 0 97 30 108 68 8 31-10 54-32 60-18 5-40 1-62 1-29 0-50 7-74-3C45 144 32 123 35 95Z" fill="url(#a)" stroke="#68351C" strokeWidth="2"/>
      <g clipPath="url(#body)" opacity=".34" stroke="#6E381F" strokeWidth="1.4" strokeLinecap="round">
        <path d="M37 89c30-25 68-43 126-41 42 1 67 17 81 41M35 101c28-24 82-44 129-39 38 4 64 14 83 34M35 114c30-28 82-42 126-40 34 1 65 16 86 32M43 127c37-28 78-40 124-37 35 2 55 11 75 27M48 143c27-12 50-15 76-12 38 5 72-18 109-10M58 151c39-13 76-4 104-13 33-11 49-7 66 2"/>
      </g>
      <path d="M53 84c17-29 46-43 79-43 23 0 45 6 63 17" stroke="#F4CC91" strokeWidth="4" strokeLinecap="round" opacity=".67"/>
      <path d="M62 102c8-15 21-20 37-17 22 3 33 20 56 21 22 1 44-9 69-1-6 25-24 39-55 42-26 3-60-3-83-16-13-8-20-17-24-29Z" fill="url(#b)" stroke="#96572D" strokeWidth="2"/>
      <path d="M68 112c19-10 43-5 63 3 23 9 48 6 84-3-5 14-17 21-34 25-31 7-83 3-104-11-5-4-8-8-9-14Z" fill="url(#c)"/>
      <path d="M78 126c32 17 81 17 113 4" stroke="#F1B674" opacity=".65" strokeWidth="2.4" strokeLinecap="round"/>
      <path d="M66 94c6-7 14-7 20 0M188 87c5-7 13-7 19 0" stroke="#42251A" strokeWidth="3.6" strokeLinecap="round"/>
      <circle cx="73" cy="102" r="5" fill="#E6A074" opacity=".62"/><circle cx="206" cy="97" r="5" fill="#E6A074" opacity=".62"/>
      <path d="M145 39c-2-10 4-18 13-22-2 12 6 16 16 20" stroke="#A96936" strokeWidth="4" strokeLinecap="round"/>
    </g>
    <g className="mallet" key={'mallet'+pulse}>
      <path d="M206 78l48-57" stroke="#56341E" strokeWidth="10" strokeLinecap="round"/><path d="M206 76l47-56" stroke="url(#e)" strokeWidth="7" strokeLinecap="round"/>
      <ellipse cx="198" cy="86" rx="19" ry="12" transform="rotate(-48 198 86)" fill="url(#e)" stroke="#7E4D2B" strokeWidth="1.6"/>
      <path d="M189 81l10-11" stroke="#F2D1A2" strokeWidth="2.4" strokeLinecap="round" opacity=".7"/>
    </g>
    {combo>=3&&<g className="sparkles" fill="#F3B862"><path d="M23 64l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/><path d="M241 44l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><circle cx="52" cy="39" r="3"/></g>}
  </svg>;
}
