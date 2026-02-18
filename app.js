/* Kali Command Buddy - PWA
   Focused on safe defensive/admin Linux + Kali usage.
*/

const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "kcb_data_v1";

const builtIn = [
  // File & navigation
  { id:"pwd", name:"pwd", cat:"Files & Navigation", cmd:"pwd", desc:"Show current working directory." },
  { id:"ls", name:"ls", cat:"Files & Navigation", cmd:"ls -lah", desc:"List files (human readable, hidden, details)." },
  { id:"cd", name:"cd", cat:"Files & Navigation", cmd:"cd /path/to/folder", desc:"Change directory." },
  { id:"find", name:"find", cat:"Files & Navigation", cmd:"find . -type f -name \"*.log\"", desc:"Find files by name/type." },
  { id:"du", name:"du", cat:"Files & Navigation", cmd:"du -sh * | sort -h", desc:"See which folders take space." },

  // Viewing & text
  { id:"cat", name:"cat", cat:"Text & Viewing", cmd:"cat file.txt", desc:"Print file contents." },
  { id:"less", name:"less", cat:"Text & Viewing", cmd:"less /var/log/auth.log", desc:"View a file page by page." },
  { id:"head", name:"head", cat:"Text & Viewing", cmd:"head -n 50 file.txt", desc:"First lines of a file." },
  { id:"tail", name:"tail", cat:"Text & Viewing", cmd:"tail -f /var/log/syslog", desc:"Follow a log file in real time." },
  { id:"grep", name:"grep", cat:"Text & Viewing", cmd:"grep -Rni \"error\" /var/log", desc:"Search text (recursive, line numbers, case-insensitive)." },
  { id:"sed", name:"sed", cat:"Text & Viewing", cmd:"sed -n '1,120p' file.txt", desc:"Print a range of lines." },
  { id:"awk", name:"awk", cat:"Text & Viewing", cmd:"awk '{print $1,$3}' file.txt", desc:"Extract columns/fields." },

  // Users & permissions
  { id:"whoami", name:"whoami", cat:"Users & Permissions", cmd:"whoami", desc:"Show current user." },
  { id:"id", name:"id", cat:"Users & Permissions", cmd:"id", desc:"Show user/group IDs." },
  { id:"chmod", name:"chmod", cat:"Users & Permissions", cmd:"chmod 640 file.txt", desc:"Change permissions (owner read/write, group read)." },
  { id:"chown", name:"chown", cat:"Users & Permissions", cmd:"sudo chown user:group file.txt", desc:"Change file owner/group." },
  { id:"sudo", name:"sudo", cat:"Users & Permissions", cmd:"sudo -l", desc:"Show what sudo permissions you have." },

  // Processes & system
  { id:"ps", name:"ps", cat:"System & Processes", cmd:"ps aux | head", desc:"List running processes." },
  { id:"top", name:"top", cat:"System & Processes", cmd:"top", desc:"Live process monitor." },
  { id:"htop", name:"htop", cat:"System & Processes", cmd:"htop", desc:"Better process monitor (if installed)." },
  { id:"kill", name:"kill", cat:"System & Processes", cmd:"kill -9 <PID>", desc:"Force stop a process by PID." },
  { id:"uname", name:"uname", cat:"System & Processes", cmd:"uname -a", desc:"Kernel + system info." },
  { id:"df", name:"df", cat:"System & Processes", cmd:"df -h", desc:"Disk free space (human readable)." },
  { id:"free", name:"free", cat:"System & Processes", cmd:"free -h", desc:"Memory usage." },

  // Packages (Kali/Debian)
  { id:"apt_update", name:"apt update", cat:"Packages", cmd:"sudo apt update", desc:"Refresh package lists." },
  { id:"apt_upgrade", name:"apt upgrade", cat:"Packages", cmd:"sudo apt upgrade", desc:"Upgrade installed packages." },
  { id:"apt_install", name:"apt install", cat:"Packages", cmd:"sudo apt install <package>", desc:"Install a package." },
  { id:"apt_search", name:"apt search", cat:"Packages", cmd:"apt search <keyword>", desc:"Search packages." },

  // Network diagnostics (safe)
  { id:"ip", name:"ip", cat:"Networking (Diagnostics)", cmd:"ip a", desc:"Show network interfaces + IP addresses." },
  { id:"ip_route", name:"ip route", cat:"Networking (Diagnostics)", cmd:"ip route", desc:"Show routing table." },
  { id:"ping", name:"ping", cat:"Networking (Diagnostics)", cmd:"ping -c 4 1.1.1.1", desc:"Check connectivity (4 pings)." },
  { id:"dig", name:"dig", cat:"Networking (Diagnostics)", cmd:"dig example.com", desc:"DNS lookup." },
  { id:"nslookup", name:"nslookup", cat:"Networking (Diagnostics)", cmd:"nslookup example.com", desc:"DNS lookup (simple)." },
  { id:"curl", name:"curl", cat:"Networking (Diagnostics)", cmd:"curl -I https://example.com", desc:"Fetch HTTP headers." },
  { id:"wget", name:"wget", cat:"Networking (Diagnostics)", cmd:"wget -S --spider https://example.com", desc:"Check a URL without downloading the full file." },

  // Logs & services
  { id:"journalctl", name:"journalctl", cat:"Logs & Services", cmd:"journalctl -xe", desc:"View systemd logs with details." },
  { id:"systemctl", name:"systemctl", cat:"Logs & Services", cmd:"systemctl status ssh", desc:"Check service status." },
  { id:"ss", name:"ss", cat:"Logs & Services", cmd:"ss -tulpn", desc:"Show listening ports and processes (local view)." },

  // Archives & hashing (integrity checks)
  { id:"tar", name:"tar", cat:"Archives & Integrity", cmd:"tar -czf backup.tar.gz folder/", desc:"Create tar.gz archive." },
  { id:"unzip", name:"unzip", cat:"Archives & Integrity", cmd:"unzip file.zip", desc:"Extract a zip file." },
  { id:"sha256", name:"sha256sum", cat:"Archives & Integrity", cmd:"sha256sum file.iso", desc:"Compute SHA-256 hash (integrity check)." },

  // SSH (legit remote admin)
  { id:"ssh", name:"ssh", cat:"Remote Admin", cmd:"ssh user@server", desc:"Remote login (only with permission)." },
  { id:"scp", name:"scp", cat:"Remote Admin", cmd:"scp file.txt user@server:/tmp/", desc:"Copy files over SSH (only with permission)." },
];

