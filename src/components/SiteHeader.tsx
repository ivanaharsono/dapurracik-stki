export default function SiteHeader() {
  return (
    <header style={{ borderBottom: "1px solid var(--border-hairline)", background: "var(--bg-surface)" }}>
      <div className="page-shell" style={{ minHeight: 72, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <a href="/" aria-label="DapurRacik beranda" className="editorial-title" style={{ minHeight: 48, display: "flex", alignItems: "center", fontSize: 24, color: "var(--text-primary)", textDecoration: "none" }}>DapurRacik</a>
        <nav aria-label="Navigasi utama">
          <a href="/evaluasi" className="secondary-button">Evaluasi IR</a>
        </nav>
      </div>
    </header>
  );
}
