const $ = id => document.getElementById(id);
const popup = new bootstrap.Modal("#popup");
const panels = new Map();   // panel number -> list of frames
let total = 1;
let current = 1;

async function loadGallery() {
  const res = await fetch("gallery.xml", { cache: "no-cache" });
  if (!res.ok) throw new Error(`gallery.xml returned HTTP ${res.status}`);
  const xml = new DOMParser().parseFromString(await res.text(), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("gallery.xml is not valid XML");

  const root = xml.documentElement;
  document.title = root.getAttribute("title");
  $("title").textContent = root.getAttribute("title");
  $("motto").textContent = root.getAttribute("motto");

  for (const el of xml.querySelectorAll("item")) {
    const item = {
      panel: Number(el.getAttribute("panel")),
      frame: Number(el.getAttribute("frame")),
      image: el.getAttribute("image"),
      caption: el.getAttribute("caption") || "",
      // 1 = keep the top, 0 = middle, -1 = keep the bottom
      yOffset: Math.max(-1, Math.min(1, Number(el.getAttribute("y-offset")) || 0))
    };
    if (!(item.panel >= 1 && item.frame >= 1)) continue;
    if (!panels.has(item.panel)) panels.set(item.panel, []);
    panels.get(item.panel).push(item);
    total = Math.max(total, item.panel);   // highest panel number = panel count
  }
  panels.forEach(list => list.sort((a, b) => a.frame - b.frame));
}

// Reads ?p=2&f=7 (and the short form ?=5)
function readURL() {
  const q = new URLSearchParams(location.search);
  let p = parseInt(q.get("p") ?? q.get(""), 10) || 1;
  p = Math.min(Math.max(p, 1), total);
  return { p, f: parseInt(q.get("f"), 10) || null };
}

function showPanel(p) {
  current = p;
  const items = panels.get(p) ?? [];
  $("grid").replaceChildren(...items.map(item => {
    const col = document.createElement("div");
    col.className = "col";
    const btn = document.createElement("button");
    btn.className = "frame";
    const img = new Image();
    img.src = item.image;
    img.alt = item.caption;
    img.style.objectPosition = `50% ${(1 - item.yOffset) * 50}%`;
    btn.append(img);
    btn.onclick = () => {
      history.replaceState(null, "", `?p=${p}&f=${item.frame}`);
      openPopup(item);
    };
    col.append(btn);
    return col;
  }));
  $("status").textContent = items.length ? "" : "No pictures in this panel yet.";

  /*$("prev").disabled = p === 1;
  $("next").disabled = p === total;
  [...$("dots").children].forEach((dot, i) => {
    if (i + 1 === p) dot.setAttribute("aria-current", "page");
    else dot.removeAttribute("aria-current");
  });*/
}

function openPopup(item) {
  $("popupImg").src = item.image;
  $("popupImg").alt = item.caption;
  const [malay, ...english] = item.caption.split("\n\n");
  const en = document.createElement("em");
  en.lang = "en";
  en.className = "d-block mt-3";
  en.textContent = english.join(" ");
  $("popupCaption").replaceChildren(malay, en);
  popup.show();
}

function goTo(p) {
  if (p < 1 || p > total || p === current) return;
  history.pushState(null, "", `?p=${p}`);
  showPanel(p);
  scrollTo(0, 0);
}

function render() {
  const { p, f } = readURL();
  showPanel(p);
  const item = panels.get(p)?.find(x => x.frame === f);
  if (item) openPopup(item);
  else popup.hide();
}

$("popup").addEventListener("hidden.bs.modal", () => {
  history.replaceState(null, "", `?p=${current}`);
});
//$("prev").onclick = () => goTo(current - 1);
//$("next").onclick = () => goTo(current + 1);
addEventListener("popstate", render);

loadGallery().then(() => {
  /*for (let i = 1; i <= total; i++) {
    const dot = document.createElement("button");
    dot.setAttribute("aria-label", `Panel ${i}`);
    dot.onclick = () => goTo(i);
    $("dots").append(dot);
  }*/
  render();
}).catch(err => {
  $("status").textContent = `Couldn't load the gallery: ${err.message}`;
});