const categories = ["All", ...Array.from(new Set(builtIn.map(x => x.cat))).sort(), "Custom"];

let state = loadState();
let showOnlyFavs = false;
let deferredPrompt = null;

// ---------- PWA install ----------
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $("installBtn").classList.remove("hidden");
});

$("installBtn").addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt = null;
  $("installBtn").classList.add("hidden");
});

// ---------- Offline SW ----------
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(()=>{});
}

// ---------- UI setup ----------
function init(){
  // category selects
  const catSel = $("category");
  catSel.innerHTML = categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  catSel.value = "All";

  const newCat = $("newCat");
  newCat.innerHTML = Array.from(new Set(builtIn.map(x => x.cat))).sort()
    .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  $("newCat").value = "Files & Navigation";

  $("search").addEventListener("input", render);
  $("category").addEventListener("change", render);

  $("showFavs").addEventListener("click", () => {
    showOnlyFavs = !showOnlyFavs;
    $("showFavs").textContent = showOnlyFavs ? "⭐ Showing" : "⭐";
    render();
  });

  $("addBtn").addEventListener("click", addCustom);
  $("resetBtn").addEventListener("click", resetAll);

  render();
}
init();

function allItems(){
  return [...builtIn, ...state.custom];
}

function render(){
  const q = $("search").value.trim().toLowerCase();
  const cat = $("category").value;

  let items = allItems();

  if (cat !== "All") {
    if (cat === "Custom") items = items.filter(x => state.custom.some(c => c.id === x.id));
    else items = items.filter(x => x.cat === cat);
  }

  if (q) {
    items = items.filter(x =>
      x.name.toLowerCase().includes(q) ||
      x.cmd.toLowerCase().includes(q) ||
      x.desc.toLowerCase().includes(q) ||
      x.cat.toLowerCase().includes(q)
    );
  }

  if (showOnlyFavs) items = items.filter(x => state.favs.includes(x.id));

  const list = $("list");
  if (!items.length){
    list.innerHTML = `<div class="panel"><div class="muted">No results. Try a different search.</div></div>`;
    return;
  }

  list.innerHTML = items.map(item => cardHTML(item)).join("");

  // attach handlers
  items.forEach(item => {
    const head = document.querySelector(`[data-head="${cssSafe(item.id)}"]`);
    const body = document.querySelector(`[data-body="${cssSafe(item.id)}"]`);
    const copyBtn = document.querySelector(`[data-copy="${cssSafe(item.id)}"]`);
    const favBtn = document.querySelector(`[data-fav="${cssSafe(item.id)}"]`);
    const delBtn = document.querySelector(`[data-del="${cssSafe(item.id)}"]`);

    head.addEventListener("click", () => {
      body.classList.toggle("open");
    });

    copyBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await copyText(item.cmd);
      toast("Copied 📋");
    });

    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFav(item.id);
      favBtn.classList.toggle("favOn", state.favs.includes(item.id));
      favBtn.textContent = state.favs.includes(item.id) ? "⭐ Favorited" : "⭐ Favorite";
    });

    if (delBtn){
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteCustom(item.id);
      });
    }
  });
}

