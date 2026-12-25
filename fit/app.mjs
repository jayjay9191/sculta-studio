const samples = SAMPLE_DATA;
const $ = (id) => document.getElementById(id),
  fmt = (x) => Number(x.toFixed(3)),
  mm = (x) => fmt(x) + " mm";
let en = navigator.language.slice(0, 2) !== "zh",
  key = "bad",
  model,
  bytes,
  name,
  report,
  seq = 0;
const tr = (cn, us) => (en ? us : cn);
const fields = ["w", "h", "t", "p", "d", "tol"];
function labels() {
  document.documentElement.lang = en ? "en" : "zh";
  const dict = {
    lang: ["English", "中文"],
    title: ["安装孔位符合图纸吗？", "Will the holes line up?"],
    a: ["01  原板", "01  Original"],
    bad: ["02  旧孔距", "02  Stale holes"],
    good: ["03  已校正", "03  Corrected"],
    open: ["↑  打开 STL", "↑  Open STL"],
    spec: ["目标尺寸", "Target dimensions"],
    json: ["导出报告", "Save JSON"],
    stl: ["保存原件", "Save original"],
    limits: [
      "仅支持水平放置、沿 X 排列的双圆通孔矩形平板。二进制 STL，最多 4 万面，按毫米读取。孔径取等分圆顶点拟合值。",
      "Binary STL in mm, up to 40k triangles. Flat XY plates with two round through holes along X. Diameter uses regular polygon vertices.",
    ],
    local: [
      "本地计算 · 可拖入文件 · 仅核对所列尺寸，非制造认证",
      "LOCAL ONLY · DROP AN STL · DIMENSION CHECK ONLY",
    ],
  };
  for (const [k, v] of Object.entries(dict)) $(k).textContent = tr(...v);
  const names = en
    ? ["Width", "Height", "Thickness", "X pitch", "Diameter", "Tolerance ±"]
    : ["板宽", "板高", "板厚", "水平孔距", "孔径", "公差 ±"];
  fields.forEach((k, i) => ($("label" + k).textContent = names[i]));
  render();
}
$("fields").innerHTML = fields
  .map(
    (k, i) =>
      '<label><span id="label' +
      k +
      '"></span><input id="' +
      k +
      '" type="number" min="0" step="any" value="' +
      [80, 30, 6, 64, 4, 0.1][i] +
      '"></label>',
  )
  .join("");
