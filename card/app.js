const $ = id => document.getElementById(id);

async function loadCard() {
  const res = await fetch("cards.xml", { cache: "no-cache" });
  if (!res.ok) throw new Error(`cards.xml returned HTTP ${res.status}`);
  const xml = new DOMParser().parseFromString(await res.text(), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("cards.xml is not valid XML");

  const root = xml.documentElement;
  const panels = [...xml.querySelectorAll("panel")];

  // ?p=7 or ?=7; no query shows the first panel
  const q = new URLSearchParams(location.search);
  const wanted = q.get("p") ?? q.get("");
  const panel = wanted === null ? panels[0]
    : panels.find(el => el.getAttribute("id") === wanted);
  if (!panel) throw new Error(`Panel "${wanted ?? ""}" is not in cards.xml`);

  // A value on the panel overrides the shared value on <cards>
  const value = name => panel.getAttribute(name) ?? root.getAttribute(name) ?? "";

  $("number").textContent = panel.getAttribute("id");
  $("title").textContent = value("title");
  $("motto").textContent = value("motto");
  document.title = `Panel ${panel.getAttribute("id")} – ${value("title")}`;

  const logo = $("logo");
  if (value("logo")) {
    logo.onload = () => logo.hidden = false;
    logo.src = value("logo");
  }

  const site = value("website");
  $("website").hidden = !site;
  $("website").textContent = site;
  $("website").href = /^https?:\/\//.test(site) ? site : `https://${site}`;

  showQR(value("link"), panel.getAttribute("qrimage"));
  const i = panels.indexOf(panel);
  for (const [id, other] of [["prev", panels[i - 1]], ["next", panels[i + 1]]]) {
    if (other) $(id).href = `?p=${encodeURIComponent(other.getAttribute("id"))}`;
  }
  $("status").textContent = "";
  $("card").hidden = false;
}

function showQR(link, picture) {
  if (picture) {               // ready-made QR picture, if one is given
    const img = new Image();
    img.src = picture;
    img.alt = "QR code";
    $("qr").append(img);
    return;
  }
  if (!link) throw new Error("This panel has no link or qrimage");
  const qr = qrcode(0, "M");   // 0 = choose the size automatically
  qr.addData(new URL(link, location.href).href);
  qr.make();
  $("qr").innerHTML = qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
}

loadCard().catch(err => {
  $("status").textContent = `Couldn't show the card: ${err.message}`;
});
