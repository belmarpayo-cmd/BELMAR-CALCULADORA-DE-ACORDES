import { useState, useRef, useEffect } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────

const ALL_NOTES = ["C","C#","Db","D","D#","Eb","E","F","F#","Gb","G","G#","Ab","A","A#","Bb","B"];
const ROOT_NOTES = ["C","C#","Db","D","D#","Eb","E","F","F#","Gb","G","G#","Ab","A","A#","Bb","B"];

// Semitone map
const NOTE_TO_SEMI = {
  C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11
};
const SEMI_TO_NOTE = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];

function noteAtInterval(root, semis) {
  const base = NOTE_TO_SEMI[root];
  return SEMI_TO_NOTE[(base + semis) % 12];
}

// Chord formulas: [semitones], degree names, role names
const CHORD_TYPES = {
  "Mayor":    { intervals:[0,4,7],     degrees:["Tónica","Tercera Mayor","Quinta Justa"],    roles:["I","III","V"],    desc:"Acorde mayor: sonido brillante y feliz." },
  "Menor":    { intervals:[0,3,7],     degrees:["Tónica","Tercera Menor","Quinta Justa"],    roles:["i","iii♭","V"],   desc:"Acorde menor: sonido melancólico y oscuro." },
  "7":        { intervals:[0,4,7,10],  degrees:["Tónica","Tercera Mayor","Quinta","7ª Menor"],roles:["I","III","V","VII♭"], desc:"Dominante 7: tensión, muy usado en blues y jazz." },
  "m7":       { intervals:[0,3,7,10],  degrees:["Tónica","Tercera Menor","Quinta","7ª Menor"],roles:["i","iii♭","V","VII♭"], desc:"Menor 7: suave y jazzístico." },
  "Maj7":     { intervals:[0,4,7,11],  degrees:["Tónica","Tercera Mayor","Quinta","7ª Mayor"],roles:["I","III","V","VII"], desc:"Mayor 7: luminoso y romántico." },
  "mMaj7":    { intervals:[0,3,7,11],  degrees:["Tónica","Tercera Menor","Quinta","7ª Mayor"],roles:["i","iii♭","V","VII"], desc:"Menor Mayor 7: misterioso y dramático." },
  "Aug":      { intervals:[0,4,8],     degrees:["Tónica","Tercera Mayor","Quinta Aumentada"],roles:["I","III","V+"],   desc:"Aumentado: inestable, crea tensión." },
  "Dis":      { intervals:[0,3,6],     degrees:["Tónica","Tercera Menor","Quinta Disminuida"],roles:["i","iii♭","V°"],  desc:"Disminuido: muy tenso, resuelve hacia el Mayor." },
  "Add9":     { intervals:[0,4,7,14],  degrees:["Tónica","Tercera Mayor","Quinta","9ª (2ª)"],roles:["I","III","V","IX"], desc:"Add9: colorido y moderno, sin 7ª." },
};

// Degree roman numerals with function descriptions
const DEGREE_INFO = [
  { roman:"I",   name:"Tónica",          color:"#F5A623", desc:"Centro de gravedad. Punto de reposo." },
  { roman:"II",  name:"Supertónica",      color:"#E8E8E8", desc:"Un paso sobre la tónica. Tensión leve." },
  { roman:"III", name:"Mediante",         color:"#E8E8E8", desc:"Define el color Mayor/menor." },
  { roman:"IV",  name:"Subdominante",     color:"#7ED6A8", desc:"Movimiento hacia la resolución." },
  { roman:"V",   name:"Dominante",        color:"#E05C5C", desc:"Tensión máxima. Quiere resolver al I." },
  { roman:"VI",  name:"Superdominante",   color:"#E8E8E8", desc:"Relativo menor de la tónica." },
  { roman:"VII", name:"Sensible",         color:"#BB86FC", desc:"Nota sensible. Gran tensión hacia el I." },
];