function render() {
  const s = Object.fromEntries(fields.map((k) => [k, $(k).valueAsNumber]));
  for (const id of ["a", "bad", "good"])
    $(id).setAttribute("aria-pressed", id === key);
  $("sub").textContent =
    key === "user"
      ? tr(
          "请按设计图填写目标尺寸，核对已导出的网格。",
          "Enter the drawing dimensions to check the exported mesh.",
        )
      : tr(
          "板宽增加了 20 mm。切换三个真实 STL 样件，检查孔位是否跟着移动。",
          "The plate grew by 20 mm. Compare three STL exports to see if the holes moved with it.",
        );
  $("file").textContent = name || "";
  $("stl").disabled = !model;
  $("json").disabled = true;
  for (const id of ["drawing", "metrics", "legend", "note"])
    $(id).replaceChildren();
  const status = $("status");
  status.style.color = "#ff8f74";
  if (!model) {
    status.textContent = tr(
      "无法核验此网格，请检查格式与结构",
      "Unsupported mesh or invalid STL",
    );
    return;
  }
  if (
    !Object.values(s).every((x) => x >= 0.001 && x <= 20000) ||
    s.p + s.d >= s.w ||
    s.d >= s.h ||
    s.d >= s.p
  ) {
    status.textContent = tr(
      "请检查目标尺寸和公差",
      "Check dimensions and tolerance",
    );
    return;
  }
  const m = model,
    res = compare(m, s),
    accent = res.pass ? "#73e0ba" : "#ff8f74";
  report = {
    file: name,
    units: "mm",
    target: s,
    measured: m,
    ...res,
    deltaOrder: [
      "width",
      "height",
      "thickness",
      "pitch",
      "leftCenter",
      "rightCenter",
      "leftDiameter",
      "rightDiameter",
    ],
  };
  $("json").disabled = false;
  status.style.color = accent;
  status.textContent = res.pass
    ? tr("✓  尺寸符合", "✓  Within tolerance")
    : tr("×  尺寸超差", "×  Outside tolerance");
  const k = Math.min(600 / Math.max(m.w, s.w), 212 / Math.max(m.h, s.h)),
    x = 380 - (Math.max(s.w, m.w) * k) / 2,
    y = 172 + (Math.max(s.h, m.h) * k) / 2 - m.h * k;
  const points = m.holes.map((a) => [
    x + a.x * k,
    y + (m.h - a.y) * k,
    (a.d * k) / 2,
  ]);
  const text = (x, y, t, c) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" text-anchor="middle" fill="' +
    c +
    '" font-family="Consolas,monospace" font-size="20">' +
    t +
    "</text>";
  const dim = (l, r, y, t, c) =>
    '<path d="M' +
    l +
    " " +
    y +
    "H" +
    r +
    "M" +
    l +
    " " +
    (y - 8) +
    "v16M" +
    r +
    " " +
    (y - 8) +
    'v16" stroke="' +
    c +
    '"/>' +
    text((l + r) / 2, y - 10, t, c);
  const path = points
    .map(
      ([cx, cy, r]) =>
        "M" +
        (cx - r) +
        " " +
        cy +
        "a" +
        r +
        " " +
        r +
        " 0 1 1 " +
        2 * r +
        " 0a" +
        r +
        " " +
        r +
        " 0 1 1 " +
        -2 * r +
        " 0",
    )
    .join(" ");
  $("drawing").setAttribute(
    "aria-label",
    tr("实测孔距 ", "Measured pitch ") +
      mm(m.pitch) +
      tr("，目标 ", ", target ") +
      mm(s.p),
  );
  $("drawing").innerHTML =
    '<defs><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#a0abb6"/><stop offset=".45" stop-color="#667989"/><stop offset="1" stop-color="#3c5062"/></linearGradient></defs><rect x="' +
    x +
    '" y="' +
    (y + 9) +
    '" width="' +
    m.w * k +
    '" height="' +
    m.h * k +
    '" fill="#354351"/><path d="M' +
    x +
    " " +
    y +
    "h" +
    m.w * k +
    "v" +
    m.h * k +
    "h-" +
    m.w * k +
    "Z " +
    path +
    '" fill-rule="evenodd" fill="url(#metal)" stroke="#c8d6df"/><rect x="' +
    x +
    '" y="' +
    (y + (m.h - s.h) * k) +
    '" width="' +
    s.w * k +
    '" height="' +
    s.h * k +
    '" fill="none" stroke="#ffcf70" stroke-dasharray="6 6" opacity=".55"/>' +
    points
      .map(([cx, cy, r], i) => {
        const tx = x + ((s.w + (i ? 1 : -1) * s.p) * k) / 2,
          ty = y + (m.h - s.h / 2) * k;
        return (
          '<circle cx="' +
          cx +
          '" cy="' +
          cy +
          '" r="' +
          r +
          '" fill="#0c1319" stroke="' +
          accent +
          '" stroke-width="3"/><path d="M' +
          cx +
          " " +
          cy +
          'V48" stroke="' +
          accent +
          '" stroke-dasharray="5 5"/><circle cx="' +
          tx +
          '" cy="' +
          ty +
          '" r="' +
          (s.d * k) / 2 +
          '" fill="none" stroke="#ffcf70" stroke-width="3" stroke-dasharray="6 4"/><path d="M' +
          (tx - 7) +
          " " +
          ty +
          "h14M" +
          tx +
          " " +
          (ty - 7) +
          'v14" stroke="#ffcf70"/>'
        );
      })
      .join("") +
    dim(points[0][0], points[1][0], 46, mm(m.pitch), accent) +
    dim(x, x + m.w * k, 330, mm(m.w), "#dae4ec");
  $("legend").textContent = tr(
    "实线为实测孔 · 黄色虚线为目标孔 · 左下角对齐",
    "Solid = measured · Gold dashes = target · Lower-left datum",
  );
  const values = [
    mm(m.pitch),
    mm(s.p),
    mm(Math.max(...res.coords)),
    m.holes.map((a) => fmt(a.d)).join(" / "),
  ];
  $("metrics").innerHTML = (
    en
      ? [
          "Measured X pitch",
          "Target X pitch",
          "Max center error",
          "Ø L / R (mm)",
        ]
      : ["实测水平孔距", "目标水平孔距", "最大孔心偏差", "左右孔径 (mm)"]
  )
    .map(
      (l, i) =>
        "<div><span>" + l + "</span><strong>" + values[i] + "</strong></div>",
    )
    .join("");
  const tags = en
    ? [
        "width",
        "height",
        "thickness",
        "pitch",
        "left center",
        "right center",
        "left Ø",
        "right Ø",
      ]
    : [
        "板宽",
        "板高",
        "板厚",
        "孔距",
        "左孔位置",
        "右孔位置",
        "左孔径",
        "右孔径",
      ];
  $("note").textContent =
    [m.w, m.h, m.t].map(fmt).join(" × ") +
    " mm  ·  " +
    (res.pass
      ? tr("全部 8 项在公差内", "All 8 checks passed")
      : tr("超差项  ", "Out of tolerance  ") +
        tags.filter((_, i) => res.delta[i] > s.tol + 1e-6).join(" / "));
  const clear = Math.min(...m.holes.map((a) => a.clearanceDiameter));
  $("note").textContent +=
    tr("。网格最小内切直径 ", ". Minimum inscribed diameter ") +
    mm(clear) +
    tr("（参考值）。", " (reference only).");
}
function load(data, n, id) {
  bytes = data;
  name = n;
  key = id;
  model = null;
  try {
    model = measure(data);
  } catch {}
  render();
}
for (const id of ["a", "bad", "good"])
  $(id).onclick = () => {
    seq++;
    $("w").value = id === "a" ? 60 : 80;
    $("p").value = id === "a" ? 44 : 64;
    for (const [k, v] of Object.entries({ h: 30, t: 6, d: 4, tol: 0.1 }))
      $(k).value = v;
    load(
      Uint8Array.from(atob(samples[id]), (c) => c.charCodeAt(0)).buffer,
      ["original", "stale", "corrected"][["a", "bad", "good"].indexOf(id)] +
        ".stl",
      id,
    );
  };
async function read(file) {
  if (!file) return;
  const i = ++seq;
  let data;
  try {
    if (file.size <= 2000084) data = await file.arrayBuffer();
  } catch {}
  if (i === seq) load(data, file.name, "user");
}
$("open").onclick = () => $("upload").click();
$("upload").onchange = (e) => {
  read(e.target.files[0]);
  e.target.value = "";
};
window.ondragover = (e) => e.preventDefault();
window.ondrop = (e) => {
  e.preventDefault();
  read(e.dataTransfer.files[0]);
};
$("fields").oninput = render;
$("lang").onclick = () => {
  en = !en;
  labels();
};
function save(data, n) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
$("json").onclick = () =>
  save(JSON.stringify(report, null, 2), "fit-check.json");
$("stl").onclick = () => save(bytes, "plate.stl");
$("bad").click();
labels();
