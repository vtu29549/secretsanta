export function HeroIllustration({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 620 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Friends in different cities exchanging Christmas gifts">
      <defs>
        <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDEEE6" />
          <stop offset="100%" stopColor="#FFF8F3" />
        </linearGradient>
        <linearGradient id="treeG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2F7A52" />
          <stop offset="100%" stopColor="#1A4F35" />
        </linearGradient>
        <linearGradient id="treeG2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3A8A5E" />
          <stop offset="100%" stopColor="#236242" />
        </linearGradient>
        <linearGradient id="giftR" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#D85A5A" />
          <stop offset="100%" stopColor="#B33A3A" />
        </linearGradient>
        <linearGradient id="giftG" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#3E8A62" />
          <stop offset="100%" stopColor="#245C40" />
        </linearGradient>
        <filter id="softShadow" x="-5%" y="-5%" width="115%" height="130%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#5a3a2a" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* background glow */}
      <ellipse cx="320" cy="280" rx="280" ry="200" fill="url(#skyG)" />
      <circle cx="500" cy="120" r="70" fill="#FBECD2" opacity="0.7" />
      <circle cx="120" cy="160" r="40" fill="#F9EAE0" opacity="0.8" />

      {/* snow dots */}
      <g fill="#E8D8CC" opacity="0.7">
        <circle cx="60" cy="90" r="3"/><circle cx="150" cy="60" r="2.5"/><circle cx="540" cy="70" r="3"/>
        <circle cx="580" cy="180" r="2"/><circle cx="40" cy="260" r="2.5"/><circle cx="560" cy="300" r="2"/>
        <circle cx="100" cy="340" r="2"/><circle cx="480" cy="50" r="2"/>
      </g>

      {/* ground */}
      <ellipse cx="310" cy="440" rx="280" ry="45" fill="#F3E7DD" />
      <ellipse cx="310" cy="432" rx="250" ry="30" fill="#FAF0E9" />

      {/* LEFT TREE */}
      <g transform="translate(70, 160)">
        <rect x="28" y="170" width="24" height="50" rx="4" fill="#7A5238" />
        <polygon points="40,0 85,90 55,90 95,160 55,160 90,220 -10,220 25,160 -15,160 25,90 -5,90" fill="url(#treeG)" />
        <polygon points="40,20 72,90 52,90 82,150 52,150 75,200 5,200 28,150 -2,150 28,90 8,90" fill="url(#treeG2)" opacity="0.35" />
        {/* ornaments */}
        <circle cx="40" cy="55" r="6" fill="#D4A24A" />
        <circle cx="20" cy="110" r="5" fill="#D85A5A" />
        <circle cx="62" cy="120" r="5" fill="#F2D48A" />
        <circle cx="38" cy="145" r="6" fill="#D85A5A" />
        <circle cx="10" cy="175" r="5" fill="#D4A24A" />
        <circle cx="70" cy="180" r="5" fill="#F2D48A" />
        {/* star */}
        <polygon points="40,-5 44,8 58,8 47,17 51,30 40,22 29,30 33,17 22,8 36,8" fill="#F2C94C" />
        <circle cx="40" cy="12" r="10" fill="#F9E7A8" opacity="0.5" />
      </g>

      {/* RIGHT small tree */}
      <g transform="translate(470, 230) scale(0.7)">
        <rect x="28" y="170" width="24" height="50" rx="4" fill="#7A5238" />
        <polygon points="40,10 82,95 52,95 90,170 50,170 85,225 -5,225 30,170 -10,170 28,95 -2,95" fill="url(#treeG)" />
        <circle cx="40" cy="70" r="5" fill="#F2D48A" />
        <circle cx="25" cy="130" r="5" fill="#D85A5A" />
        <circle cx="58" cy="145" r="5" fill="#D4A24A" />
        <circle cx="15" cy="185" r="4.5" fill="#F2D48A" />
        <circle cx="65" cy="190" r="4.5" fill="#D85A5A" />
        <polygon points="40,5 43,15 54,15 45,22 48,32 40,26 32,32 35,22 26,15 37,15" fill="#F2C94C" />
      </g>

      {/* CENTER gift pile */}
      <g filter="url(#softShadow)">
        {/* big red box */}
        <rect x="250" y="340" width="120" height="90" rx="8" fill="url(#giftR)" />
        <rect x="302" y="340" width="16" height="90" fill="#D4A24A" />
        <rect x="250" y="375" width="120" height="14" fill="#D4A24A" />
        <path d="M310 340 C295 315 265 310 255 325 C248 336 255 348 275 348 C290 348 305 344 310 340Z" fill="#E8C06A" />
        <path d="M310 340 C325 315 355 310 365 325 C372 336 365 348 345 348 C330 348 315 344 310 340Z" fill="#F0D080" />
        <circle cx="310" cy="342" r="5" fill="#C8912E" />

        {/* green box left */}
        <rect x="185" y="375" width="80" height="60" rx="7" fill="url(#giftG)" />
        <rect x="219" y="375" width="12" height="60" fill="#E8C06A" />
        <rect x="185" y="398" width="80" height="10" fill="#E8C06A" />
        <path d="M225 375 C215 358 195 356 190 367 C186 375 192 382 205 382 C215 382 222 378 225 375Z" fill="#D4A24A" />
        <path d="M225 375 C235 358 255 356 260 367 C264 375 258 382 245 382 C235 382 228 378 225 375Z" fill="#E8C06A" />

        {/* small gold box right */}
        <rect x="360" y="385" width="70" height="50" rx="6" fill="#EBC96A" />
        <rect x="390" y="385" width="10" height="50" fill="#C44B4B" />
        <rect x="360" y="404" width="70" height="9" fill="#C44B4B" />
        <path d="M395 385 C388 372 374 370 370 378 C367 384 371 389 381 389 C388 389 393 387 395 385Z" fill="#D85A5A" />
        <path d="M395 385 C402 372 416 370 420 378 C423 384 419 389 409 389 C402 389 397 387 395 385Z" fill="#E06A6A" />
      </g>

      {/* LEFT person (girl sending) */}
      <g transform="translate(150, 210)">
        {/* body/dress */}
        <path d="M45 120 L20 200 L85 200 L60 120 Z" fill="#C94B4B" rx="4" />
        <path d="M45 120 L35 200 L70 200 L60 120 Z" fill="#D85A5A" opacity="0.5" />
        {/* collar */}
        <path d="M45 118 L52 132 L60 118" fill="#FFF5F0" />
        {/* legs */}
        <rect x="36" y="198" width="10" height="38" rx="4" fill="#D9B8A0" />
        <rect x="58" y="198" width="10" height="38" rx="4" fill="#D9B8A0" />
        {/* shoes */}
        <ellipse cx="40" cy="238" rx="14" ry="6" fill="#5A3A2E" />
        <ellipse cx="64" cy="238" rx="14" ry="6" fill="#5A3A2E" />
        {/* arm waving */}
        <path d="M45 135 Q20 130 10 105" stroke="#D9B8A0" strokeWidth="9" strokeLinecap="round" fill="none" />
        <circle cx="10" cy="103" r="7" fill="#D9B8A0" />
        {/* arm holding */}
        <path d="M60 138 Q80 155 85 170" stroke="#D9B8A0" strokeWidth="9" strokeLinecap="round" fill="none" />
        {/* neck */}
        <rect x="47" y="100" width="11" height="14" rx="5" fill="#D9B8A0" />
        {/* head */}
        <circle cx="52" cy="82" r="24" fill="#F0D5C2" />
        {/* hair */}
        <path d="M28 82 C28 58 38 52 52 52 C70 52 78 62 78 82 C78 72 72 62 52 62 C36 62 30 72 30 86 Z" fill="#5A3A2E" />
        <path d="M76 82 C78 95 76 110 70 120" stroke="#5A3A2E" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M28 84 C26 98 28 112 34 120" stroke="#5A3A2E" strokeWidth="7" strokeLinecap="round" fill="none" />
        {/* santa hat */}
        <path d="M28 72 L52 38 L78 72 Z" fill="#D44A4A" />
        <path d="M26 70 Q52 78 78 70 Q76 76 52 80 Q28 76 26 70 Z" fill="#FFF5F0" />
        <circle cx="52" cy="36" r="7" fill="#FFF5F0" />
        {/* face */}
        <circle cx="45" cy="84" r="2.5" fill="#3A2A22" />
        <circle cx="60" cy="84" r="2.5" fill="#3A2A22" />
        <circle cx="46" cy="83" r="1" fill="#fff" />
        <circle cx="61" cy="83" r="1" fill="#fff" />
        <path d="M47 94 Q52 98 58 94" stroke="#A0605A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <circle cx="40" cy="91" r="3.5" fill="#F2B8B0" opacity="0.6" />
        <circle cx="65" cy="91" r="3.5" fill="#F2B8B0" opacity="0.6" />
      </g>

      {/* RIGHT person (boy receiving) */}
      <g transform="translate(380, 225)">
        {/* body/sweater */}
        <path d="M30 110 L15 185 L95 185 L80 110 Z" fill="#2E6B4A" />
        <path d="M45 110 L52 135 L60 110" fill="#F5EFE8" />
        {/* sweater pattern */}
        <path d="M25 150 L85 150 M25 160 L85 160" stroke="#3D8260" strokeWidth="1.5" />
        <path d="M45 145 L52 152 L59 145 L52 138 Z" fill="#D4A24A" opacity="0.7" />
        <path d="M60 160 L67 167 L74 160 L67 153 Z" fill="#D4A24A" opacity="0.7" />
        {/* legs */}
        <rect x="35" y="183" width="11" height="42" rx="4" fill="#6B7A8A" />
        <rect x="62" y="183" width="11" height="42" rx="4" fill="#6B7A8A" />
        {/* shoes */}
        <ellipse cx="39" cy="227" rx="15" ry="6" fill="#5A3A2E" />
        <ellipse cx="69" cy="227" rx="15" ry="6" fill="#5A3A2E" />
        {/* arms holding gift */}
        <path d="M30 130 Q10 150 20 170" stroke="#2E6B4A" strokeWidth="12" strokeLinecap="round" fill="none" />
        <path d="M80 130 Q100 150 90 170" stroke="#2E6B4A" strokeWidth="12" strokeLinecap="round" fill="none" />
        <circle cx="20" cy="172" r="7" fill="#E8CDB8" />
        <circle cx="90" cy="172" r="7" fill="#E8CDB8" />
        {/* small gift in hands */}
        <rect x="35" y="152" width="40" height="32" rx="5" fill="#D85A5A" />
        <rect x="51" y="152" width="8" height="32" fill="#F0D080" />
        <rect x="35" y="164" width="40" height="7" fill="#F0D080" />
        <path d="M55 152 C50 142 40 140 37 147 C35 152 40 156 48 155 C52 155 54 153 55 152Z" fill="#F0D080" />
        <path d="M55 152 C60 142 70 140 73 147 C75 152 70 156 62 155 C58 155 56 153 55 152Z" fill="#F6DEA0" />
        {/* neck */}
        <rect x="50" y="92" width="12" height="14" rx="5" fill="#E8CDB8" />
        {/* head */}
        <circle cx="55" cy="74" r="24" fill="#F0D5C2" />
        {/* hair */}
        <path d="M31 74 C31 52 40 46 55 46 C72 46 80 56 80 74 C80 66 72 58 55 58 C40 58 33 64 32 76 Z" fill="#3A2A22" />
        {/* santa hat */}
        <path d="M32 64 L60 30 L82 66 Z" fill="#2E6B4A" />
        <path d="M30 62 Q56 70 84 62 Q82 68 56 72 Q30 68 30 62 Z" fill="#FFF5F0" />
        <circle cx="60" cy="28" r="7" fill="#FFF5F0" />
        {/* face */}
        <circle cx="48" cy="76" r="2.5" fill="#3A2A22" />
        <circle cx="63" cy="76" r="2.5" fill="#3A2A22" />
        <circle cx="49" cy="75" r="1" fill="#fff" />
        <circle cx="64" cy="75" r="1" fill="#fff" />
        <path d="M49 87 Q55 93 62 87" stroke="#A0605A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <circle cx="43" cy="83" r="3.5" fill="#F2B8B0" opacity="0.6" />
        <circle cx="68" cy="83" r="3.5" fill="#F2B8B0" opacity="0.6" />
      </g>

      {/* connection arc / envelope flying */}
      <g>
        <path d="M210 200 C260 120 360 120 420 200" stroke="#D4A24A" strokeWidth="2.5" strokeDasharray="8 8" fill="none" strokeLinecap="round" opacity="0.8" />
        {/* envelope */}
        <g transform="translate(300, 118) rotate(-5)">
          <rect x="0" y="0" width="46" height="32" rx="4" fill="#FFF8F0" stroke="#D8C8B8" strokeWidth="1.5" />
          <path d="M0 4 L23 20 L46 4" fill="none" stroke="#D8C8B8" strokeWidth="1.5" />
          <circle cx="23" cy="18" r="6" fill="#D85A5A" />
          <path d="M23 15 L24.2 17.5 L27 17.8 L24.8 19.6 L25.5 22.3 L23 20.8 L20.5 22.3 L21.2 19.6 L19 17.8 L21.8 17.5 Z" fill="#F6DEA0" />
        </g>
        {/* sparkles */}
        <g fill="#D4A24A">
          <path d="M280 150 L283 157 L290 157 L284 162 L286 169 L280 164 L274 169 L276 162 L270 157 L277 157 Z" transform="scale(0.55) translate(260,120)" />
          <circle cx="350" cy="130" r="3" />
          <circle cx="265" cy="170" r="2" fill="#D85A5A" />
        </g>
      </g>

      {/* city labels */}
      <g fontFamily="DM Sans, sans-serif" fontSize="12" fontWeight="700" textAnchor="middle">
        <g transform="translate(165, 468)">
          <rect x="-42" y="-16" width="84" height="28" rx="14" fill="#fff" stroke="#ECDDD0" />
          <circle cx="-24" cy="-2" r="4" fill="#D85A5A" />
          <text x="6" y="3" fill="#5A4A42">Mumbai</text>
        </g>
        <g transform="translate(445, 468)">
          <rect x="-38" y="-16" width="76" height="28" rx="14" fill="#fff" stroke="#ECDDD0" />
          <circle cx="-20" cy="-2" r="4" fill="#2E6B4A" />
          <text x="6" y="3" fill="#5A4A42">Delhi</text>
        </g>
      </g>

      {/* floating snowflakes */}
      <g fill="none" stroke="#D9CFC5" strokeWidth="1.5" strokeLinecap="round">
        <g transform="translate(520, 260)">
          <line x1="0" y1="-10" x2="0" y2="10"/><line x1="-10" y1="0" x2="10" y2="0"/>
          <line x1="-7" y1="-7" x2="7" y2="7"/><line x1="7" y1="-7" x2="-7" y2="7"/>
        </g>
        <g transform="translate(90, 130) scale(0.7)">
          <line x1="0" y1="-10" x2="0" y2="10"/><line x1="-10" y1="0" x2="10" y2="0"/>
          <line x1="-7" y1="-7" x2="7" y2="7"/><line x1="7" y1="-7" x2="-7" y2="7"/>
        </g>
      </g>
    </svg>
  );
}