// Scales
const SCALES = {
  "Mayor":          { intervals:[0,2,4,5,7,9,11], desc:"La más común. Sonido alegre y brillante." },
  "Menor Natural":  { intervals:[0,2,3,5,7,8,10], desc:"Oscura y melancólica. Base del rock y metal." },
  "Pentatónica Mayor":{ intervals:[0,2,4,7,9],    desc:"5 notas. Melódica y universal. Rock/pop/folk." },
  "Pentatónica Menor":{ intervals:[0,3,5,7,10],   desc:"5 notas menores. Muy usada en blues y rock." },
  "Blues":          { intervals:[0,3,5,6,7,10],    desc:"Pentatónica menor + la 'blue note' (tritono)." },
  "Menor Armónica": { intervals:[0,2,3,5,7,8,11], desc:"Menor con 7ª Mayor. Exótica y dramática." },
  "Menor Melódica": { intervals:[0,2,3,5,7,9,11], desc:"Menor ascendente suavizada. Usada en jazz." },
};

const MODES = {
  "Jónico (Mayor)":    { intervals:[0,2,4,5,7,9,11],  mood:"Brillante, alegre",       base:"Mayor" },
  "Dórico":            { intervals:[0,2,3,5,7,9,10],  mood:"Menor con sabor jazz/rock",base:"Menor" },
  "Frigio":            { intervals:[0,1,3,5,7,8,10],  mood:"Oscuro, flamenco, metal",  base:"Menor" },
  "Lidio":             { intervals:[0,2,4,6,7,9,11],  mood:"Mágico, flotante",         base:"Mayor" },
  "Mixolidio":         { intervals:[0,2,4,5,7,9,10],  mood:"Mayor con blues/rock",     base:"Mayor" },
  "Eólico (M. Natural)":{ intervals:[0,2,3,5,7,8,10], mood:"Melancólico, oscuro",      base:"Menor" },
  "Locrio":            { intervals:[0,1,3,5,6,8,10],  mood:"Muy tenso, inestable",     base:"Menor" },
};

// Piano keyboard layout for one octave
const PIANO_KEYS = [
  { note:"C",  isBlack:false, left:0 },
  { note:"C#", isBlack:true,  left:28 },
  { note:"D",  isBlack:false, left:40 },
  { note:"D#", isBlack:true,  left:68 },
  { note:"E",  isBlack:false, left:80 },
  { note:"F",  isBlack:false, left:120 },
  { note:"F#", isBlack:true,  left:148 },
  { note:"G",  isBlack:false, left:160 },
  { note:"G#", isBlack:true,  left:188 },
  { note:"A",  isBlack:false, left:200 },
  { note:"A#", isBlack:true,  left:228 },
  { note:"B",  isBlack:false, left:240 },
];

const WHITE_KEYS = PIANO_KEYS.filter(k => !k.isBlack);
const BLACK_KEYS = PIANO_KEYS.filter(k => k.isBlack);

// Staff line positions for notes (C4 = middle C)
// Lines from bottom: E4, G4, B4, D5, F5 (lines 1-5)
// Spaces: F4, A4, C5, E5
const STAFF_NOTE_POS = { C:10, D:9, E:8, F:7, G:6, A:5, B:4, "C#":10,"D#":9,"Eb":9,"F#":7,"G#":6,"Ab":6,"A#":5,"Bb":5,"Db":9,"Gb":7 };

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

