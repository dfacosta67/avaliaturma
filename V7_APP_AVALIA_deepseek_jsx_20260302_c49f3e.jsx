import React, { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════
const DEFAULT_AGRUPAMENTO = "Agrupamento de Escolas Pintor José de Brito";
const PERIODOS = ["1.º Período", "2.º Período", "3.º Período"];

const NIVEIS = [
  { n: 1, label: "Fraco",             cor: "#e84040" },
  { n: 2, label: "Não Satisfaz",      cor: "#e87200" },
  { n: 3, label: "Satisfaz",          cor: "#f0a500" },
  { n: 4, label: "Satisfaz Bastante", cor: "#2dab6e" },
  { n: 5, label: "Excelente",         cor: "#1d8fe8" },
];

const ATITUDES = [
  { id: "comportamento",    label: "Comportamento",    emoji: "🎭", nivel1: "Nunca", nivel5: "Sempre" },
  { id: "cooperacao",       label: "Cooperação",       emoji: "🤝", nivel1: "Nunca", nivel5: "Sempre" },
  { id: "responsabilidade", label: "Responsabilidade", emoji: "📋", nivel1: "Nunca", nivel5: "Sempre" },
  { id: "superacao",        label: "Superação",        emoji: "🚀", nivel1: "Nunca", nivel5: "Sempre" },
  { id: "respeito",         label: "Respeito",         emoji: "🌟", nivel1: "Nunca", nivel5: "Sempre" },
];

const ATITUDE_LABELS = {
  1: "Nunca",
  2: "Raramente",
  3: "Às vezes",
  4: "Frequentemente",
  5: "Sempre"
};

const HEADER_COLOR = "#65BFA1";

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════
const uid = () => Math.random().toString(36).slice(2, 9);
const nivelInfo = n => NIVEIS.find(x => x.n === Math.round(n)) ?? NIVEIS[2];
const nivelColor = n => n ? nivelInfo(n).cor : "var(--text2)";
const nivelLabel = n => n ? nivelInfo(n).label : "—";
const atitudeLabel = n => n ? ATITUDE_LABELS[n] || `Nível ${n}` : "—";
const normalizeEmail = e => (e || "").trim().toLowerCase();

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(str + "_at_salt_2025"));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

// ═══════════════════════════════════════════════════════════════════════════════
// CORRIGIDO: Hook useLocalStorage com suporte para chave de utilizador
// ═══════════════════════════════════════════════════════════════════════════════
function useLocalStorage(key, initialValue, userSpecific = false, userId = null) {
  // Se for específico do utilizador, adicionar o ID à chave
  const storageKey = userSpecific && userId ? `${key}_${userId}` : key;
  
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = localStorage.getItem(storageKey);
      if (item) {
        console.log(`✅ Carregado ${storageKey} do localStorage:`, JSON.parse(item));
        return JSON.parse(item);
      }
      console.log(`🆕 Inicializando ${storageKey} com valor padrão`);
      return typeof initialValue === 'function' ? initialValue() : initialValue;
    } catch (error) {
      console.error(`❌ Erro ao carregar ${storageKey}:`, error);
      return typeof initialValue === 'function' ? initialValue() : initialValue;
    }
  });

  const setValue = useCallback((value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      console.log(`💾 A guardar ${storageKey}:`, valueToStore);
      setStoredValue(valueToStore);
      localStorage.setItem(storageKey, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`❌ Erro ao guardar ${storageKey}:`, error);
    }
  }, [storageKey, storedValue]);

  return [storedValue, setValue];
}

const AVATAR_COLORS = ["#e85d2a","#8b5cf6","#2dab6e","#1d8fe8","#f0a500","#e84040"];
const avatarColor = nome => AVATAR_COLORS[(nome || "").charCodeAt(0) % AVATAR_COLORS.length];

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES (mantido igual - ver código anterior)
// ═══════════════════════════════════════════════════════════════════════════════
const getStyles = dark => ` ... `; // (mesmo código dos estilos anteriores)

// ═══════════════════════════════════════════════════════════════════════════════
// ICONS (mantido igual)
// ═══════════════════════════════════════════════════════════════════════════════
const ICONS = { ... }; // (mesmo código dos ícones anterior)
function Icon({ name, size = 22 }) { ... }

