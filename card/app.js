const $ = id => document.getElementById(id);

async function loadCard() {
  const res = await fetch("cards.xml", { cache: "no-cache" });
  if (!res.ok) throw new Error(`cards.xml returned HTTP ${res.status}`);
  const xml = new DOMParser().parseFromString(await res.text(), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("cards.xml is not valid XML");

  const root = xml.documentElement;
  const panels = [...xml.querySelectorAll("panel")];

  const q = new URLSearchParams(location.search);
  const wanted = q.get("p") ?? q.get("");
  const panel = wanted === null ? panels[0]
    : panels.find(el => el.getAttribute("id") === wanted);
  if (!panel) throw new Error(`Panel "${wanted ?? ""}" is not in cards.xml`);

  const value = name => panel.getAttribute(name) ?? root.getAttribute(name) ?? "";

  $("number").textContent = panel.getAttribute("id");
  $("title").textContent = value("title");    // Malay
  $("motto").textContent = value("motto");    // English
  document.title = `Panel ${panel.getAttribute("id")} – ${value("title")}`;

  const picture = panel.getAttribute("qrimage");
  if (picture) {
    const img = new Image();
    img.src = picture;
    img.alt = "QR code";
    $("qr").append(img);
  } else {
    const link = value("link");
    if (!link) throw new Error("This panel has no link or qrimage");
    const qr = qrcode(0, "M");
    qr.addData(new URL(link, location.href).href);
    qr.make();
    $("qr").innerHTML = qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
  }

  const i = panels.indexOf(panel);
  for (const [id, other] of [["prev", panels[i - 1]], ["next", panels[i + 1]]]) {
    if (other) $(id).href = `?p=${encodeURIComponent(other.getAttribute("id"))}`;
  }

  $("status").textContent = "";
  $("nav").hidden = false;
  $("card").hidden = false;
}

loadCard().catch(err => {
  $("status").textContent = `Couldn't show the card: ${err.message}`;
});
