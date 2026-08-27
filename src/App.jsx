import React, { useState, useEffect, useCallback } from "react";
import { Users, Briefcase, Wallet, CheckSquare, Plus, Trash2, X, Loader2, Square, Search, Pencil, Repeat, Paperclip, Link2, FileText, Upload } from "lucide-react";

const STORAGE_KEY = "inova-dev-data";

const TIPOS = ["Site", "Vídeo", "Sistema", "Site + Vídeo"];
const STATUS_PROJETO = ["Orçamento", "Em andamento", "Revisão", "Entregue"];
const STATUS_FIN = ["Pendente", "Pago"];

const uid = () => Math.random().toString(36).slice(2, 10);
const norm = (s) => (s || "").toString().toLowerCase();

// ---- helpers de mensalidade recorrente ----
const pad2 = (n) => String(n).padStart(2, "0");
const monthKeyOf = (dateStr) => (dateStr ? dateStr.slice(0, 7) : null);
const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
  return label.replace(".", "").replace(/^\w/, (c) => c.toUpperCase());
};
const lastMonths = (n) => {
  const arr = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    arr.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  }
  return arr;
};
const currentMonthKey = () => lastMonths(1)[0];
const todayISO = () => new Date().toISOString().slice(0, 10);
const proximoMes = (mKey) => {
  let [y, m] = mKey.split("-").map(Number);
  m++;
  if (m > 12) { m = 1; y++; }
  return `${y}-${pad2(m)}`;
};

function SearchBar({ value, onChange, placeholder }) {
  return (
    <div style={{ position: "relative", marginBottom: 14 }}>
      <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
      <input
        style={{ ...inputStyle, width: "100%", paddingLeft: 30 }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

const emptyData = () => ({
  clients: [],
  projects: [],
  finance: [],
  tasks: [],
});

function Field({ label, children }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12 }}>
      <span style={{ color: "var(--muted)", letterSpacing: "0.04em", textTransform: "uppercase", fontFamily: "var(--mono)" }}>
        {label}
      </span>
      {children}
    </label>
  );
}

const inputStyle = {
  background: "var(--bg-deep)",
  border: "1px solid var(--grid-line)",
  color: "var(--ink)",
  borderRadius: 4,
  padding: "8px 10px",
  fontSize: 14,
  fontFamily: "var(--sans)",
  outline: "none",
};

function TitleBlock({ eyebrow, title, action }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        borderBottom: "2px solid var(--accent)",
        paddingBottom: 10,
        marginBottom: 18,
      }}
    >
      <div>
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, letterSpacing: "0.12em", color: "var(--accent)", textTransform: "uppercase" }}>
          {eyebrow}
        </div>
        <h2 style={{ margin: "2px 0 0", fontSize: 22, fontWeight: 700, color: "var(--ink)" }}>{title}</h2>
      </div>
      {action}
    </div>
  );
}