function cardHTML(item){
  const isFav = state.favs.includes(item.id);
  const isCustom = state.custom.some(c => c.id === item.id);

  return `
    <article class="card">
      <div class="cardHead" data-head="${escapeHtml(item.id)}">
        <div>
          <h3 class="name">${escapeHtml(item.name)}</h3>
          <div class="meta">${escapeHtml(item.desc)}</div>
        </div>
        <div class="badge">${escapeHtml(item.cat)}</div>
      </div>

      <div class="cardBody" data-body="${escapeHtml(item.id)}">
        <div class="cmd">${escapeHtml(item.cmd)}</div>
        <div class="tools">
          <button class="smallBtn" data-copy="${escapeHtml(item.id)}">📋 Copy</button>
          <button class="smallBtn ${isFav ? "favOn":""}" data-fav="${escapeHtml(item.id)}">
            ${isFav ? "⭐ Favorited" : "⭐ Favorite"}
          </button>
          ${isCustom ? `<button class="smallBtn" data-del="${escapeHtml(item.id)}">🗑️ Delete</button>` : ``}
        </div>
      </div>
    </article>
  `;
}

function addCustom(){
  const name = $("newName").value.trim();
  const cmd = $("newCmd").value.trim();
  const desc = $("newDesc").value.trim();
  const cat = $("newCat").value;

  if (!name || !cmd || !desc){
    toast("Please fill name, example, and description.");
    return;
  }

  const id = "c_" + cryptoSafeId();

  state.custom.unshift({ id, name, cmd, desc, cat });
  saveState();

  $("newName").value = "";
  $("newCmd").value = "";
  $("newDesc").value = "";
  toast("Added ✅");

  $("category").value = "All";
  render();
}

function deleteCustom(id){
  state.custom = state.custom.filter(x => x.id !== id);
  state.favs = state.favs.filter(x => x !== id);
  saveState();
  toast("Deleted 🗑️");
  render();
}

function toggleFav(id){
  if (state.favs.includes(id)) state.favs = state.favs.filter(x => x !== id);
  else state.favs.unshift(id);
  saveState();
}

function resetAll(){
  const ok = confirm("Reset your custom commands and favorites?");
  if (!ok) return;
  state = { favs: [], custom: [] };
  localStorage.removeItem(STORAGE_KEY);
  toast("Reset done.");
  render();
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { favs: [], custom: [] };
    const parsed = JSON.parse(raw);
    return {
      favs: Array.isArray(parsed.favs) ? parsed.favs : [],
      custom: Array.isArray(parsed.custom) ? parsed.custom : [],
    };
  }catch{
    return { favs: [], custom: [] };
  }
}

function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

async function copyText(text){
  try{
    await navigator.clipboard.writeText(text);
  }catch{
    // fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

function toast(msg){
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(()=> t.classList.add("hidden"), 1300);
}

function escapeHtml(s){
  return String(s)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll("\"","&quot;")
    .replaceAll("'","&#039;");
}
function cssSafe(s){ return String(s).replaceAll("\"",""); }

function cryptoSafeId(){
  // Good enough: random base36
  return Math.random().toString(36).slice(2,10);
}
