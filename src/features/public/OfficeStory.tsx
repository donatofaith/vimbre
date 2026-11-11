import './office-story.css'

/** Animated, silent explainer of the verified supplier capture and handover flow. */
export function OfficeStory() {
  return <section className="office-story" aria-label="How Vimbre turns a conversation into a handover">
    <div className="office-story-frame">
      <div className="office-story-kicker"><span className="office-story-live-dot" /> A supplier launch, step by step</div>
      <svg className="office-story-art" viewBox="0 0 960 560" role="img" aria-labelledby="office-story-title office-story-desc">
        <title id="office-story-title">From supplier conversation to approved handover</title>
        <desc id="office-story-desc">Alex adds a supplier conversation. Vimbre drafts a task and decision. Alex reviews and saves them, then submits a handover for a manager to approve before Jordan receives the work.</desc>
        <defs>
          <linearGradient id="story-bg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f8fbff"/><stop offset="1" stopColor="#dceaff"/></linearGradient>
          <linearGradient id="story-blue" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#347bea"/><stop offset="1" stopColor="#2057bc"/></linearGradient>
          <linearGradient id="story-card" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#f6f9ff"/></linearGradient>
          <filter id="story-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#173d68" floodOpacity=".14"/></filter>
        </defs>
        <rect width="960" height="560" rx="24" fill="url(#story-bg)"/>
        <circle cx="124" cy="90" r="105" fill="#fff" opacity=".45"/><circle cx="844" cy="445" r="160" fill="#fff" opacity=".28"/>
        <path d="M0 438h960" stroke="#c5d8ef" strokeWidth="2"/>
        <g className="story-scene story-scene-1">
          <g className="story-person story-alex"><ellipse cx="142" cy="440" rx="62" ry="11" fill="#7597bd" opacity=".22"/><path d="M89 431q3-83 53-83 53 0 57 83Z" fill="#2f75cb"/><path d="M108 356v-22h68v22" fill="#d49a78"/><ellipse cx="142" cy="285" rx="43" ry="52" fill="#d49a78"/><path d="M99 281q-5-59 45-63 49 2 47 57-26-10-40-31-18 28-52 37Z" fill="#1d344c"/><path d="M126 291h3m25 0h3" stroke="#20384e" strokeWidth="4" strokeLinecap="round"/><path d="M130 311q12 9 24 0" fill="none" stroke="#985e54" strokeWidth="3" strokeLinecap="round"/></g>
          <g className="story-chat-bubble" filter="url(#story-shadow)">
            <rect x="216" y="117" width="438" height="186" rx="18" fill="#fff" stroke="#d9e5f2" strokeWidth="2"/>
            <circle cx="245" cy="151" r="13" fill="#e6f0ff"/><path d="M240 151h10m-10 5h7" stroke="#3675c8" strokeWidth="2" strokeLinecap="round"/>
            <text x="270" y="155" fill="#60758e" fontSize="15" fontWeight="700">SUPPLIER LAUNCH CONVERSATION</text>
            <text x="246" y="198" fill="#203852" fontSize="18" fontWeight="650">“Please confirm the supplier</text>
            <text x="246" y="224" fill="#203852" fontSize="18" fontWeight="650">delivery slot today.”</text>
            <text x="246" y="264" fill="#60758e" fontSize="15">“We agreed to review suppliers monthly.”</text>
          </g>
          <g className="story-transfer"><path d="M676 210h72" stroke="#3980df" strokeWidth="4" strokeLinecap="round"/><path d="m736 198 14 12-14 12" fill="none" stroke="#3980df" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></g>
          <g className="story-vimbre-card" filter="url(#story-shadow)"><rect x="770" y="155" width="138" height="112" rx="17" fill="#fff"/><rect x="770" y="155" width="138" height="38" rx="17" fill="#163656"/><path d="M770 177h138v16H770Z" fill="#163656"/><circle cx="791" cy="174" r="7" fill="#60a7ff"/><text x="807" y="180" fill="#fff" fontSize="14" fontWeight="700">Vimbre</text><path d="M791 216h91M791 234h69" stroke="#9bb5d1" strokeWidth="7" strokeLinecap="round"/></g>
          <text x="142" y="470" textAnchor="middle" fill="#35536f" fontSize="14" fontWeight="700">ALEX</text>
        </g>
        <g className="story-scene story-scene-2">
          <g className="story-vimbre-window" filter="url(#story-shadow)">
            <rect x="174" y="72" width="612" height="354" rx="22" fill="#fff" stroke="#d3e1f1" strokeWidth="2"/>
            <path d="M174 96q0-24 24-24h564q24 0 24 24v50H174Z" fill="#163656"/>
            <circle cx="208" cy="109" r="8" fill="#60a7ff"/><text x="228" y="115" fill="#fff" fontSize="17" fontWeight="700">Vimbre · Check drafts</text>
            <text x="211" y="181" fill="#617891" fontSize="14" fontWeight="700">FROM THE CONVERSATION</text>
            <rect x="211" y="198" width="240" height="174" rx="12" fill="#f4f8fd" stroke="#e2eaf4"/>
            <text x="230" y="231" fill="#304a65" fontSize="15">“Confirm the supplier</text><text x="230" y="253" fill="#304a65" fontSize="15">delivery slot today.”</text>
            <text x="230" y="294" fill="#6c8095" fontSize="13">“Review suppliers monthly.”</text>
            <g className="story-draft-task"><rect x="477" y="198" width="279" height="76" rx="12" fill="#eff6ff" stroke="#d9e8fb"/><circle cx="500" cy="222" r="10" fill="#3779d2"/><path d="M496 222h8m-4-4v8" stroke="#fff" strokeWidth="2" strokeLinecap="round"/><text x="520" y="223" fill="#2865b5" fontSize="13" fontWeight="700">TASK DRAFT</text><text x="494" y="252" fill="#263e58" fontSize="15" fontWeight="650">Confirm supplier delivery slot</text></g>
            <g className="story-draft-decision"><rect x="477" y="292" width="279" height="80" rx="12" fill="#f7f9fd" stroke="#d9e2ed"/><circle cx="500" cy="316" r="10" fill="#6c88aa"/><path d="M496 316h8" stroke="#fff" strokeWidth="2" strokeLinecap="round"/><text x="520" y="317" fill="#5d7187" fontSize="13" fontWeight="700">DECISION DRAFT</text><text x="494" y="346" fill="#263e58" fontSize="15" fontWeight="650">Review suppliers monthly</text></g>
          </g>
        </g>
        <g className="story-scene story-scene-3">
          <g className="story-vimbre-window" filter="url(#story-shadow)">
            <rect x="176" y="72" width="608" height="350" rx="22" fill="#fff" stroke="#d3e1f1" strokeWidth="2"/>
            <path d="M176 96q0-24 24-24h560q24 0 24 24v50H176Z" fill="#163656"/>
            <circle cx="210" cy="109" r="8" fill="#60a7ff"/><text x="230" y="115" fill="#fff" fontSize="17" fontWeight="700">Review before saving</text>
            <text x="214" y="181" fill="#617891" fontSize="14" fontWeight="700">TASK</text>
            <rect x="214" y="194" width="535" height="62" rx="11" fill="#f5f8fc" stroke="#e2eaf4"/>
            <text x="232" y="221" fill="#263e58" fontSize="16" fontWeight="650">Confirm supplier delivery slot</text>
            <text x="232" y="243" fill="#71849a" fontSize="13">Owner Alex · Due today</text>
            <text x="214" y="291" fill="#617891" fontSize="14" fontWeight="700">DECISION AND REASON</text>
            <rect x="214" y="304" width="535" height="62" rx="11" fill="#f5f8fc" stroke="#e2eaf4"/>
            <text x="232" y="330" fill="#263e58" fontSize="15" fontWeight="650">Review suppliers monthly</text>
            <text x="232" y="351" fill="#71849a" fontSize="13">Reason: keep delivery risks visible with fewer meetings</text>
            <g className="story-save-button"><rect x="594" y="379" width="155" height="31" rx="9" fill="url(#story-blue)"/><text x="671" y="400" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">Save reviewed work</text></g>
            <g className="story-confirm-check"><circle cx="751" cy="188" r="23" fill="#e6f6ee" stroke="#7fc49d" strokeWidth="2"/><path d="m741 188 7 7 14-16" fill="none" stroke="#2b8a5b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></g>
          </g>
          <g className="story-person story-alex-review"><ellipse cx="120" cy="440" rx="48" ry="10" fill="#7597bd" opacity=".2"/><path d="M80 432q0-69 40-69 41 0 42 69Z" fill="#2f75cb"/><ellipse cx="120" cy="326" rx="34" ry="42" fill="#d49a78"/><path d="M86 324q-3-48 35-50 37 1 38 45-19-4-36-21-12 18-37 26Z" fill="#1d344c"/><path d="M105 329h2m23 0h2" stroke="#20384e" strokeWidth="3" strokeLinecap="round"/></g>
        </g>
        <g className="story-scene story-scene-4">
          <g className="story-handover-window" filter="url(#story-shadow)">
            <rect x="138" y="68" width="684" height="356" rx="22" fill="#fff" stroke="#d3e1f1" strokeWidth="2"/>
            <path d="M138 92q0-24 24-24h636q24 0 24 24v48H138Z" fill="#163656"/><circle cx="173" cy="104" r="8" fill="#60a7ff"/>
            <text x="194" y="111" fill="#fff" fontSize="17" fontWeight="700">Prepare handover</text>
            <text x="175" y="177" fill="#617891" fontSize="14" fontWeight="700">INCLUDE IN THE HANDOVER</text>
            <g className="story-include-row"><rect x="175" y="192" width="610" height="48" rx="10" fill="#f2f7ff"/><circle cx="198" cy="216" r="10" fill="#2f75cb"/><path d="m193 216 4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/><text x="221" y="221" fill="#2c4560" fontSize="15" fontWeight="650">Confirm supplier delivery slot</text><text x="716" y="221" textAnchor="end" fill="#74879a" fontSize="13">Task</text></g>
            <g className="story-include-row story-include-row-2"><rect x="175" y="251" width="610" height="48" rx="10" fill="#f8fafd"/><circle cx="198" cy="275" r="10" fill="#2f75cb"/><path d="m193 275 4 4 7-8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/><text x="221" y="280" fill="#2c4560" fontSize="15" fontWeight="650">Review suppliers monthly · with the reason</text><text x="716" y="280" textAnchor="end" fill="#74879a" fontSize="13">Decision</text></g>
            <rect x="175" y="316" width="275" height="60" rx="10" fill="#f8fafd" stroke="#e3ebf4"/><text x="192" y="339" fill="#7a8da1" fontSize="12">COVER PERSON</text><text x="192" y="362" fill="#2c4560" fontSize="15" fontWeight="650">Jordan Ellis</text>
            <rect x="466" y="316" width="319" height="60" rx="10" fill="#f8fafd" stroke="#e3ebf4"/><text x="483" y="339" fill="#7a8da1" fontSize="12">NEXT STEP</text><text x="483" y="362" fill="#2c4560" fontSize="15" fontWeight="650">Submit to manager for approval</text>
          </g>
          <g className="story-person story-jordan"><ellipse cx="868" cy="448" rx="38" ry="9" fill="#7597bd" opacity=".2"/><path d="M837 441q0-61 31-61 32 0 34 61Z" fill="#388a7b"/><ellipse cx="868" cy="342" rx="29" ry="36" fill="#b97961"/><path d="M839 341q-2-43 30-44 32 1 31 42-15-6-29-23-11 16-32 25Z" fill="#273c52"/><path d="M856 345h2m20 0h2" stroke="#20384e" strokeWidth="3" strokeLinecap="round"/></g>
          <g className="story-approval-stamp"><circle cx="852" cy="270" r="27" fill="#e4f6ed" stroke="#6cbd91" strokeWidth="3"/><path d="m840 270 8 8 16-18" fill="none" stroke="#278458" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><text x="852" y="310" textAnchor="middle" fill="#278458" fontSize="10" fontWeight="800">MANAGER</text><text x="852" y="323" textAnchor="middle" fill="#278458" fontSize="10" fontWeight="800">APPROVED</text></g>
        </g>
      </svg>
      <div className="office-story-caption" aria-hidden="true">
        <p className="story-caption story-caption-1"><span>01</span><strong>Start with the source.</strong> Alex adds the supplier conversation.</p>
        <p className="story-caption story-caption-2"><span>02</span><strong>Vimbre finds the work.</strong> A task and a decision are drafted from the conversation.</p>
        <p className="story-caption story-caption-3"><span>03</span><strong>Alex checks, then saves.</strong> The source, owner, date and reason stay together.</p>
        <p className="story-caption story-caption-4"><span>04</span><strong>Prepare the handover.</strong> A manager approves it before Jordan receives the work.</p>
      </div>
      <div className="office-story-progress" aria-hidden="true"><span/></div>
    </div>
  </section>
}