const styles = {
  app: {
    minHeight:"100vh", background:"#111", color:"#eee",
    fontFamily:"'Inter',system-ui,sans-serif", maxWidth:480,
    margin:"0 auto", padding:"0 0 80px 0",
  },
  header: {
    background:"linear-gradient(180deg,#1a1a1a 0%,#111 100%)",
    padding:"24px 20px 16px", borderBottom:"1px solid #222",
    textAlign:"center",
  },
  logoTitle: {
    fontFamily:"'Georgia',serif", fontSize:28, fontWeight:900,
    color:"#F5A623", letterSpacing:3, textTransform:"uppercase",
    display:"flex", alignItems:"center", justifyContent:"center", gap:10,
    lineHeight:1.1,
  },
  logoSub: { fontSize:11, color:"#888", letterSpacing:4, marginTop:4, textTransform:"uppercase" },
  nav: {
    display:"flex", background:"#181818", borderBottom:"1px solid #222",
    overflowX:"auto", scrollbarWidth:"none",
  },
  navBtn: (active) => ({
    flex:"0 0 auto", padding:"10px 14px", fontSize:11, fontWeight:600,
    letterSpacing:1, textTransform:"uppercase", border:"none", cursor:"pointer",
    background:active?"#F5A623":"transparent",
    color:active?"#111":"#888", borderBottom:active?"2px solid #F5A623":"2px solid transparent",
    whiteSpace:"nowrap", transition:"all .2s",
  }),
  section: { padding:"20px 16px" },
  label: { fontSize:11, fontWeight:700, letterSpacing:2, color:"#E05C5C", marginBottom:10, textTransform:"uppercase" },
  grid: { display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 },
  noteBtn: (active, isFlat) => ({
    minWidth:44, padding:"10px 12px", borderRadius:8, border:"none", cursor:"pointer",
    background:active?"#F5A623":"#252525",
    color:active?"#111":isFlat?"#88ccff":"#eee",
    fontWeight:700, fontSize:13, transition:"all .15s",
    boxShadow:active?"0 0 12px #F5A62355":"none",
  }),
  chordBtn: (active) => ({
    padding:"10px 18px", borderRadius:8, border:"none", cursor:"pointer",
    background:active?"#E05C5C":"#252525",
    color:active?"#fff":"#eee", fontWeight:700, fontSize:13,
    transition:"all .15s", boxShadow:active?"0 0 12px #E05C5C55":"none",
  }),
  card: {
    background:"#1a1a1a", borderRadius:14, padding:20,
    border:"1px solid #2a2a2a", marginBottom:16,
    borderLeft:"3px solid #F5A623",
  },
  chordName: { fontSize:36, fontWeight:900, color:"#F5A623", fontFamily:"Georgia,serif", marginBottom:4 },
  cardLabel: { fontSize:10, letterSpacing:3, color:"#666", textTransform:"uppercase", marginBottom:12 },
  notePillRow: { display:"flex", gap:10, flexWrap:"wrap", marginTop:12 },
  notePill: (color) => ({
    display:"flex", flexDirection:"column", alignItems:"center",
    background:"#252525", borderRadius:12, padding:"10px 14px",
    minWidth:58, border:`1px solid ${color||"#333"}`,
  }),
  pillNote: { fontSize:20, fontWeight:900, color:"#F5A623" },
  pillDegree: { fontSize:10, color:"#aaa", marginTop:2, textAlign:"center" },
  pillRole: (color) => ({ fontSize:11, fontWeight:700, color:color||"#888", marginTop:1 }),
  pillRoman: { fontSize:12, color:"#F5A623", fontWeight:700 },
  desc: { fontSize:13, color:"#999", marginTop:10, lineHeight:1.5 },
  tabRow: { display:"flex", gap:8, marginBottom:16 },
  tabBtn: (active) => ({
    flex:1, padding:"10px 0", borderRadius:8, border:"none", cursor:"pointer",
    background:active?"#252525":"transparent",
    color:active?"#F5A623":"#666", fontWeight:700, fontSize:13,
    borderBottom:active?"2px solid #F5A623":"2px solid transparent",
    transition:"all .15s",
  }),
  // Staff
  staffWrap: { background:"#161616", borderRadius:12, padding:"20px 12px 16px", marginTop:8, overflowX:"auto" },
  // Privacy
  privacyWrap: { padding:"20px 16px", color:"#aaa", fontSize:13, lineHeight:1.7 },
  privacyTitle: { color:"#F5A623", fontSize:18, fontWeight:700, marginBottom:12 },
};

// ─── PIANO COMPONENT ─────────────────────────────────────────────────────────