export function Garland({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 1200 90" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M0,10 C100,70 200,70 300,30 C400,-10 500,70 600,45 C700,20 800,75 900,35 C1000,-5 1100,60 1200,20" fill="none" stroke="#7A9E7E" strokeWidth="3" opacity="0.5"/>
      <path d="M0,10 C100,70 200,70 300,30 C400,-10 500,70 600,45 C700,20 800,75 900,35 C1000,-5 1100,60 1200,20 L1200,0 L0,0 Z" fill="#F4EBE4" opacity="0.5"/>
      <g>
        {[
          [60,42,'#D85A5A'],[150,58,'#D4A24A'],[240,52,'#2E6B4A'],[340,18,'#D85A5A'],[430,38,'#D4A24A'],
          [520,60,'#2E6B4A'],[600,45,'#D85A5A'],[700,58,'#D4A24A'],[790,55,'#2E6B4A'],[880,28,'#D85A5A'],
          [970,38,'#D4A24A'],[1060,52,'#2E6B4A'],[1140,30,'#D85A5A']
        ].map(([x,y,c],i) => (
          <g key={i}>
            <line x1={x} y1={y-10} x2={x} y2={y} stroke="#BBAA99" strokeWidth="1" />
            <ellipse cx={x} cy={y+8} rx="6" ry="9" fill={c} opacity="0.85" />
            <ellipse cx={x-1.5} cy={y+5} rx="1.5" ry="3" fill="#fff" opacity="0.35" />
          </g>
        ))}
      </g>
      {/* small stars/sparkles */}
      <g fill="#D4A24A" opacity="0.5">
        <circle cx="200" cy="20" r="2"/><circle cx="500" cy="15" r="2.5"/><circle cx="820" cy="18" r="2"/><circle cx="1100" cy="12" r="2.5"/>
      </g>
    </svg>
  );
}

export function EmptyIllustration() {
  return (
    <svg width="160" height="140" viewBox="0 0 160 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="80" cy="120" rx="60" ry="10" fill="#F0E6DD" />
      <rect x="45" y="55" width="70" height="55" rx="6" fill="#E8DDD2" />
      <rect x="45" y="55" width="70" height="14" rx="6" fill="#DDD0C3" />
      <rect x="75" y="55" width="10" height="55" fill="#D4A24A" opacity="0.5" />
      <path d="M80 55 C72 42 58 40 54 48 C51 54 56 60 66 60 C74 60 78 58 80 55Z" fill="#D4A24A" opacity="0.5" />
      <path d="M80 55 C88 42 102 40 106 48 C109 54 104 60 94 60 C86 60 82 58 80 55Z" fill="#D8B06A" opacity="0.5" />
      <path d="M95 30 L97 36 L104 36 L98 40 L100 46 L95 42 L90 46 L92 40 L86 36 L93 36 Z" fill="#E8D4A8" />
      <circle cx="35" cy="75" r="2" fill="#E0D4C8" />
      <circle cx="125" cy="65" r="2.5" fill="#E0D4C8" />
    </svg>
  );
}
