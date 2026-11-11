import './office-story.css'

/**
 * An illustrated, silent story using the same fictional supplier example as the
 * isolated Demo workspace. This is presentation only: it never saves records.
 */
export function OfficeStory(){
 return <div className="office-story" aria-label="Illustrated Vimbre handover story">
  <div className="office-story-stage">
   <svg viewBox="0 0 900 510" role="img" aria-labelledby="office-story-title office-story-description">
    <title id="office-story-title">A clear handover before Alex leaves</title>
    <desc id="office-story-description">Alex gathers supplier notes. Vimbre keeps the task, decision and reason together. Alex reviews the handover before sharing it. Jordan starts with the right context.</desc>
    <defs>
     <linearGradient id="os-wall" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#faf9f5"/><stop offset="1" stopColor="#e7eff6"/></linearGradient>
     <linearGradient id="os-floor" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e9ecea"/><stop offset="1" stopColor="#ced9e4"/></linearGradient>
     <linearGradient id="os-screen" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#193b68"/><stop offset="1" stopColor="#102c52"/></linearGradient>
     <filter id="os-shadow"><feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#173d6b" floodOpacity=".16"/></filter>
    </defs>
    <rect width="900" height="510" fill="url(#os-wall)"/>
    <path d="M0 340H900V510H0Z" fill="url(#os-floor)"/>
    <path d="M0 340H900" stroke="#a6c2df" strokeWidth="3"/>
    <g opacity=".55"><circle cx="80" cy="80" r="85" fill="#e6f4ff"/><circle cx="817" cy="118" r="115" fill="#eff7ff"/></g>
    <rect x="83" y="65" width="178" height="190" rx="16" fill="#fff" stroke="#b7d3ed" strokeWidth="7"/>
    <path d="M173 70V252M88 158H257" stroke="#c5dff4" strokeWidth="5"/>
    <path d="M99 141c24-24 42-10 55-29 16 26 40 18 63-8 9 22 21 22 34 12" fill="none" stroke="#8bc3e6" strokeWidth="5" opacity=".7"/>
    <circle cx="753" cy="92" r="29" fill="#fff" stroke="#b8d2e9" strokeWidth="5"/>
    <path d="M753 92V74m0 18 14 8" stroke="#2b6098" strokeWidth="4" strokeLinecap="round"/>
    <g><rect x="91" y="303" width="50" height="47" rx="8" fill="#b8d4e7"/><path d="M115 309c-28-31-39-78-18-92 20 9 26 37 18 92Zm5 0c0-58 20-78 40-78 6 26-12 63-40 78Z" fill="#51a794"/><path d="M117 306c3-55-8-79-12-89m13 90c16-56 34-68 40-73" stroke="#2c817d" strokeWidth="3" fill="none"/></g>
    <ellipse cx="450" cy="462" rx="310" ry="30" fill="#9cb9d4" opacity=".22"/>
    <g className="os-scene os-scene--1">
     <rect x="350" y="300" width="433" height="23" rx="8" fill="#946c54"/>
     <path d="M373 322v128m390-128v128" stroke="#735944" strokeWidth="18" strokeLinecap="round"/>
     <rect x="465" y="154" width="210" height="143" rx="13" fill="#234466" filter="url(#os-shadow)"/>
     <rect x="475" y="164" width="190" height="117" rx="7" fill="#f4f8fe"/>
     <rect x="497" y="185" width="82" height="10" rx="5" fill="#90b4d8"/><rect x="497" y="207" width="137" height="7" rx="3" fill="#d2e0ed"/><rect x="497" y="223" width="111" height="7" rx="3" fill="#d2e0ed"/><rect x="497" y="239" width="128" height="7" rx="3" fill="#d2e0ed"/>
     <path d="M550 296h40l10 13h-60Z" fill="#234466"/>
     <g className="os-paper-stack"><rect x="678" y="256" width="75" height="42" rx="5" fill="#f1f6fd" stroke="#9eb9d3"/><rect x="673" y="245" width="75" height="42" rx="5" fill="#fff" stroke="#9eb9d3"/><rect x="665" y="235" width="75" height="42" rx="5" fill="#fff" stroke="#9eb9d3"/><path d="M680 249h45m-45 9h30" stroke="#9bb8d6" strokeWidth="4" strokeLinecap="round"/></g>
     <path d="M280 312h91v86h-91z" fill="#cf9a6f" stroke="#a66b47" strokeWidth="4"/><path d="M301 311v-18c0-16 48-16 48 0v18" fill="none" stroke="#a66b47" strokeWidth="7"/>
     <g className="os-person"><ellipse cx="280" cy="430" rx="78" ry="13" fill="#86a6c4" opacity=".35"/><path d="M244 351q-22 16-15 70h32l25-47 21 47h32q9-59-22-74" fill="#243f67"/><path d="M248 269q-30 18-29 82l36 17 28-29 42 28 32-21q-4-60-46-78Z" fill="#3481d6"/><path d="m254 298-13 35 43 14m35-47 12 36-45 13" fill="none" stroke="#d59b78" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round"/><path d="M259 274q-2-57 31-58 35 1 33 60-13 37-34 37-21 0-30-39Z" fill="#d99c78"/><path d="M257 260q-5-56 32-59 38 0 39 46-26 2-44-15-8 22-27 28Z" fill="#193044"/><path d="M275 268h3m29 0h3" stroke="#243d50" strokeWidth="4" strokeLinecap="round"/><path d="M283 287q8 8 17 0" fill="none" stroke="#9b5d55" strokeWidth="3" strokeLinecap="round"/></g>
     <g className="os-loose-paper"><rect x="360" y="260" width="49" height="60" rx="4" fill="#fff" stroke="#aac3db" transform="rotate(-13 385 290)"/><path d="M370 278h29m-30 9h24" stroke="#8db3d3" strokeWidth="3" transform="rotate(-13 385 290)"/></g>
    </g>
    <g className="os-scene os-scene--2">
     <rect x="175" y="105" width="550" height="298" rx="23" fill="#fff" stroke="#a9c8e9" strokeWidth="3" filter="url(#os-shadow)"/>
     <path d="M175 128q0-23 23-23h504q23 0 23 23v37H175Z" fill="url(#os-screen)"/>
     <circle cx="205" cy="135" r="7" fill="#73bcff"/><path d="M226 139q13-15 28-8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>
     <text x="272" y="143" fill="#fff" fontSize="20" fontWeight="700">Vimbre</text>
     <rect x="202" y="188" width="180" height="188" rx="13" fill="#f0f6ff"/>
     <rect x="222" y="212" width="120" height="8" rx="4" fill="#95b9dc"/><rect x="222" y="236" width="139" height="7" rx="3" fill="#c2d8eb"/><rect x="222" y="253" width="119" height="7" rx="3" fill="#c2d8eb"/><rect x="222" y="270" width="133" height="7" rx="3" fill="#c2d8eb"/>
     <rect x="222" y="304" width="129" height="48" rx="8" fill="#fff" stroke="#c5d9ec"/><path d="M236 321h95m-95 12h75" stroke="#a6c4e0" strokeWidth="5" strokeLinecap="round"/>
     <g className="os-bridge"><path d="M402 282h42" stroke="#4b9be6" strokeWidth="6" strokeLinecap="round"/><path d="m431 269 14 13-14 13" fill="none" stroke="#4b9be6" strokeWidth="6" strokeLinecap="round"/></g>
     <g className="os-task"><rect x="467" y="191" width="229" height="78" rx="13" fill="#eaf4ff"/><circle cx="490" cy="215" r="12" fill="#2c72d2"/><path d="m484 214 5 5 9-10" fill="none" stroke="#fff" strokeWidth="3"/><path d="M512 210h145m-145 17h113" stroke="#719bcc" strokeWidth="6" strokeLinecap="round"/><rect x="512" y="240" width="68" height="12" rx="6" fill="#bfddfc"/></g>
     <g className="os-decision"><rect x="467" y="286" width="229" height="88" rx="13" fill="#edf6ff"/><circle cx="490" cy="310" r="12" fill="#2c72d2"/><path d="m484 310 5 5 9-10" fill="none" stroke="#fff" strokeWidth="3"/><path d="M512 305h140m-140 18h115m-115 15h150" stroke="#719bcc" strokeWidth="6" strokeLinecap="round"/><rect x="512" y="350" width="120" height="9" rx="4" fill="#b9d4ee"/></g>
     <circle className="os-spark" cx="448" cy="279" r="5" fill="#fff"/>
     <g className="os-alex-review">
      <ellipse cx="106" cy="439" rx="53" ry="12" fill="#86a6c4" opacity=".34"/>
      <path d="M63 441q0-69 43-76 47 6 48 76Z" fill="#3481d6"/>
      <path d="M83 371q-10-18-18-29m61 31 27-31 20-1" fill="none" stroke="#d99c78" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"/>
      <ellipse cx="105" cy="328" rx="34" ry="42" fill="#d99c78"/>
      <path d="M71 326q-4-42 34-44 34 1 35 40-20-4-37-19-11 17-32 23Z" fill="#193044"/>
      <path d="M91 331h2m22 0h2" stroke="#243d50" strokeWidth="3" strokeLinecap="round"/>
      <path d="M96 347q9 7 18 0" fill="none" stroke="#9b5d55" strokeWidth="3" strokeLinecap="round"/>
     </g>
    </g>
    <g className="os-scene os-scene--3">
     <rect x="208" y="98" width="484" height="309" rx="20" fill="#fff" stroke="#b7cee5" strokeWidth="3" filter="url(#os-shadow)"/>
     <path d="M208 119q0-21 21-21h442q21 0 21 21v42H208Z" fill="url(#os-screen)"/>
     <text x="243" y="136" fill="#fff" fontSize="19" fontWeight="700">Vimbre</text>
     <rect x="248" y="185" width="290" height="12" rx="6" fill="#315f95"/><rect x="248" y="210" width="183" height="8" rx="4" fill="#a9c7e4"/>
     <rect x="248" y="244" width="395" height="58" rx="10" fill="#f0f6fe"/><circle cx="273" cy="273" r="12" fill="#bad9f8"/><path d="M298 264h216m-216 18h172" stroke="#9ebcda" strokeWidth="7" strokeLinecap="round"/>
     <rect x="248" y="315" width="395" height="58" rx="10" fill="#f0f6fe"/><circle cx="273" cy="344" r="12" fill="#bad9f8"/><path d="M298 335h203m-203 18h258" stroke="#9ebcda" strokeWidth="7" strokeLinecap="round"/>
     <g className="os-approval"><circle cx="652" cy="341" r="43" fill="#dff5e9" stroke="#70bc91" strokeWidth="4"/><path d="m632 342 13 13 26-29" fill="none" stroke="#287c52" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></g>
     <g className="os-reviewer"><circle cx="161" cy="283" r="42" fill="#d59b79"/><path d="M119 270q0-52 43-52 37 0 42 44-28-5-37-21-18 18-48 29Z" fill="#253c50"/><path d="M110 413q0-77 51-83 62 4 64 83Z" fill="#2d77c8"/></g>
    </g>
    <g className="os-scene os-scene--4">
     <rect x="300" y="280" width="488" height="22" rx="8" fill="#946c54"/><path d="M327 302v139m434-139v139" stroke="#735944" strokeWidth="18" strokeLinecap="round"/>
     <rect x="431" y="117" width="326" height="160" rx="15" fill="url(#os-screen)" filter="url(#os-shadow)"/>
     <rect x="442" y="128" width="304" height="133" rx="7" fill="#fff"/>
     <rect x="459" y="146" width="270" height="26" rx="7" fill="#e9f4ff"/><circle cx="478" cy="159" r="8" fill="#3282db"/><path d="M496 158h134" stroke="#80aed8" strokeWidth="6" strokeLinecap="round"/>
     <rect x="459" y="185" width="270" height="59" rx="8" fill="#f1f7fe"/><circle cx="479" cy="207" r="10" fill="#67af8e"/><path d="m474 207 4 4 6-8" fill="none" stroke="#fff" strokeWidth="3"/><path d="M498 203h185m-185 16h145" stroke="#8ab4d7" strokeWidth="6" strokeLinecap="round"/>
     <path d="M559 276h60l13 13h-85Z" fill="#1a385c"/>
     <g className="os-jordan"><path d="M221 363q-17 15-12 75h159q2-64-31-80Z" fill="#2f72b9"/><path d="M260 345v-19h45v20" fill="#ad715b"/><ellipse cx="282" cy="283" rx="56" ry="70" fill="#ab735c"/><path d="M225 280q-9-71 57-73 58 0 59 77-28-15-33-42-25 31-83 38Z" fill="#1b3046"/><path d="M260 292h3m36 0h3" stroke="#23384a" strokeWidth="5" strokeLinecap="round"/><path d="M269 314q14 9 27-1" fill="none" stroke="#6d4442" strokeWidth="3" strokeLinecap="round"/><path d="m328 380 65-60 58-14" fill="none" stroke="#ab735c" strokeWidth="17" strokeLinecap="round"/></g>
     <g className="os-clear-mark"><circle cx="744" cy="104" r="38" fill="#e0f5eb" stroke="#8bc9a9" strokeWidth="4"/><path d="m725 104 13 13 26-29" fill="none" stroke="#27845e" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/></g>
    </g>
   </svg>
   <div className="office-story-captions" aria-hidden="true">
    <p className="os-caption os-caption--1">Alex is stepping away. The <strong>supplier work</strong> is still moving.</p>
    <p className="os-caption os-caption--2">Vimbre keeps the <strong>task, decision and reason</strong> together.</p>
    <p className="os-caption os-caption--3">Alex reviews the <strong>handover</strong> before sharing it.</p>
    <p className="os-caption os-caption--4">Jordan starts with the <strong>right context</strong>.</p>
   </div>
  </div>
  <div className="office-story-progress" aria-hidden="true"><span/><span/><span/><span/></div>
 </div>
}