function Stamp({ children, tone = "muted" }) {
  const colors = {
    muted: { fg: "var(--muted)", bg: "transparent", border: "var(--grid-line)" },
    accent: { fg: "var(--accent)", bg: "rgba(255,107,53,0.1)", border: "var(--accent)" },
    success: { fg: "var(--success)", bg: "rgba(111,207,151,0.1)", border: "var(--success)" },
    warn: { fg: "var(--accent-alt)", bg: "rgba(255,200,87,0.1)", border: "var(--accent-alt)" },
    danger: { fg: "var(--danger)", bg: "rgba(255,90,90,0.12)", border: "var(--danger)" },
  }[tone];
  return (
    <span
      style={{
        fontFamily: "var(--mono)",
        fontSize: 10,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        padding: "3px 8px",
        borderRadius: 3,
        border: `1px solid ${colors.border}`,
        color: colors.fg,
        background: colors.bg,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

function statusTone(status) {
  if (["Entregue", "Pago"].includes(status)) return "success";
  if (["Em andamento"].includes(status)) return "accent";
  if (["Pendente", "Revisão"].includes(status)) return "warn";
  return "muted";
}

function IconBtn({ onClick, title, children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        background: "transparent",
        border: "1px solid var(--grid-line)",
        color: "var(--muted)",
        borderRadius: 4,
        width: 30,
        height: 30,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--accent)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--grid-line)")}
    >
      {children}
    </button>
  );
}

function PrimaryBtn({ onClick, children, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      style={{
        background: "var(--accent)",
        color: "#0A0F0C",
        border: "none",
        borderRadius: 4,
        padding: "9px 14px",
        fontSize: 13,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        gap: 6,
        cursor: "pointer",
        fontFamily: "var(--sans)",
      }}
    >
      {children}
    </button>
  );
}

// Checagem da senha de administrador. Ela não fica em texto puro no código —
// mas atenção: como este é um app 100% front-end (sem servidor), qualquer
// verificação feita aqui pode, em tese, ser encontrada por alguém que abra o
// console do navegador. Isso evita exclusões por engano/acesso casual, mas
// não deve ser tratado como segurança real de um sistema com backend.
const ADMIN_KEY_B64 = "MTExMQ==";
const validarSenhaAdmin = (valor) => {
  try {
    return atob(ADMIN_KEY_B64) === valor;
  } catch (e) {
    return false;
  }
};

function ConfirmDeleteModal({ label, onCancel, onConfirm }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(false);

  const confirmar = () => {
    if (validarSenhaAdmin(senha)) {
      onConfirm();
    } else {
      setErro(true);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
      onClick={onCancel}
    >
      <div style={{ ...cardStyle, width: 340, borderColor: "var(--danger)" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--danger)", textTransform: "uppercase", marginBottom: 10 }}>
          Confirmar exclusão
        </div>
        <div style={{ fontSize: 13, color: "var(--ink)", marginBottom: 4 }}>
          Tem certeza que deseja excluir {label}?
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14 }}>
          Essa ação não pode ser desfeita. Digite a senha de administrador para confirmar.
        </div>
        <Field label="Senha de administrador">
          <input
            type="password"
            autoFocus
            style={inputStyle}
            value={senha}
            onChange={(e) => {
              setSenha(e.target.value);
              setErro(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && confirmar()}
          />
        </Field>
        {erro && (
          <div style={{ marginTop: 8, fontSize: 12, color: "var(--danger)", fontFamily: "var(--mono)" }}>
            Senha incorreta.
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <PrimaryBtn onClick={confirmar}>
            <Trash2 size={14} /> Excluir
          </PrimaryBtn>
          <IconBtn onClick={onCancel} title="Cancelar">
            <X size={14} />
          </IconBtn>
        </div>
      </div>
    </div>
  );
}

export default function InovaDevDashboard() {
  const [data, setData] = useState(emptyData());
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("clientes");
  const [error, setError] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null); // { label, onConfirm }

  const requestDelete = useCallback((label, onConfirm) => {
    setPendingDelete({ label, onConfirm });
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setData({ ...emptyData(), ...JSON.parse(raw) });
      }
    } catch (e) {
      // chave inexistente ou dado corrompido no primeiro uso — tudo bem
    } finally {
      setLoaded(true);
    }
  }, []);

  const persist = useCallback((next) => {
    setData(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setError(null);
    } catch (e) {
      setError("Erro ao salvar os dados.");
    }
  }, []);

  if (!loaded) {
    return (
      <div style={{ ...shellStyle, alignItems: "center", justifyContent: "center", display: "flex" }}>
        <style>{globalCss}</style>
        <div style={{ color: "var(--muted)", display: "flex", gap: 8, alignItems: "center", fontFamily: "var(--sans)" }}>
          <Loader2 className="spin" size={18} /> Carregando painel...
        </div>
      </div>
    );
  }

  const clientName = (id) => data.clients.find((c) => c.id === id)?.nome || "—";
  const projectName = (id) => data.projects.find((p) => p.id === id)?.nome || "—";

  const NAV = [
    { id: "clientes", label: "Clientes", icon: Users },
    { id: "projetos", label: "Projetos", icon: Briefcase },
    { id: "financeiro", label: "Financeiro", icon: Wallet },
    { id: "mensalidades", label: "Mensalidades", icon: Repeat },
    { id: "tarefas", label: "Tarefas", icon: CheckSquare },
  ];

  return (
    <div style={shellStyle}>
      <style>{globalCss}</style>
      <aside
        style={{
          width: 220,
          borderRight: "1px solid var(--grid-line)",
          padding: "22px 14px",
          display: "flex",
          flexDirection: "column",
          gap: 26,
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--accent)", textTransform: "uppercase" }}>
            CRM
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "var(--ink)", lineHeight: 1.1 }}>Inova Dev</div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>Sites · Vídeos · Sistemas</div>
        </div>
        <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = tab === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 10px",
                  borderRadius: 4,
                  border: "none",
                  background: active ? "rgba(255,107,53,0.12)" : "transparent",
                  color: active ? "var(--accent)" : "var(--muted)",
                  fontFamily: "var(--sans)",
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                  textAlign: "left",
                  borderLeft: active ? "2px solid var(--accent)" : "2px solid transparent",
                }}
              >
                <Icon size={16} /> {n.label}
              </button>
            );
          })}
        </nav>
        <div style={{ marginTop: "auto", fontSize: 10, color: "var(--muted)", fontFamily: "var(--mono)" }}>
          rev. {new Date().toLocaleDateString("pt-BR")}
        </div>
      </aside>

      <main style={{ flex: 1, padding: "26px 32px", overflowY: "auto" }}>
        {error && (
          <div style={{ marginBottom: 14, fontSize: 12, color: "var(--accent-alt)", fontFamily: "var(--mono)" }}>{error}</div>
        )}
        {tab === "clientes" && <ClientesTab data={data} persist={persist} requestDelete={requestDelete} />}
        {tab === "projetos" && <ProjetosTab data={data} persist={persist} clientName={clientName} requestDelete={requestDelete} />}
        {tab === "financeiro" && <FinanceiroTab data={data} persist={persist} projectName={projectName} requestDelete={requestDelete} />}
        {tab === "mensalidades" && <MensalidadesTab data={data} persist={persist} clientName={clientName} />}
        {tab === "tarefas" && <TarefasTab data={data} persist={persist} projectName={projectName} requestDelete={requestDelete} />}
      </main>

      {pendingDelete && (
        <ConfirmDeleteModal
          label={pendingDelete.label}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            pendingDelete.onConfirm();
            setPendingDelete(null);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- CLIENTES ---------------- */
function ClientesTab({ data, persist, requestDelete }) {
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");

  const filtered = data.clients.filter((c) => {
    const q = norm(query);
    return !q || norm(c.nome).includes(q) || norm(c.empresa).includes(q) || norm(c.contato).includes(q);
  });

  const closeForm = () => {
    setForm(null);
    setEditingId(null);
    setFormError(null);
  };

  const save = () => {
    if (!form.nome.trim()) {
      setFormError("Preencha o nome do cliente.");
      return;
    }
    if (editingId) {
      persist({ ...data, clients: data.clients.map((c) => (c.id === editingId ? { ...c, ...form } : c)) });
    } else {
      persist({ ...data, clients: [...data.clients, { id: uid(), ...form }] });
    }
    closeForm();
  };

  const startEdit = (c) => {
    setForm({ nome: c.nome, empresa: c.empresa, contato: c.contato });
    setEditingId(c.id);
    setFormError(null);
  };

  const remove = (id, nome) => {
    requestDelete(`o cliente "${nome}"`, () => {
      persist({
        ...data,
        clients: data.clients.filter((c) => c.id !== id),
      });
    });
  };

  return (
    <div>
      <TitleBlock
        eyebrow="Cadastro"
        title="Clientes"
        action={
          !form && (
            <PrimaryBtn onClick={() => { setForm({ nome: "", empresa: "", contato: "" }); setEditingId(null); }}>
              <Plus size={14} /> Novo cliente
            </PrimaryBtn>
          )
        }
      />
      {form && (
        <div style={{ ...cardStyle, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--accent)", textTransform: "uppercase", marginBottom: 10 }}>
            {editingId ? "Editando cliente" : "Novo cliente"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 12, alignItems: "end" }}>
            <Field label="Nome*">
              <input
                autoFocus
                style={inputStyle}
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && save()}
              />
            </Field>
            <Field label="Empresa">
              <input style={inputStyle} value={form.empresa} onChange={(e) => setForm({ ...form, empresa: e.target.value })} onKeyDown={(e) => e.key === "Enter" && save()} />
            </Field>
            <Field label="Contato">
              <input style={inputStyle} value={form.contato} onChange={(e) => setForm({ ...form, contato: e.target.value })} placeholder="telefone / e-mail" onKeyDown={(e) => e.key === "Enter" && save()} />
            </Field>
            <div style={{ display: "flex", gap: 8 }}>
              <PrimaryBtn onClick={save}>Salvar</PrimaryBtn>
              <IconBtn onClick={closeForm} title="Cancelar"><X size={14} /></IconBtn>
            </div>
          </div>
          {formError && <div style={{ marginTop: 10, fontSize: 12, color: "var(--accent-alt)", fontFamily: "var(--mono)" }}>{formError}</div>}
        </div>
      )}

      {data.clients.length > 0 && (
        <SearchBar value={query} onChange={setQuery} placeholder="Buscar por nome, empresa ou contato..." />
      )}

      {data.clients.length === 0 && !form ? (
        <EmptyState text="Nenhum cliente cadastrado ainda. Adicione o primeiro." />
      ) : filtered.length === 0 ? (
        <EmptyState text="Nenhum cliente encontrado para essa busca." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((c) => (
            <div key={c.id} style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, color: "var(--ink)" }}>{c.nome}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{c.empresa || "—"} · {c.contato || "sem contato"}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <IconBtn onClick={() => startEdit(c)} title="Editar"><Pencil size={14} /></IconBtn>
                <IconBtn onClick={() => remove(c.id, c.nome)} title="Remover"><Trash2 size={14} /></IconBtn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- PROJETOS ---------------- */
function ProjetosTab({ data, persist, clientName, requestDelete }) {
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [anexoAberto, setAnexoAberto] = useState(null);
  const [novoLinkNome, setNovoLinkNome] = useState("");
  const [novoLinkUrl, setNovoLinkUrl] = useState("");
  const [erroUpload, setErroUpload] = useState("");

  const MAX_ARQUIVO_BYTES = 4 * 1024 * 1024; // ~4MB de folga pro limite de 5MB por chave do storage

  const filtered = data.projects.filter((p) => {
    const q = norm(query);
    return (
      !q ||
      norm(p.nome).includes(q) ||
      norm(clientName(p.clienteId)).includes(q) ||
      norm(p.tipo).includes(q) ||
      norm(p.status).includes(q)
    );
  });

  const closeForm = () => {
    setForm(null);
    setEditingId(null);
    setNovoLinkNome("");
    setNovoLinkUrl("");
    setErroUpload("");
  };

  const save = () => {
    if (!form.nome) return;
    const payload = {
      ...form,
      preco: form.preco ? parseFloat(form.preco) : null,
      recorrente: !!form.recorrente,
      valorMensal: form.recorrente && form.valorMensal ? parseFloat(form.valorMensal) : null,
      diaVencimento: form.recorrente && form.diaVencimento ? parseInt(form.diaVencimento, 10) : null,
      anexos: form.anexos || [],
    };
    if (editingId) {
      persist({ ...data, projects: data.projects.map((p) => (p.id === editingId ? { ...p, ...payload } : p)) });
    } else {
      persist({ ...data, projects: [...data.projects, { id: uid(), criadoEm: todayISO(), ...payload }] });
    }
    closeForm();
  };

  const startEdit = (p) => {
    setForm({
      nome: p.nome,
      clienteId: p.clienteId || "",
      tipo: p.tipo,
      status: p.status,
      preco: p.preco != null ? String(p.preco) : "",
      recorrente: !!p.recorrente,
      valorMensal: p.valorMensal != null ? String(p.valorMensal) : "",
      diaVencimento: p.diaVencimento != null ? String(p.diaVencimento) : "5",
      anexos: p.anexos || [],
    });
    setEditingId(p.id);
  };

  const updateStatus = (id, status) => {
    persist({ ...data, projects: data.projects.map((p) => (p.id === id ? { ...p, status } : p)) });
  };

  const remove = (id, nome) => {
    requestDelete(`o projeto "${nome}"`, () => {
      persist({ ...data, projects: data.projects.filter((p) => p.id !== id) });
    });
  };

  // anexos no formulário (antes de salvar) — ficam guardados em form.anexos até o "Salvar"
  const addLinkNoForm = () => {
    if (!novoLinkUrl.trim()) return;
    const anexo = {
      id: uid(),
      tipo: "link",
      nome: novoLinkNome.trim() || novoLinkUrl.trim(),
      url: novoLinkUrl.trim(),
      criadoEm: todayISO(),
    };
    setForm((f) => ({ ...f, anexos: [...(f.anexos || []), anexo] }));
    setNovoLinkNome("");
    setNovoLinkUrl("");
  };

  const addArquivoNoForm = (file) => {
    if (!file) return;
    if (file.size > MAX_ARQUIVO_BYTES) {
      setErroUpload("Arquivo muito grande pra salvar aqui (máx. ~4MB). Pra vídeos ou pastas grandes, adicione um link (Drive, WeTransfer etc).");
      return;
    }
    setErroUpload("");
    const reader = new FileReader();
    reader.onload = () => {
      const anexo = {
        id: uid(),
        tipo: "arquivo",
        nome: file.name,
        tamanho: file.size,
        mime: file.type,
        dataUrl: reader.result,
        criadoEm: todayISO(),
      };
      setForm((f) => ({ ...f, anexos: [...(f.anexos || []), anexo] }));
    };
    reader.onerror = () => setErroUpload("Não foi possível ler esse arquivo.");
    reader.readAsDataURL(file);
  };

  const removeAnexoNoForm = (anexoId, nome) => {
    requestDelete(`o anexo "${nome}"`, () => {
      setForm((f) => ({ ...f, anexos: (f.anexos || []).filter((a) => a.id !== anexoId) }));
    });
  };

  // remover anexo direto no card de um projeto já salvo (fora do formulário)
  const removeAnexoSalvo = (p, anexoId, nome) => {
    requestDelete(`o anexo "${nome}"`, () => {
      persist({
        ...data,
        projects: data.projects.map((pr) =>
          pr.id === p.id ? { ...pr, anexos: (pr.anexos || []).filter((a) => a.id !== anexoId) } : pr
        ),
      });
    });
  };

  const anexosField = !form ? null : (
    <div style={{ marginTop: 14, background: "var(--bg-deep)", border: "1px solid var(--grid-line)", borderRadius: 4, padding: 12 }}>
      <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
        <Paperclip size={13} /> Anexos do projeto
      </div>

      {form.anexos && form.anexos.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
          {form.anexos.map((a) => (
            <div
              key={a.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--bg-panel)",
                border: "1px solid var(--grid-line)",
                borderRadius: 4,
                padding: "6px 10px",
              }}
            >
              <a
                href={a.tipo === "link" ? a.url : a.dataUrl}
                target="_blank"
                rel="noreferrer"
                download={a.tipo === "arquivo" ? a.nome : undefined}
                style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--ink)", fontSize: 13, textDecoration: "none", overflow: "hidden" }}
              >
                {a.tipo === "link" ? <Link2 size={14} color="var(--accent)" /> : <FileText size={14} color="var(--accent)" />}
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.nome}</span>
              </a>
              <IconBtn onClick={() => removeAnexoNoForm(a.id, a.nome)} title="Remover anexo">
                <Trash2 size={13} />
              </IconBtn>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr auto", gap: 8, alignItems: "end" }}>
        <Field label="Nome do link">
          <input
            style={inputStyle}
            value={novoLinkNome}
            onChange={(e) => setNovoLinkNome(e.target.value)}
            placeholder="ex: Site publicado"
          />
        </Field>
        <Field label="URL">
          <input
            style={inputStyle}
            value={novoLinkUrl}
            onChange={(e) => setNovoLinkUrl(e.target.value)}
            placeholder="https://..."
            onKeyDown={(e) => e.key === "Enter" && addLinkNoForm()}
          />
        </Field>
        <PrimaryBtn onClick={addLinkNoForm}>
          <Link2 size={14} /> Add link
        </PrimaryBtn>
      </div>

      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          cursor: "pointer",
          fontSize: 12,
          color: "var(--accent)",
          fontFamily: "var(--mono)",
          width: "fit-content",
          marginTop: 10,
        }}
      >
        <Upload size={14} />
        Enviar arquivo
        <input
          type="file"
          style={{ display: "none" }}
          onChange={(e) => {
            addArquivoNoForm(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </label>
      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>
        Arquivos pequenos (até ~4MB) ficam salvos junto do projeto. Pra vídeos ou pastas grandes, use um link (Drive, WeTransfer etc).
        {editingId ? "" : " Eles só são gravados de verdade quando você clicar em Salvar."}
      </div>
      {erroUpload && <div style={{ fontSize: 12, color: "var(--danger)", fontFamily: "var(--mono)", marginTop: 6 }}>{erroUpload}</div>}
    </div>
  );

  return (
    <div>
      <TitleBlock
        eyebrow="Andamento"
        title="Projetos"
        action={
          !form && (
            <PrimaryBtn onClick={() => { setForm({ nome: "", clienteId: data.clients[0]?.id || "", tipo: TIPOS[0], status: STATUS_PROJETO[0], preco: "", recorrente: false, valorMensal: "", diaVencimento: "5", anexos: [] }); setEditingId(null); }}>
              <Plus size={14} /> Novo projeto
            </PrimaryBtn>
          )
        }
      />
      {form && (
        <div style={{ ...cardStyle, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--accent)", textTransform: "uppercase", marginBottom: 10 }}>
            {editingId ? "Editando projeto" : "Novo projeto"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr 1fr", gap: 12, alignItems: "end", marginBottom: 12 }}>
            <Field label="Nome do projeto">
              <input autoFocus style={inputStyle} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} onKeyDown={(e) => e.key === "Enter" && save()} />
            </Field>
            <Field label="Cliente">
              <select style={inputStyle} value={form.clienteId} onChange={(e) => setForm({ ...form, clienteId: e.target.value })}>
                <option value="">Sem cliente</option>
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
            </Field>
            <Field label="Tipo">
              <select style={inputStyle} value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select style={inputStyle} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUS_PROJETO.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "end", marginBottom: 14 }}>
            <Field label="Preço (R$)">
              <input type="number" step="0.01" min="0" style={inputStyle} value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} placeholder="0,00" onKeyDown={(e) => e.key === "Enter" && save()} />
            </Field>
            <div style={{ display: "flex", gap: 8 }}>
              <PrimaryBtn onClick={save}>Salvar</PrimaryBtn>
              <IconBtn onClick={closeForm} title="Cancelar"><X size={14} /></IconBtn>
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--ink)", cursor: "pointer", marginBottom: form.recorrente ? 12 : 0 }}>
            <input type="checkbox" checked={!!form.recorrente} onChange={(e) => setForm({ ...form, recorrente: e.target.checked })} style={{ accentColor: "var(--accent)", width: 16, height: 16 }} />
            Cobrança mensal recorrente (mensalidade)
          </label>

          {form.recorrente && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, background: "var(--bg-deep)", border: "1px solid var(--grid-line)", borderRadius: 4, padding: 12 }}>
              <Field label="Valor mensal (R$)">
                <input type="number" step="0.01" min="0" style={inputStyle} value={form.valorMensal} onChange={(e) => setForm({ ...form, valorMensal: e.target.value })} placeholder="0,00" />
              </Field>
              <Field label="Dia de vencimento">
                <input type="number" min="1" max="28" style={inputStyle} value={form.diaVencimento} onChange={(e) => setForm({ ...form, diaVencimento: e.target.value })} placeholder="ex: 5" />
              </Field>
            </div>
          )}

          {anexosField}
        </div>
      )}

      {data.projects.length > 0 && (
        <SearchBar value={query} onChange={setQuery} placeholder="Buscar por nome, cliente, tipo ou status..." />
      )}

      {data.projects.length === 0 && !form ? (
        <EmptyState text="Nenhum projeto ainda. Cadastre o primeiro trabalho." />
      ) : filtered.length === 0 ? (
        <EmptyState text="Nenhum projeto encontrado para essa busca." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((p) => (
            <div key={p.id} style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontWeight: 700, color: "var(--ink)" }}>{p.nome}</span>
                    <Stamp>{p.tipo}</Stamp>
                    {p.recorrente && (
                      <Stamp tone="accent">
                        Recorrente · {p.valorMensal != null ? p.valorMensal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—"}/mês
                      </Stamp>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>
                    {clientName(p.clienteId)}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {p.preco != null && (
                    <span style={{ fontFamily: "var(--mono)", fontWeight: 700, color: "var(--ink)" }}>
                      {p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </span>
                  )}
                  <IconBtn onClick={() => startEdit(p)} title="Editar"><Pencil size={14} /></IconBtn>
                  <IconBtn onClick={() => remove(p.id, p.nome)} title="Remover"><Trash2 size={14} /></IconBtn>
                </div>
              </div>
              <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
                {STATUS_PROJETO.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(p.id, s)}
                    style={{
                      cursor: "pointer",
                      background: "none",
                      border: "none",
                      padding: 0,
                      opacity: p.status === s ? 1 : 0.4,
                    }}
                  >
                    <Stamp tone={p.status === s ? statusTone(s) : "muted"}>{s}</Stamp>
                  </button>
                ))}
              </div>

              {p.anexos && p.anexos.length > 0 && (
                <div style={{ marginTop: 12, borderTop: "1px solid var(--grid-line)", paddingTop: 10 }}>
                  <button
                    onClick={() => setAnexoAberto(anexoAberto === p.id ? null : p.id)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      color: "var(--muted)",
                      fontFamily: "var(--mono)",
                      fontSize: 11,
                      textTransform: "uppercase",
                    }}
                  >
                    <Paperclip size={13} /> Anexos ({p.anexos.length})
                  </button>

                  {anexoAberto === p.id && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
                      {p.anexos.map((a) => (
                        <div
                          key={a.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            background: "var(--bg-deep)",
                            border: "1px solid var(--grid-line)",
                            borderRadius: 4,
                            padding: "6px 10px",
                          }}
                        >
                          <a
                            href={a.tipo === "link" ? a.url : a.dataUrl}
                            target="_blank"
                            rel="noreferrer"
                            download={a.tipo === "arquivo" ? a.nome : undefined}
                            style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--ink)", fontSize: 13, textDecoration: "none", overflow: "hidden" }}
                          >
                            {a.tipo === "link" ? <Link2 size={14} color="var(--accent)" /> : <FileText size={14} color="var(--accent)" />}
                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.nome}</span>
                          </a>
                          <IconBtn onClick={() => removeAnexoSalvo(p, a.id, a.nome)} title="Remover anexo">
                            <Trash2 size={13} />
                          </IconBtn>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- FINANCEIRO ---------------- */
function FinanceiroTab({ data, persist, projectName, requestDelete }) {
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [dataIni, setDataIni] = useState("");
  const [dataFim, setDataFim] = useState("");

  const filtered = data.finance.filter((f) => {
    const q = norm(query);
    const buscaOk =
      !q ||
      norm(f.descricao).includes(q) ||
      norm(projectName(f.projetoId)).includes(q) ||
      norm(f.status).includes(q);
    const periodoOk = (!dataIni || f.data >= dataIni) && (!dataFim || f.data <= dataFim);
    return buscaOk && periodoOk;
  });

  const periodoAtivo = !!(dataIni || dataFim);

  const closeForm = () => {
    setForm(null);
    setEditingId(null);
  };

  const save = () => {
    if (!form.projetoId || !form.valor) return;
    const payload = { ...form, valor: parseFloat(form.valor) };
    if (editingId) {
      persist({ ...data, finance: data.finance.map((f) => (f.id === editingId ? { ...f, ...payload } : f)) });
    } else {
      persist({ ...data, finance: [...data.finance, { id: uid(), ...payload }] });
    }
    closeForm();
  };

  const startEdit = (f) => {
    setForm({ descricao: f.descricao, projetoId: f.projetoId || "", valor: String(f.valor), status: f.status, data: f.data });
    setEditingId(f.id);
  };

  const toggleStatus = (id) => {
    persist({
      ...data,
      finance: data.finance.map((f) => (f.id === id ? { ...f, status: f.status === "Pago" ? "Pendente" : "Pago" } : f)),
    });
  };

  const remove = (id, descricao) => {
    requestDelete(`o lançamento "${descricao}"`, () => {
      persist({ ...data, finance: data.finance.filter((f) => f.id !== id) });
    });
  };

  const valorDoProjeto = (p) => {
    if (!p) return "";
    const v = p.recorrente && p.valorMensal != null ? p.valorMensal : p.preco;
    return v != null ? String(v) : "";
  };

  const escolherProjeto = (projetoId) => {
    const p = data.projects.find((pr) => pr.id === projetoId);
    setForm((f) => ({
      ...f,
      projetoId,
      descricao: p ? `Pagamento – ${p.nome}` : "",
      valor: valorDoProjeto(p),
    }));
  };

  const totalPago = filtered.filter((f) => f.status === "Pago").reduce((s, f) => s + f.valor, 0);
  const totalPendente = filtered.filter((f) => f.status === "Pendente").reduce((s, f) => s + f.valor, 0);
  const fmt = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div>
      <TitleBlock
        eyebrow="Caixa"
        title="Financeiro"
        action={
          !form && (
            <PrimaryBtn
              onClick={() => {
                const p = data.projects[0];
                setForm({
                  descricao: p ? `Pagamento – ${p.nome}` : "",
                  projetoId: p?.id || "",
                  valor: valorDoProjeto(p),
                  status: "Pendente",
                  data: new Date().toISOString().slice(0, 10),
                });
                setEditingId(null);
              }}
            >
              <Plus size={14} /> Novo lançamento
            </PrimaryBtn>
          )
        }
      />

      {data.finance.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "end", gap: 10, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", pointerEvents: "none" }} />
              <input
                style={{ ...inputStyle, width: "100%", paddingLeft: 30 }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por descrição, projeto ou status..."
              />
            </div>
            <Field label="De">
              <input type="date" style={inputStyle} value={dataIni} onChange={(e) => setDataIni(e.target.value)} />
            </Field>
            <Field label="Até">
              <input type="date" style={inputStyle} value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
            </Field>
            {periodoAtivo && (
              <IconBtn onClick={() => { setDataIni(""); setDataFim(""); }} title="Limpar período">
                <X size={14} />
              </IconBtn>
            )}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 12, marginBottom: 18 }}>
        <div style={{ ...cardStyle, flex: 1 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
            Recebido{(periodoAtivo || query) && " (filtrado)"}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--success)" }}>{fmt(totalPago)}</div>
        </div>
        <div style={{ ...cardStyle, flex: 1 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
            A receber{(periodoAtivo || query) && " (filtrado)"}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--accent-alt)" }}>{fmt(totalPendente)}</div>
        </div>
      </div>

      {form && (
        <div style={{ ...cardStyle, marginBottom: 16 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--accent)", textTransform: "uppercase", marginBottom: 10 }}>
            {editingId ? "Editando lançamento" : "Novo lançamento"}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1.3fr 0.8fr 1fr 0.8fr auto", gap: 12, alignItems: "end" }}>
            <Field label="Projeto">
              <select autoFocus style={inputStyle} value={form.projetoId} onChange={(e) => escolherProjeto(e.target.value)}>
                <option value="">Selecione um projeto</option>
                {data.projects.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </Field>
            <Field label="Valor (R$)">
              <input type="number" step="0.01" style={inputStyle} value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
            </Field>
            <Field label="Data">
              <input type="date" style={inputStyle} value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
            </Field>
            <Field label="Status">
              <select style={inputStyle} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUS_FIN.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <div style={{ display: "flex", gap: 8 }}>
              <PrimaryBtn onClick={save}>Salvar</PrimaryBtn>
              <IconBtn onClick={closeForm} title="Cancelar"><X size={14} /></IconBtn>
            </div>
          </div>
        </div>
      )}


      {data.finance.length === 0 && !form ? (
        <EmptyState text="Nenhum lançamento financeiro ainda." />
      ) : filtered.length === 0 ? (
        <EmptyState text="Nenhum lançamento encontrado para essa busca ou período." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered
            .slice()
            .sort((a, b) => (a.data < b.data ? 1 : -1))
            .map((f) => (
              <div key={f.id} style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 700, color: "var(--ink)" }}>{f.descricao}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {projectName(f.projetoId)} · {new Date(f.data + "T00:00:00").toLocaleDateString("pt-BR")}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontFamily: "var(--mono)", fontWeight: 700, color: "var(--ink)" }}>{fmt(f.valor)}</span>
                  <button onClick={() => toggleStatus(f.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                    <Stamp tone={statusTone(f.status)}>{f.status}</Stamp>
                  </button>
                  <IconBtn onClick={() => startEdit(f)} title="Editar"><Pencil size={14} /></IconBtn>
                  <IconBtn onClick={() => remove(f.id, f.descricao)} title="Remover"><Trash2 size={14} /></IconBtn>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- MENSALIDADES ---------------- */
function MensalidadesTab({ data, persist, clientName }) {
  const [query, setQuery] = useState("");
  const meses = lastMonths(6); // mais antigo -> mais recente
  const mesAtual = currentMonthKey();
  const fmt = (v) => (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const recorrentes = data.projects.filter((p) => p.recorrente);

  const filtered = recorrentes.filter((p) => {
    const q = norm(query);
    return !q || norm(p.nome).includes(q) || norm(clientName(p.clienteId)).includes(q);
  });

  const findLancamento = (projetoId, mesReferencia) =>
    data.finance.find((f) => f.projetoId === projetoId && f.mesReferencia === mesReferencia);

  // primeiro mês em que a mensalidade passa a valer: se o projeto nasceu depois
  // do dia de vencimento daquele mês, a primeira cobrança só cai no mês seguinte
  const primeiraCobranca = (p) => {
    const criado = p.criadoEm || todayISO();
    const mesCriacao = monthKeyOf(criado);
    const diaCriacao = parseInt(criado.slice(8, 10), 10);
    const dia = p.diaVencimento || 5;
    return diaCriacao <= dia ? mesCriacao : proximoMes(mesCriacao);
  };

  // só mostra meses a partir da primeira cobrança e até o mês atual (nada de mês futuro ainda não vencido)
  const mesesElegiveis = (p) => {
    const inicio = primeiraCobranca(p);
    return meses.filter((mKey) => mKey >= inicio && mKey <= mesAtual);
  };

  // um mês está vencido quando já passou do dia de vencimento (ou já é mês fechado) e ainda não foi pago
  const mesVencido = (p, mKey) => {
    const lanc = findLancamento(p.id, mKey);
    if (lanc && lanc.status === "Pago") return false;
    if (mKey < mesAtual) return true;
    const vencimento = `${mKey}-${pad2(p.diaVencimento || 5)}`;
    return todayISO() >= vencimento;
  };

  const estaVencido = (p) => mesesElegiveis(p).some((mKey) => mesVencido(p, mKey));

  // clica no mês: sem lançamento -> gera Pendente -> Pago -> volta pra Pendente
  const cicloMes = (p, mKey) => {
    const existente = findLancamento(p.id, mKey);
    if (!existente) {
      const novo = {
        id: uid(),
        projetoId: p.id,
        descricao: `Mensalidade – ${p.nome}`,
        valor: p.valorMensal || 0,
        status: "Pendente",
        data: mKey === mesAtual ? todayISO() : `${mKey}-${pad2(p.diaVencimento || 5)}`,
        mesReferencia: mKey,
        recorrente: true,
      };
      persist({ ...data, finance: [...data.finance, novo] });
    } else {
      const novoStatus = existente.status === "Pendente" ? "Pago" : "Pendente";
      persist({
        ...data,
        finance: data.finance.map((f) => (f.id === existente.id ? { ...f, status: novoStatus } : f)),
      });
    }
  };

  const mrr = recorrentes.reduce((s, p) => s + (p.valorMensal || 0), 0);
  const recebidoMes = data.finance
    .filter((f) => f.recorrente && f.mesReferencia === mesAtual && f.status === "Pago")
    .reduce((s, f) => s + f.valor, 0);
  const pendenteMes = data.finance
    .filter((f) => f.recorrente && f.mesReferencia === mesAtual && f.status === "Pendente")
    .reduce((s, f) => s + f.valor, 0);
  const vencidas = recorrentes.filter((p) => estaVencido(p)).length;

  return (
    <div>
      <TitleBlock eyebrow="Recorrência" title="Mensalidades" />

      <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div style={{ ...cardStyle, flex: 1, minWidth: 150 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
            MRR (previsto/mês)
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--ink)" }}>{fmt(mrr)}</div>
        </div>
        <div style={{ ...cardStyle, flex: 1, minWidth: 150 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
            Recebido em {monthLabel(mesAtual)}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--success)" }}>{fmt(recebidoMes)}</div>
        </div>
        <div style={{ ...cardStyle, flex: 1, minWidth: 150 }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
            Pendente em {monthLabel(mesAtual)}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--accent-alt)" }}>{fmt(pendenteMes)}</div>
        </div>
        <div style={{ ...cardStyle, flex: 1, minWidth: 150, borderColor: vencidas ? "var(--danger)" : "var(--grid-line)" }}>
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>
            Vencidas
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: vencidas ? "var(--danger)" : "var(--ink)" }}>
            {vencidas}
          </div>
        </div>
      </div>

      {recorrentes.length > 0 && (
        <SearchBar value={query} onChange={setQuery} placeholder="Buscar por cliente ou projeto..." />
      )}

      {recorrentes.length === 0 ? (
        <EmptyState text="Nenhum cliente com mensalidade recorrente ainda. Marque um projeto como recorrente na aba Projetos." />
      ) : filtered.length === 0 ? (
        <EmptyState text="Nenhum cliente encontrado para essa busca." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered
            .slice()
            .sort((a, b) => (estaVencido(b) ? 1 : 0) - (estaVencido(a) ? 1 : 0))
            .map((p) => {
            const vencido = estaVencido(p);
            return (
            <div key={p.id} style={{ ...cardStyle, borderColor: vencido ? "var(--danger)" : "var(--grid-line)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 700, color: vencido ? "var(--danger)" : "var(--ink)" }}>{p.nome}</span>
                    {vencido && <Stamp tone="danger">Vencida</Stamp>}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{clientName(p.clienteId)}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: "var(--mono)", fontWeight: 700, color: "var(--ink)" }}>{fmt(p.valorMensal)}/mês</span>
                  <Stamp>Vence dia {p.diaVencimento || "—"}</Stamp>
                </div>
              </div>
              {(() => {
                const elegiveis = mesesElegiveis(p);
                if (elegiveis.length === 0) {
                  return (
                    <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)", fontFamily: "var(--mono)" }}>
                      Primeira cobrança em {monthLabel(primeiraCobranca(p))}
                    </div>
                  );
                }
                return (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
                    {elegiveis.map((mKey) => {
                      const lanc = findLancamento(p.id, mKey);
                      const vencidoMes = mesVencido(p, mKey);
                      let tone;
                      let label;
                      if (lanc && lanc.status === "Pago") {
                        tone = "success";
                        label = "Pago";
                      } else if (vencidoMes) {
                        tone = "danger";
                        label = "Vencido";
                      } else if (!lanc) {
                        tone = "muted";
                        label = "Gerar";
                      } else {
                        tone = "warn";
                        label = "Pendente";
                      }
                      return (
                        <button
                          key={mKey}
                          onClick={() => cicloMes(p, mKey)}
                          title={`${monthLabel(mKey)} · ${label}`}
                          style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}
                        >
                          <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: vencidoMes ? "var(--danger)" : "var(--muted)" }}>{monthLabel(mKey)}</span>
                          <Stamp tone={tone}>{label}</Stamp>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          );})}
        </div>
      )}
    </div>
  );
}

/* ---------------- TAREFAS ---------------- */
function TarefasTab({ data, persist, projectName, requestDelete }) {
  const [texto, setTexto] = useState("");
  const [projetoId, setProjetoId] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");

  const matches = (t) => {
    const q = norm(query);
    return !q || norm(t.texto).includes(q) || norm(projectName(t.projetoId)).includes(q);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTexto("");
    setProjetoId("");
  };

  const save = () => {
    if (!texto.trim()) return;
    if (editingId) {
      persist({ ...data, tasks: data.tasks.map((t) => (t.id === editingId ? { ...t, texto, projetoId } : t)) });
    } else {
      persist({ ...data, tasks: [...data.tasks, { id: uid(), texto, projetoId, feita: false }] });
    }
    cancelEdit();
  };

  const startEdit = (t) => {
    setTexto(t.texto);
    setProjetoId(t.projetoId || "");
    setEditingId(t.id);
  };

  const toggle = (id) => {
    persist({ ...data, tasks: data.tasks.map((t) => (t.id === id ? { ...t, feita: !t.feita } : t)) });
  };

  const remove = (id, texto) => {
    requestDelete(`a tarefa "${texto}"`, () => {
      persist({ ...data, tasks: data.tasks.filter((t) => t.id !== id) });
    });
  };

  const pendentes = data.tasks.filter((t) => !t.feita && matches(t));
  const feitas = data.tasks.filter((t) => t.feita && matches(t));
  const semResultado = data.tasks.length > 0 && query && pendentes.length === 0 && feitas.length === 0;

  return (
    <div>
      <TitleBlock eyebrow="Checklist" title="Tarefas" />

      <div style={{ ...cardStyle, marginBottom: 18 }}>
        {editingId && (
          <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--accent)", textTransform: "uppercase", marginBottom: 10 }}>
            Editando tarefa
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12, alignItems: "end" }}>
          <Field label="Tarefa">
            <input style={inputStyle} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="ex: enviar orçamento do vídeo" onKeyDown={(e) => e.key === "Enter" && save()} />
          </Field>
          <Field label="Projeto (opcional)">
            <select style={inputStyle} value={projetoId} onChange={(e) => setProjetoId(e.target.value)}>
              <option value="">Sem projeto</option>
              {data.projects.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </Field>
          <div style={{ display: "flex", gap: 8 }}>
            <PrimaryBtn onClick={save}><Plus size={14} /> {editingId ? "Salvar" : "Adicionar"}</PrimaryBtn>
            {editingId && <IconBtn onClick={cancelEdit} title="Cancelar"><X size={14} /></IconBtn>}
          </div>
        </div>
      </div>

      {data.tasks.length > 0 && (
        <SearchBar value={query} onChange={setQuery} placeholder="Buscar por tarefa ou projeto..." />
      )}

      {data.tasks.length === 0 ? (
        <EmptyState text="Nenhuma tarefa por aqui. Adicione a primeira." />
      ) : semResultado ? (
        <EmptyState text="Nenhuma tarefa encontrada para essa busca." />
      ) : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: pendentes.length && feitas.length ? 22 : 0 }}>
            {pendentes.map((t) => (
              <TaskRow key={t.id} t={t} toggle={toggle} remove={remove} startEdit={startEdit} projectName={projectName} />
            ))}
          </div>
          {feitas.length > 0 && (
            <>
              <div style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)", textTransform: "uppercase", marginBottom: 8 }}>Concluídas</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {feitas.map((t) => (
                  <TaskRow key={t.id} t={t} toggle={toggle} remove={remove} startEdit={startEdit} projectName={projectName} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function TaskRow({ t, toggle, remove, startEdit, projectName }) {
  return (
    <div style={{ ...cardStyle, display: "flex", alignItems: "center", gap: 12, padding: "10px 14px" }}>
      <button onClick={() => toggle(t.id)} style={{ background: "none", border: "none", cursor: "pointer", color: t.feita ? "var(--success)" : "var(--muted)", display: "flex" }}>
        {t.feita ? <CheckSquare size={18} /> : <Square size={18} />}
      </button>
      <div style={{ flex: 1 }}>
        <div style={{ color: t.feita ? "var(--muted)" : "var(--ink)", textDecoration: t.feita ? "line-through" : "none" }}>{t.texto}</div>
        {t.projetoId && <div style={{ fontSize: 11, color: "var(--muted)" }}>{projectName(t.projetoId)}</div>}
      </div>
      <IconBtn onClick={() => startEdit(t)} title="Editar"><Pencil size={14} /></IconBtn>
      <IconBtn onClick={() => remove(t.id, t.texto)} title="Remover"><Trash2 size={14} /></IconBtn>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div style={{ ...cardStyle, borderStyle: "dashed", color: "var(--muted)", textAlign: "center", padding: "30px 20px", fontSize: 13 }}>
      {text}
    </div>
  );
}

const shellStyle = {
  display: "flex",
  minHeight: 560,
  background: "var(--bg-deep)",
  fontFamily: "var(--sans)",
  color: "var(--ink)",
  borderRadius: 8,
  overflow: "hidden",
  border: "1px solid var(--grid-line)",
};

const cardStyle = {
  background: "var(--bg-panel)",
  border: "1px solid var(--grid-line)",
  borderRadius: 6,
  padding: "14px 16px",
};

const globalCss = `
  :root {
    --bg-deep: #0A0F0C;
    --bg-panel: #10160F;
    --grid-line: #223028;
    --ink: #EAF5EA;
    --muted: #6E8A78;
    --accent: #2FE573;
    --accent-alt: #9FE62E;
    --success: #2FE573;
    --danger: #FF5C5C;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    --mono: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
  }
  * { box-sizing: border-box; }
  select { appearance: none; }
  ::-webkit-scrollbar { width: 8px; }
  ::-webkit-scrollbar-thumb { background: var(--grid-line); border-radius: 4px; }
  .spin { animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
`;