function PianoKeyboard({ highlightNotes = [] }) {
  const W = 280; const WK = 38; const WKH = 90; const BKW = 22; const BKH = 56;
  const highlights = highlightNotes.map(n => {
    const base = n.replace("#","").replace("b","");
    if (n.includes("#")) return n;
    if (n.includes("b")) {
      const map = {Db:"C#",Eb:"D#",Gb:"F#",Ab:"G#",Bb:"A#"};
      return map[n]||n;
    }
    return n;
  });

  const isHighlighted = (note) => {
    if (highlights.includes(note)) return true;
    // enharmonic
    const enharmoic = {Db:"C#","C#":"Db",Eb:"D#","D#":"Eb",Gb:"F#","F#":"Gb",Ab:"G#","G#":"Ab",Bb:"A#","A#":"Bb"};
    return highlights.includes(enharmoic[note]);
  };

  return (
    <div style={{overflowX:"auto",paddingBottom:8}}>
      <svg width={Math.max(W,WHITE_KEYS.length*WK+4)} height={WKH+30} style={{display:"block",margin:"0 auto"}}>
        {/* White keys */}
        {WHITE_KEYS.map((k,i)=>{
          const hl = isHighlighted(k.note);
          return (
            <g key={k.note}>
              <rect x={i*WK+1} y={0} width={WK-2} height={WKH} rx={4}
                fill={hl?"#F5A623":"#f0ece0"} stroke="#555" strokeWidth={1} />
              <text x={i*WK+WK/2} y={WKH-8} textAnchor="middle"
                fontSize={9} fill={hl?"#111":"#666"} fontWeight={hl?"900":"400"}>
                {k.note}
              </text>
              {hl && <circle cx={i*WK+WK/2} cy={WKH-24} r={7} fill="#E05C5C"/>}
            </g>
          );
        })}
        {/* Black keys */}
        {PIANO_KEYS.filter(k=>k.isBlack).map((k)=>{
          const wi = WHITE_KEYS.findIndex(w=>NOTE_TO_SEMI[w.note]===NOTE_TO_SEMI[k.note]-1);
          const x = (wi+1)*WK - BKW/2 - 1;
          const hl = isHighlighted(k.note);
          return (
            <g key={k.note}>
              <rect x={x} y={0} width={BKW} height={BKH} rx={3}
                fill={hl?"#F5A623":"#1a1a1a"} stroke="#000" strokeWidth={1}/>
              <text x={x+BKW/2} y={BKH-6} textAnchor="middle"
                fontSize={7} fill={hl?"#111":"#888"} fontWeight={700}>
                {k.note}
              </text>
            </g>
          );
        })}
        {/* Labels below */}
        {WHITE_KEYS.map((k,i)=>{
          const hl = isHighlighted(k.note);
          if(!hl) return null;
          return null;
        })}
      </svg>
    </div>
  );
}

// ─── STAFF / PENTAGRAMA ──────────────────────────────────────────────────────

