import Logo from "./Logo";

const LINKS = [
  ["home", "Home"],
  ["flashcards", "Flashcards"],
  ["quiz", "Quiz"],
  ["upload", "Upload data"],
  ["log", "Log session"]
];

export default function Navbar({ view, setView, name, onLogout }) {
  return (
    <nav className="sticky top-0 z-10 border-b-2 border-mist bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
        <button onClick={() => setView("home")} aria-label="EduPulse home"><Logo /></button>
        <div className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
          {LINKS.map(([key, label]) => (
            <button key={key} onClick={() => setView(key)} aria-current={view === key ? "page" : undefined}
              className={`whitespace-nowrap rounded-xl px-4 py-2 font-bold ${view === key ? "bg-brand text-white" : "text-deep hover:bg-mist"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm font-bold sm:inline">{name}</span>
          <button onClick={onLogout} className="btn btn-light">Log out</button>
        </div>
      </div>
    </nav>
  );
}
