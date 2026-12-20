// Country flags: site/img/flags/<slug>.png, e.g. "South Korea" -> south-korea.png. Display only.
const FLAG_BASE = new URL("img/flags/", document.currentScript.src).href;
const FLAG_ALIASES = { // other spellings -> file slug
  "united-arab-emeritus": "united-arab-emirates", "uae": "united-arab-emirates", "usa": "united-states", "us": "united-states",
  "korea-republic": "south-korea", "cote-d-ivoire": "ivory-coast", "czech-republic": "czechia", "turkiye": "turkey",
  "democratic-republic-of-the-congo": "dr-congo"
};
const flagGone = new Set(); // missing files, so refreshes do not request them again
function flagSlug(name) {
  const s = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return FLAG_ALIASES[s] || s;
}
function flagHTML(name) {
  const s = flagSlug(name), img = s && !flagGone.has(s) ? `<img src="${FLAG_BASE}${s}.png" alt="" data-slug="${s}" onerror="flagGone.add(this.dataset.slug);this.remove()">` : "";
  return `<span class="flag${s ? "" : " none"}" aria-hidden="true">${img}</span>`;
}
const ctry = name => name ? flagHTML(name) + esc(name) : "";
// Admin country boxes: keep a flag just before each one (a sibling, so focus is never disturbed).
const FLAG_INPUTS = '#nc,#chc,input[data-f="country"],input[data-hf="country"],input[data-hf="clubCountry"],input[data-capf="country"],input[data-dqf="country"]';
function flagInputs() {
  document.querySelectorAll(FLAG_INPUTS).forEach(i => {
    const slug = flagSlug(i.value), old = i.previousElementSibling, has = old && old.classList.contains("flag");
    if (has && old.dataset.for === slug) return;
    if (has) old.remove();
    i.insertAdjacentHTML("beforebegin", flagHTML(i.value));
    i.previousElementSibling.dataset.for = slug;
  });
}
new MutationObserver(flagInputs).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener("input", () => setTimeout(flagInputs));