function Staff({ notes = [], label = "", showClef = true }) {
  const W = 420; const H = 110;
  // Lines y positions (from top)
  const lineY = [20, 32, 44, 56, 68]; // 5 lines
  const spaceH = 12;
  // Note vertical positions: C4=bottom ledger, D4=below line1, E4=line1, F4=space1, G4=line2...
  // C4 pos=10 (below bottom line), each step = half space = 6px
  const noteBaseY = lineY[4] + spaceH; // C4
  const noteStep = 6;
  // Degree names for C major (just for display reference)
  const NOTE_DEGREE_Y = {
    C: noteBaseY,
    D: noteBaseY - noteStep,
    E: lineY[4],
    F: lineY[4] - noteStep,
    G: lineY[3],
    A: lineY[3] - noteStep,
    B: lineY[2],
    "C5": lineY[2] - noteStep,
    "D5": lineY[1],
    "E5": lineY[1] - noteStep, // not used
  };

  function getNoteY(note) {
    const base = note.replace("#","").replace("b","");
    const y = NOTE_DEGREE_Y[base];
    return y !== undefined ? y : noteBaseY;
  }

  function isSharp(note) { return note.includes("#"); }
  function isFlat(note) { return note.includes("b") && note !== "B"; }

  const startX = showClef ? 60 : 24;
  const noteSpacing = notes.length > 0 ? Math.min(48, (W - startX - 24) / (notes.length + 0.5)) : 48;

  return (
    <div style={styles.staffWrap}>
      {label && <div style={{...styles.cardLabel, marginBottom:8}}>{label}</div>}
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{display:"block"}}>
        {/* Staff lines */}
        {lineY.map((y,i)=>(
          <line key={i} x1={12} x2={W-12} y1={y} y2={y} stroke="#555" strokeWidth={1}/>
        ))}
        {/* Treble clef (G clef) simplified */}
        {showClef && (
          <text x={14} y={lineY[4]+4} fontSize={62} fill="#F5A623" fontFamily="serif"
            dominantBaseline="bottom">𝄞</text>
        )}
        {/* Notes */}
        {notes.map((note, idx) => {
          const x = startX + idx * noteSpacing + 24;
          const y = getNoteY(note);
          const highlighted = true;
          const baseNote = note.replace("#","").replace("b","");
          // Ledger line for C
          const needLedger = baseNote === "C";
          return (
            <g key={idx}>
              {needLedger && <line x1={x-10} x2={x+10} y1={y} y2={y} stroke="#888" strokeWidth={1.5}/>}
              {isSharp(note) && <text x={x-13} y={y+4} fontSize={13} fill="#aaa">♯</text>}
              {isFlat(note) && <text x={x-13} y={y+4} fontSize={13} fill="#88ccff">♭</text>}
              <ellipse cx={x} cy={y} rx={8} ry={6} fill="#F5A623" stroke="#F5A623" strokeWidth={1}
                transform={`rotate(-15,${x},${y})`}/>
              {/* Stem */}
              <line x1={x+7} y1={y} x2={x+7} y2={y-30} stroke="#F5A623" strokeWidth={1.5}/>
              {/* Note label below */}
              <text x={x} y={H-4} textAnchor="middle" fontSize={9} fill="#888">{note}</text>
            </g>
          );
        })}
        {notes.length === 0 && (
          <text x={W/2} y={lineY[2]+4} textAnchor="middle" fontSize={12} fill="#555">
            Selecciona raíz + tipo de acorde o escala
          </text>
        )}
      </svg>
    </div>
  );
}

// ─── DEGREE TABLE ────────────────────────────────────────────────────────────