// ═══════════════════════════════════════════════════════════════════════════════
// SHARED UI COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════
function Toast({ msg }) {
  return <div className={`toast${msg ? " show" : ""}`}>{msg}</div>;
}

function Drawer({ open, onClose, title, children }) { ... }

function ConfirmDrawer({ open, msg, onConfirm, onCancel, danger }) { ... }

function NivelSelector({ value, onChange, readOnly, isAtitude = false }) { ... }

// ═══════════════════════════════════════════════════════════════════════════════
// ── AUTH: LOGIN SCREEN (CORRIGIDO) ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════
function LoginScreen({ professores, adminEmail, adminHash, onLogin, agrupamento, darkMode }) {
  const [email,   setEmail]   = useState("");
  const [pin,     setPin]     = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);
  const [showProfSelector, setShowProfSelector] = useState(false);
  const [profsWithEmail, setProfsWithEmail] = useState([]);

  const handleLogin = async () => {
    setError(""); setLoading(true);
    const em = normalizeEmail(email);
    if (!em || !pin.trim()) { setError("Preenche o e-mail e o PIN."); setLoading(false); return; }
    const h = await sha256(pin.trim());

    // Admin
    if (em === normalizeEmail(adminEmail)) {
      if (h === adminHash) { 
        onLogin({ 
          role: "admin", 
          email: em, 
          nome: "Diretor(a) de Turma",
          id: "admin" 
        }); 
        setLoading(false); 
        return; 
      }
      setError("PIN incorreto."); setLoading(false); return;
    }
    
    // Professor - PODE TER MÚLTIPLAS DISCIPLINAS COM O MESMO EMAIL
    const profs = professores.filter(p => normalizeEmail(p.email) === em);
    if (profs.length === 0) { 
      setError("E-mail não registado. Pede ao Diretor de Turma para te adicionar."); 
      setLoading(false); 
      return; 
    }
    
    // Verificar PIN para todos os professores com este email
    const profsValidos = profs.filter(p => h === p.pinHash);
    
    if (profsValidos.length === 0) { 
      setError("PIN incorreto."); 
      setLoading(false); 
      return; 
    }
    
    if (profsValidos.length === 1) {
      // Apenas um professor com este email
      onLogin({ 
        role: "professor", 
        email: em, 
        nome: profsValidos[0].nome, 
        disciplinaId: profsValidos[0].disciplinaId, 
        profId: profsValidos[0].id,
        multipleDisciplinas: false
      });
    } else {
      // Múltiplos professores - mostrar seletor
      setProfsWithEmail(profsValidos);
      setShowProfSelector(true);
    }
    setLoading(false);
  };

  const selectProfessor = (prof) => {
    onLogin({ 
      role: "professor", 
      email: normalizeEmail(email), 
      nome: prof.nome, 
      disciplinaId: prof.disciplinaId, 
      profId: prof.id,
      multipleDisciplinas: true
    });
    setShowProfSelector(false);
  };

  return (
    <div className="login-page">
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🏫</div>
        <div style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 30, color: "var(--accent)" }}>AvaliaTurma</div>
        <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 4, maxWidth: 280, margin: "6px auto 0" }}>{agrupamento}</div>
      </div>

      <div className="login-card">
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontFamily: "Syne", fontWeight: 800, fontSize: 22, color: "var(--text)" }}>Bem-vindo(a) 👋</div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 4 }}>Introduz as tuas credenciais de acesso.</div>
        </div>

        {error && <div className="login-err">⚠️ {error}</div>}

        {!showProfSelector ? (
          <>
            <div className="input-group">
              <label className="input-label">E-mail Institucional</label>
              <input className="input-field" type="email" value={email}
                onChange={e => setEmail(e.target.value)} placeholder="nome@escola.pt"
                onKeyDown={e => e.key === "Enter" && handleLogin()} autoComplete="email" />
            </div>

            <div className="input-group">
              <label className="input-label">PIN de Acesso</label>
              <div style={{ position: "relative" }}>
                <input className="input-field" type={showPin ? "text" : "password"}
                  value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  placeholder="PIN numérico (4-8 dígitos)"
                  style={{ paddingRight: 48 }}
                  onKeyDown={e => e.key === "Enter" && handleLogin()} autoComplete="current-password" />
                <button onClick={() => setShowPin(v => !v)}
                  style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text2)", padding: 4 }}>
                  <Icon name={showPin ? "eyeoff" : "eye"} size={18} />
                </button>
              </div>
            </div>

            <button className="btn btn-primary btn-full" style={{ marginTop: 8, padding: 14, fontSize: 15, borderRadius: 12 }}
              onClick={handleLogin} disabled={loading}>
              {loading ? "A verificar..." : "Entrar →"}
            </button>
          </>
        ) : (
          <div>
            <div style={{ marginBottom: 16, fontSize: 14, color: "var(--text2)" }}>
              Este email tem acesso a múltiplas disciplinas. Seleciona com qual queres entrar:
            </div>
            {profsWithEmail.map(prof => (
              <button
                key={prof.id}
                className="btn btn-secondary"
                style={{ width: "100%", marginBottom: 8, justifyContent: "flex-start" }}
                onClick={() => selectProfessor(prof)}
              >
                📚 {prof.disciplinaNome || "Sem disciplina"} - {prof.nome}
              </button>
            ))}
          </div>
        )}

        <div style={{ marginTop: 18, padding: "12px 14px", background: "var(--bg3)", borderRadius: 10, fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>
          💡 Primeiro acesso? Pede ao Diretor(a) de Turma que registe o teu e-mail e te comunique o PIN.
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── SETUP SCREEN (first run — admin sets email + PIN) ─────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════
function SetupScreen({ onSetup, agrupamento }) {
  const [email, setEmail]   = useState("");
  const [pin,   setPin]     = useState("");
  const [pin2,  setPin2]    = useState("");
  const [show,  setShow]    = useState(false);
  const [error, setError]   = useState("");
  const [saving,setSaving]  = useState(false);

  const handleSetup = async () => {
    setError("");
    if (!email.trim()) { setError("Introduz o teu e-mail."); return; }
    if (pin.length < 4) { setError("O PIN deve ter pelo menos 4 dígitos."); return; }
    if (pin !== pin2)   { setError("Os PINs não coincidem."); return; }
    setSaving(true);
    const h = await sha256(pin);
    onSetup(normalizeEmail(email), h);
    setSaving(false);
  };

  return ( ... ); // (mesmo código)
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── GESTÃO DE PROFESSORES (Admin only) - SUPORTA MÚLTIPLAS DISCIPLINAS
// ═══════════════════════════════════════════════════════════════════════════════
function ProfessoresScreen({ professores, setProfessores, disciplinas, showToast, onBack }) {
  const [form,       setForm]       = useState(false);
  const [editing,    setEditing]    = useState(null);
  const [confirmId,  setConfirmId]  = useState(null);
  const [discDrawer, setDiscDrawer] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [fNome,  setFNome]  = useState("");
  const [fEmail, setFEmail] = useState("");
  const [fPin,   setFPin]   = useState("");
  const [fDisc,  setFDisc]  = useState("");

  const reset = () => { setFNome(""); setFEmail(""); setFPin(""); setFDisc(""); setEditing(null); };

  const openEdit = p => {
    setEditing(p); 
    setFNome(p.nome); 
    setFEmail(p.email); 
    setFPin(""); 
    setFDisc(p.disciplinaId || ""); 
    setForm(true);
  };

  const saveProf = async () => {
    if (!fNome.trim() || !fEmail.trim()) { showToast("Nome e e-mail são obrigatórios"); return; }
    if (!editing && !fPin.trim())        { showToast("Define um PIN para este professor"); return; }
    if (fPin && fPin.length < 4)         { showToast("O PIN deve ter pelo menos 4 dígitos"); return; }
    if (!fDisc) { showToast("Seleciona uma disciplina"); return; }
    
    const em = normalizeEmail(fEmail);
    
    // Permite o mesmo email para múltiplos professores (disciplinas diferentes)
    if (editing) {
      const dup = professores.find(p => 
        normalizeEmail(p.email) === em && 
        p.id !== editing.id && 
        p.disciplinaId === fDisc
      );
      if (dup) { 
        showToast("Já existe um professor com este email para esta disciplina"); 
        return; 
      }
    } else {
      const dup = professores.find(p => 
        normalizeEmail(p.email) === em && 
        p.disciplinaId === fDisc
      );
      if (dup) { 
        showToast("Já existe um professor com este email para esta disciplina"); 
        return; 
      }
    }
    
    setSaving(true);
    const pinHash = fPin.trim() ? await sha256(fPin.trim()) : editing?.pinHash ?? "";
    
    const discNome = disciplinas.find(d => d.id === fDisc)?.nome || "";
    
    if (editing) {
      setProfessores(p => p.map(x => x.id === editing.id ? { 
        ...x, 
        nome: fNome, 
        email: em, 
        disciplinaId: fDisc, 
        disciplinaNome: discNome,
        pinHash 
      } : x));
      showToast("Professor atualizado ✓");
    } else {
      setProfessores(p => [...p, { 
        id: uid(), 
        nome: fNome, 
        email: em, 
        disciplinaId: fDisc, 
        disciplinaNome: discNome,
        pinHash 
      }]);
      showToast("Professor adicionado ✓");
    }
    setSaving(false); setForm(false); reset();
  };

  const delProf = () => {
    setProfessores(p => p.filter(x => x.id !== confirmId));
    setConfirmId(null); showToast("Professor removido");
  };

  const discNome = id => disciplinas.find(d => d.id === id)?.nome ?? "—";

  // Agrupar professores por email
  const professoresPorEmail = professores.reduce((acc, prof) => {
    if (!acc[prof.email]) {
      acc[prof.email] = [];
    }
    acc[prof.email].push(prof);
    return acc;
  }, {});

  return ( ... ); // (resto do código igual)
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── HOME SCREEN (com cores pastel) ────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════════
function HomeScreen({ turmas, alunos, disciplinas, turmaAtual, onChangeTurma, onNavigate, agrupamento, diretor }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const t  = turmas.find(x => x.id === turmaAtual);
  const nA = alunos.filter(a => a.turmaId === turmaAtual).length;

  const PASTEL_COLORS = [
    { bg: "#FFB3BA", text: "#4A4A4A" },
    { bg: "#BAFFC9", text: "#4A4A4A" },
    { bg: "#B5EAD7", text: "#4A4A4A" },
    { bg: "#C7CEEA", text: "#4A4A4A" },
    { bg: "#FFDAC1", text: "#4A4A4A" },
  ];

  const PAGES = [
    { id: "dashboard",  emoji: "📊", label: "Dashboard",    desc: "Visão geral e estatísticas" },
    { id: "avalia",     emoji: "✨", label: "Avalia",        desc: "Níveis e atitudes por aluno" },
    { id: "relatorios", emoji: "📈", label: "Relatórios",    desc: "Relatório completo por aluno" },
    { id: "gestao",     emoji: "⚙️", label: "Gestão",        desc: "Turmas · Disciplinas · Alunos" },
    { id: "settings",   emoji: "🔐", label: "Configurações", desc: "Agrupamento e professores" },
  ];

  return ( ... ); // (resto do código)
}

// ═══════════════════════════════════════════════════════════════════════════════
// ── GESTÃO, AVALIA, RELATÓRIOS, DASHBOARD, SETTINGS ───────────────────────────
// (código dos componentes anterior, mantido igual)
// ═══════════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════════
// ── APP ROOT - CORRIGIDO COM SUPORTE PARA MÚLTIPLOS UTILIZADORES
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const sysDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

  // ESTADO GLOBAL (partilhado por todos os utilizadores)
  // Usar chaves sem especificidade de utilizador
  const [darkMode,    setDarkMode]    = useLocalStorage("darkMode",    sysDark, false);
  const [agrupamento, setAgrupamento] = useLocalStorage("agrupamento", DEFAULT_AGRUPAMENTO, false);
  const [diretor,     setDiretor]     = useLocalStorage("diretor",     "", false);
  const [adminEmail,  setAdminEmail]  = useLocalStorage("adminEmail",  "", false);
  const [adminHash,   setAdminHash]   = useLocalStorage("adminHash",   "", false);
  const [professores, setProfessores] = useLocalStorage("professores", [], false);
  const [turmas,      setTurmas]      = useLocalStorage("turmas",      [], false);
  const [disciplinas, setDisciplinas] = useLocalStorage("disciplinas", [], false);
  const [alunos,      setAlunos]      = useLocalStorage("alunos",      [], false);
  const [avaliaNotas, setAvaliaNotas] = useLocalStorage("avaliaNotas", {}, false);
  const [turmaAtual,  setTurmaAtual]  = useLocalStorage("turmaAtual",  null, false);

  // Session state (não persistido)
  const [session,   setSession]   = useState(null);
  const [activeTab, setActiveTab] = useState("home");
  const [screen,    setScreen]    = useState(null);
  const [toast,     setToast]     = useState("");
  const toastRef = useRef();

  // Inicializar com dados de exemplo se não houver nada
  useEffect(() => {
    if (turmas.length === 0) {
      setTurmas([
        { id: "t1", nome: "8.º A", ano: "2024/2025" },
        { id: "t2", nome: "9.º B", ano: "2024/2025" },
      ]);
    }
    if (disciplinas.length === 0) {
      setDisciplinas([
        { id: "d1", nome: "Matemática", professor: "Prof. Ana Silva" },
        { id: "d2", nome: "Português",  professor: "Prof. João Costa" },
        { id: "d3", nome: "Ciências",   professor: "Prof. Marta Sousa" },
      ]);
    }
    if (alunos.length === 0) {
      setAlunos([
        { id: "a1", nome: "Ana Pereira",    numero: 1, turmaId: "t1" },
        { id: "a2", nome: "Bruno Santos",   numero: 2, turmaId: "t1" },
        { id: "a3", nome: "Carla Oliveira", numero: 3, turmaId: "t1" },
        { id: "a4", nome: "David Lima",     numero: 1, turmaId: "t2" },
        { id: "a5", nome: "Eva Ferreira",   numero: 2, turmaId: "t2" },
      ]);
    }
    if (!turmaAtual && turmas.length > 0) {
      setTurmaAtual(turmas[0].id);
    }
  }, []);

  // Sync dark mode
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const h = e => setDarkMode(e.matches);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);

  const showToast = msg => {
    setToast(msg);
    clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(""), 2600);
  };

  const navigate = to => {
    if (to === "settings") { setScreen("settings"); return; }
    if (to === "gestao" && session?.role !== "admin") return;
    setScreen(null);
    setActiveTab(to);
  };

  const logout = () => { setSession(null); setActiveTab("home"); setScreen(null); };

  const isAdmin = session?.role === "admin";
  const NAV_ADMIN = [
    { id: "home",       label: "Início",     icon: "home"      },
    { id: "dashboard",  label: "Dashboard",  icon: "dashboard" },
    { id: "avalia",     label: "Avalia",     icon: "avalia"    },
    { id: "relatorios", label: "Relatórios", icon: "report"    },
    { id: "gestao",     label: "Gestão",     icon: "settings"  },
  ];
  const NAV_PROF = [
    { id: "avalia",     label: "Avalia",     icon: "avalia"  },
    { id: "relatorios", label: "Relatórios", icon: "report"  },
  ];
  const navItems = isAdmin ? NAV_ADMIN : NAV_PROF;
  const isMain = !screen;

  // Setup inicial
  if (!adminEmail || !adminHash) {
    return (
      <>
        <style>{getStyles(darkMode)}</style>
        <SetupScreen onSetup={(em, h) => { setAdminEmail(em); setAdminHash(h); }} agrupamento={agrupamento} />
      </>
    );
  }

  // Login
  if (!session) {
    return (
      <>
        <style>{getStyles(darkMode)}</style>
        <LoginScreen 
          professores={professores} 
          adminEmail={adminEmail} 
          adminHash={adminHash}
          onLogin={s => { 
            setSession(s); 
            setActiveTab(s.role === "admin" ? "home" : "avalia"); 
          }}
          agrupamento={agrupamento} 
          darkMode={darkMode} 
        />
      </>
    );
  }

  // Main App
  return (
    <>
      <style>{getStyles(darkMode)}</style>
      <Toast msg={toast} />

      <div style={{ position: "relative", flex: 1, overflow: "hidden" }}>
        <div className={`screen ${isMain ? "active" : "exit"}`}>
          
          {/* Barra de informação do professor */}
          {!isAdmin && (
            <div style={{ background: "#1d8fe811", borderBottom: "1px solid #1d8fe833", padding: "6px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: avatarColor(session.nome), display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "Syne", fontWeight: 800, fontSize: 13 }}>
                  {session.nome?.charAt(0) || "P"}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>{session.nome}</div>
                  {session.disciplinaId && (
                    <div style={{ fontSize: 10, color: "var(--blue)" }}>📚 {disciplinas.find(d=>d.id===session.disciplinaId)?.nome}</div>
                  )}
                </div>
              </div>
              <button className="btn btn-secondary" style={{ padding: "4px 12px", fontSize: 11, gap: 5 }} onClick={logout}>
                <Icon name="logout" size={13}/> Sair
              </button>
            </div>
          )}

          {/* Conteúdo das telas */}
          {isAdmin && activeTab === "home" && (
            <HomeScreen 
              turmas={turmas} 
              alunos={alunos} 
              disciplinas={disciplinas}
              turmaAtual={turmaAtual} 
              onChangeTurma={setTurmaAtual}
              onNavigate={navigate} 
              agrupamento={agrupamento} 
              diretor={diretor} 
            />
          )}
          {isAdmin && activeTab === "dashboard" && (
            <DashboardScreen 
              turmas={turmas} 
              alunos={alunos} 
              disciplinas={disciplinas}
              avaliaNotas={avaliaNotas} 
              turmaAtual={turmaAtual} 
            />
          )}
          {activeTab === "avalia" && (
            <AvaliaScreen 
              avaliaNotas={avaliaNotas} 
              setAvaliaNotas={setAvaliaNotas}
              alunos={alunos} 
              disciplinas={disciplinas} 
              turmas={turmas}
              turmaAtual={turmaAtual} 
              showToast={showToast} 
              session={session} 
            />
          )}
          {activeTab === "relatorios" && (
            <RelatoriosScreen 
              avaliaNotas={avaliaNotas} 
              alunos={alunos}
              disciplinas={disciplinas} 
              turmas={turmas}
              turmaAtual={turmaAtual} 
              session={session} 
            />
          )}
          {isAdmin && activeTab === "gestao" && (
            <GestaoScreen 
              turmas={turmas} 
              setTurmas={setTurmas}
              disciplinas={disciplinas} 
              setDisciplinas={setDisciplinas}
              alunos={alunos} 
              setAlunos={setAlunos}
              turmaAtual={turmaAtual} 
              setTurmaAtual={setTurmaAtual}
              showToast={showToast} 
            />
          )}

          {/* Navegação inferior */}
          <nav className="bottom-nav">
            {navItems.map(item => (
              <button key={item.id}
                className={`nav-item${activeTab === item.id && isMain ? " active" : ""}`}
                onClick={() => { setScreen(null); setActiveTab(item.id); }}>
                <Icon name={item.icon} size={21} />
                <span>{item.label}</span>
              </button>
            ))}
            {!isAdmin && (
              <button className="nav-item" onClick={logout}>
                <Icon name="logout" size={21} />
                <span>Sair</span>
              </button>
            )}
          </nav>
        </div>

        {/* Telas empilhadas (Settings, Professores) */}
        <div className={`screen ${screen === "settings" ? "active" : "hidden"}`}>
          {screen === "settings" && (
            <SettingsScreen 
              onBack={() => setScreen(null)}
              darkMode={darkMode} 
              setDarkMode={setDarkMode}
              showToast={showToast} 
              turmas={turmas}
              agrupamento={agrupamento} 
              setAgrupamento={setAgrupamento}
              diretor={diretor} 
              setDiretor={setDiretor}
              onManageProfessores={() => setScreen("professores")}
              onLogout={logout} 
            />
          )}
        </div>

        <div className={`screen ${screen === "professores" ? "active" : "hidden"}`}>
          {screen === "professores" && (
            <ProfessoresScreen
              professores={professores} 
              setProfessores={setProfessores}
              disciplinas={disciplinas} 
              showToast={showToast}
              onBack={() => setScreen("settings")} 
            />
          )}
        </div>
      </div>
    </>
  );
}