function DegreeTable({ root }) {
  const major = SCALES["Mayor"].intervals;
  const scaleNotes = major.map(i => noteAtInterval(root, i));
  return (
    <div style={{marginTop:12}}>
      <div style={styles.cardLabel}>Grados en {root} Mayor</div>
      <div style={{display:"flex", gap:4, overflowX:"auto", paddingBottom:4}}>
        {DEGREE_INFO.map((d, i) => (
          <div key={d.roman} style={{
            background:"#1e1e1e", borderRadius:8, padding:"8px 10px",
            border:`1px solid ${d.color}33`, minWidth:70, flexShrink:0, textAlign:"center"
          }}>
            <div style={{fontSize:16, fontWeight:900, color:d.color}}>{d.roman}</div>
            <div style={{fontSize:15, fontWeight:700, color:"#F5A623", marginTop:2}}>{scaleNotes[i]}</div>
            <div style={{fontSize:9, color:"#888", marginTop:2, letterSpacing:.5}}>{d.name}</div>
            <div style={{fontSize:8, color:"#666", marginTop:2, lineHeight:1.3}}>{d.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── CHORD TAB ───────────────────────────────────────────────────────────────

function ChordTab() {
  const [root, setRoot] = useState("C");
  const [type, setType] = useState("Mayor");

  const chordData = CHORD_TYPES[type];
  const chordNotes = chordData.intervals.map(i => noteAtInterval(root, i));
  const chordName = `${root} ${type}`;

  // Role colors
  const roleColors = ["#F5A623","#7ED6A8","#E05C5C","#BB86FC","#F5A623"];

  const roots1 = ["C","C#","Db","D","D#","Eb","E","F"];
  const roots2 = ["F#","Gb","G","G#","Ab","A","A#","Bb","B"];

  return (
    <div style={styles.section}>
      <div style={styles.label}>Nota Raíz</div>
      <div style={styles.grid}>
        {roots1.map(n=>(
          <button key={n} style={styles.noteBtn(root===n, n.includes("b"))} onClick={()=>setRoot(n)}>{n}</button>
        ))}
      </div>
      <div style={styles.grid}>
        {roots2.map(n=>(
          <button key={n} style={styles.noteBtn(root===n, n.includes("b"))} onClick={()=>setRoot(n)}>{n}</button>
        ))}
      </div>

      <div style={styles.label}>Tipo de Acorde</div>
      <div style={styles.grid}>
        {Object.keys(CHORD_TYPES).map(t=>(
          <button key={t} style={styles.chordBtn(type===t)} onClick={()=>setType(t)}>{t}</button>
        ))}
      </div>

      {/* Chord Card */}
      <div style={styles.card}>
        <div style={styles.chordName}>{chordName}</div>
        <div style={styles.cardLabel}>Notas del Acorde</div>
        <div style={styles.notePillRow}>
          {chordNotes.map((note, i) => (
            <div key={i} style={styles.notePill(roleColors[i])}>
              <span style={styles.pillNote}>{note}</span>
              <span style={styles.pillDegree}>{chordData.degrees[i]}</span>
              <span style={styles.pillRole(roleColors[i])}>{chordData.roles[i]}</span>
            </div>
          ))}
        </div>
        <div style={styles.desc}>{chordData.desc}</div>
      </div>

      {/* Piano */}
      <div style={{...styles.card, borderLeft:"3px solid #7ED6A8"}}>
        <div style={styles.cardLabel}>🎹 Teclado — Digitación</div>
        <PianoKeyboard highlightNotes={chordNotes} />
      </div>

      {/* Staff */}
      <div style={{...styles.card, borderLeft:"3px solid #BB86FC"}}>
        <div style={styles.cardLabel}>🎼 Pentagrama (Clave de Sol)</div>
        <Staff notes={chordNotes} />
      </div>

      {/* Degree table */}
      <div style={{...styles.card, borderLeft:"3px solid #E05C5C"}}>
        <DegreeTable root={root} />
      </div>
    </div>
  );
}

// ─── SCALE TAB ───────────────────────────────────────────────────────────────

function ScaleTab() {
  const [root, setRoot] = useState("C");
  const [scaleName, setScaleName] = useState("Mayor");
  const scale = SCALES[scaleName];
  const scaleNotes = scale.intervals.map(i => noteAtInterval(root, i));
  const roots1 = ["C","C#","Db","D","D#","Eb","E","F"];
  const roots2 = ["F#","Gb","G","G#","Ab","A","A#","Bb","B"];

  return (
    <div style={styles.section}>
      <div style={styles.label}>Nota Raíz</div>
      <div style={styles.grid}>
        {roots1.map(n=>(
          <button key={n} style={styles.noteBtn(root===n, n.includes("b"))} onClick={()=>setRoot(n)}>{n}</button>
        ))}
      </div>
      <div style={styles.grid}>
        {roots2.map(n=>(
          <button key={n} style={styles.noteBtn(root===n, n.includes("b"))} onClick={()=>setRoot(n)}>{n}</button>
        ))}
      </div>

      <div style={styles.label}>Tipo de Escala</div>
      <div style={styles.grid}>
        {Object.keys(SCALES).map(s=>(
          <button key={s} style={styles.chordBtn(scaleName===s)} onClick={()=>setScaleName(s)}>{s}</button>
        ))}
      </div>

      <div style={styles.card}>
        <div style={styles.chordName}>{root} {scaleName}</div>
        <div style={styles.desc}>{scale.desc}</div>
        <div style={styles.notePillRow}>
          {scaleNotes.map((note,i)=>(
            <div key={i} style={styles.notePill("#F5A62344")}>
              <span style={styles.pillNote}>{note}</span>
              <span style={styles.pillDegree}>Grado {i+1}</span>
              <span style={styles.pillRole("#888")}>{DEGREE_INFO[i]?.name||""}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{...styles.card, borderLeft:"3px solid #7ED6A8"}}>
        <div style={styles.cardLabel}>🎹 Notas en el Teclado</div>
        <PianoKeyboard highlightNotes={scaleNotes} />
      </div>

      <div style={{...styles.card, borderLeft:"3px solid #BB86FC"}}>
        <div style={styles.cardLabel}>🎼 Pentagrama</div>
        <Staff notes={scaleNotes} />
      </div>

      <div style={{...styles.card, borderLeft:"3px solid #E05C5C"}}>
        <DegreeTable root={root} />
      </div>
    </div>
  );
}

// ─── MODES TAB ───────────────────────────────────────────────────────────────

function ModesTab() {
  const [root, setRoot] = useState("C");
  const [modeName, setModeName] = useState("Jónico (Mayor)");
  const mode = MODES[modeName];
  const modeNotes = mode.intervals.map(i => noteAtInterval(root, i));
  const modeDescriptions = {
    "Jónico (Mayor)":    "El modo más común. Escala mayor estándar. Sonido brillante y resuelto.",
    "Dórico":            "Menor con 6ª Mayor. Suena a jazz/rock. Usado por Santana, Miles Davis.",
    "Frigio":            "Menor con 2ª menor. Muy oscuro. Base del flamenco y metal.",
    "Lidio":             "Mayor con 4ª aumentada. Mágico y etéreo. Usado en cine y jazz.",
    "Mixolidio":         "Mayor con 7ª menor. Sonido bluesy. Dominante por naturaleza.",
    "Eólico (M. Natural)":"El modo menor más común. Melancólico. Base del pop/rock.",
    "Locrio":            "Modo más oscuro. Quinta disminuida. Raramente usado solo.",
  };
  const roots1 = ["C","C#","Db","D","D#","Eb","E","F"];
  const roots2 = ["F#","Gb","G","G#","Ab","A","A#","Bb","B"];

  return (
    <div style={styles.section}>
      <div style={styles.label}>Nota Raíz</div>
      <div style={styles.grid}>
        {roots1.map(n=>(<button key={n} style={styles.noteBtn(root===n,n.includes("b"))} onClick={()=>setRoot(n)}>{n}</button>))}
      </div>
      <div style={styles.grid}>
        {roots2.map(n=>(<button key={n} style={styles.noteBtn(root===n,n.includes("b"))} onClick={()=>setRoot(n)}>{n}</button>))}
      </div>

      <div style={styles.label}>Modo</div>
      <div style={styles.grid}>
        {Object.keys(MODES).map(m=>(
          <button key={m} style={styles.chordBtn(modeName===m)} onClick={()=>setModeName(m)}>{m}</button>
        ))}
      </div>

      <div style={styles.card}>
        <div style={styles.chordName}>{root} {modeName}</div>
        <div style={{...styles.desc, marginTop:0, marginBottom:10}}>
          <span style={{color:"#F5A623", fontWeight:700}}>{mode.mood}</span>
        </div>
        <div style={styles.desc}>{modeDescriptions[modeName]}</div>
        <div style={styles.notePillRow}>
          {modeNotes.map((note,i)=>(
            <div key={i} style={styles.notePill("#F5A62322")}>
              <span style={styles.pillNote}>{note}</span>
              <span style={styles.pillDegree}>G.{i+1}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{...styles.card, borderLeft:"3px solid #7ED6A8"}}>
        <div style={styles.cardLabel}>🎹 Teclado</div>
        <PianoKeyboard highlightNotes={modeNotes} />
      </div>

      <div style={{...styles.card, borderLeft:"3px solid #BB86FC"}}>
        <div style={styles.cardLabel}>🎼 Pentagrama</div>
        <Staff notes={modeNotes} />
      </div>

      {/* Mode chart — all 7 modes side by side */}
      <div style={{...styles.card, borderLeft:"3px solid #E05C5C"}}>
        <div style={styles.cardLabel}>Los 7 Modos de {root} Mayor</div>
        {Object.entries(MODES).map(([name, data], idx)=>{
          const notes = data.intervals.map(i=>noteAtInterval(root,i));
          return (
            <div key={name} style={{marginBottom:10, paddingBottom:10, borderBottom:"1px solid #222"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                <span style={{fontWeight:700, color:modeName===name?"#F5A623":"#ccc", fontSize:13}}>{name}</span>
                <span style={{fontSize:10, color:"#888"}}>{data.mood}</span>
              </div>
              <div style={{display:"flex", gap:4, marginTop:6, flexWrap:"wrap"}}>
                {notes.map((n,i)=>(
                  <span key={i} style={{
                    background:"#252525", borderRadius:4, padding:"3px 7px",
                    fontSize:11, color:i===0?"#F5A623":"#aaa", fontWeight:i===0?700:400
                  }}>{n}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── PRIVACY TAB ─────────────────────────────────────────────────────────────

function PrivacyTab() {
  return (
    <div style={styles.privacyWrap}>
      <div style={styles.privacyTitle}>📋 Aviso de Privacidad</div>
      <div style={{...styles.card, borderLeft:"3px solid #F5A623"}}>
        <p><strong style={{color:"#F5A623"}}>Belmar Chords</strong> — Explorador de Acordes</p>
        <p>Última actualización: Junio 2026</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>1. Datos que recopilamos</div>
        <p>Esta aplicación <strong>no recopila ningún dato personal</strong>. No se registran nombres, correos electrónicos, ubicaciones ni información de dispositivo.</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>2. Uso de la aplicación</div>
        <p>Belmar Chords funciona completamente de forma local en tu dispositivo. No envía datos a servidores externos. No requiere conexión a internet para su funcionamiento principal.</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>3. Almacenamiento local</div>
        <p>Las preferencias de usuario (nota seleccionada, tipo de acorde) se almacenan únicamente en la memoria de la sesión actual y no persisten entre sesiones.</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>4. Publicidad y terceros</div>
        <p>Esta aplicación <strong>no muestra publicidad</strong> y no comparte información con terceros. No utilizamos servicios de análisis ni rastreo de comportamiento.</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>5. Menores de edad</div>
        <p>Belmar Chords es una aplicación educativa musical apta para todas las edades. No recopila información de menores ni de ningún usuario.</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>6. Cambios a este aviso</div>
        <p>Cualquier actualización a este aviso de privacidad se reflejará en la aplicación con la fecha de última modificación.</p>

        <div style={{color:"#E05C5C", fontWeight:700, marginTop:16, marginBottom:4}}>7. Contacto</div>
        <p>Para preguntas sobre privacidad contacta a: <span style={{color:"#F5A623"}}>belmar.chords@gmail.com</span></p>

        <div style={{marginTop:20, padding:"12px 16px", background:"#252525", borderRadius:8, fontSize:12, color:"#888"}}>
          ✅ Sin recopilación de datos · ✅ Sin publicidad · ✅ Sin rastreo · ✅ Uso offline · ✅ Para todas las edades
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

const TABS = [
  { id:"chords", label:"🎵 Acordes" },
  { id:"scales", label:"🎼 Escalas" },
  { id:"modes",  label:"🌙 Modos" },
  { id:"privacy",label:"📋 Privacidad" },
];

export default function BelmarChords() {
  const [tab, setTab] = useState("chords");

  return (
    <div style={styles.app}>
      {/* Header / Logo */}
      <div style={styles.header}>
        <div style={styles.logoTitle}>
          <span style={{color:"#E05C5C",fontSize:22}}>♩</span>
          <span>Belmar</span>
          <span style={{color:"#E05C5C"}}>Chords</span>
          <span style={{color:"#E05C5C",fontSize:22}}>♪</span>
        </div>
        <div style={styles.logoSub}>Explorador de Acordes</div>
      </div>

      {/* Navigation */}
      <nav style={styles.nav}>
        {TABS.map(t=>(
          <button key={t.id} style={styles.navBtn(tab===t.id)} onClick={()=>setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>

      {/* Content */}
      {tab==="chords"  && <ChordTab />}
      {tab==="scales"  && <ScaleTab />}
      {tab==="modes"   && <ModesTab />}
      {tab==="privacy" && <PrivacyTab />}

      {/* Footer */}
      <div style={{textAlign:"center", padding:"16px 20px", color:"#444", fontSize:11, letterSpacing:1}}>
        BELMAR CHORDS · EXPLORADOR DE ACORDES · 2026
      </div>
    </div>
  );
}
