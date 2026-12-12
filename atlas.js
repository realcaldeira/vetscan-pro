"use strict";
// Published panels and approximate practice regions, expressed as percentages
// of each uncropped display rectangle. They are not clinical segmentations.
const references = {
  thor: [
    "Cão",
    "Bexiga",
    "Toque no centro do lúmen da bexiga.",
    [[52, 28, 16, 12]],
    "Na reavaliação deste cão, os autores mediram 1,9 mm de parede. Veja a faixa clara abaixo do líquido e como as laterais perdem definição.",
    "Kim e Kim · 2024",
    "3B",
    "10.3390/vetsci11060263",
  ],
  luna: [
    "Gato",
    "Rim",
    "Localize uma das duas faixas claras indicadas pelas setas.",
    [
      [47, 41, 10, 6],
      [54, 62, 10, 6],
    ],
    "As setas apontam para ramos da pelve renal. A linha azul une os polos no eixo longo. Compare sua orientação com a dos cálipers do jogo.",
    "Martinez et al. · 2022",
    "1A",
    "10.3389/fvets.2022.887746",
  ],
  mel: [
    "Gato",
    "Bexiga",
    "Toque no arco claro acima da faixa de sombra.",
    [[47, 20, 14, 7]],
    "O arco deixa uma região escura abaixo dele. Este gato tinha cistite pseudomembranosa. Compare com a sombra do cálculo simulado em Mel. A sombra isolada não identifica a causa.",
    "Puccinelli et al. · 2021",
    "1c",
    "10.3390/vetsci8070125",
  ],
  max: [
    "Gato",
    "Fígado",
    "Localize a grande cavidade escura na metade inferior.",
    [[40, 66, 21, 16]],
    "Os autores descrevem cavidades com conteúdo e septos irregulares neste gato. Compare com a lesão simples simulada em Max e observe as linhas que cruzam a imagem real.",
    "Assawarachan et al. · 2022",
    "1A",
    "10.3390/ani12233278",
  ],
  nina: [
    "Gato",
    "Baço",
    "Toque na parte central do tecido de granulação fina.",
    [[50, 40, 35, 20]],
    "O baço deste gato estava aumentado, mesmo com textura fina. Em Nina, o exercício mostra um baço sem aumento. A escala e o plano dos dois exames são diferentes.",
    "González Pérez et al. · 2026",
    "1A",
    "10.3390/vetsci13111142",
  ],
  bento: [
    "Cão",
    "Doppler renal",
    "Localize o sinal colorido sobre o rim.",
    [[27, 49, 6, 11]],
    "À esquerda, a cor mostra o fluxo na área amostrada. À direita, o traçado espectral registra os pulsos da artéria. O aparelho do jogo simula apenas a parte colorida.",
    "Hanazono et al. · 2022",
    "1A",
    "10.3390/ani12091175",
  ],
  simba: [
    "Gato",
    "Bexiga",
    "Localize a faixa clara oblíqua dentro da bexiga, à direita.",
    [[61, 59, 7, 11]],
    "Neste caso de cistite pseudomembranosa, faixas ecogênicas cruzam o lúmen. Em Simba, observe onde o sedimento se acumula em relação à parede.",
    "Puccinelli et al. · 2021",
    "1a",
    "10.3390/vetsci8070125",
  ],
  salem: [
    "Gato",
    "Rim",
    "Toque em um dos dois cálipers do eixo renal.",
    [
      [33, 44, 6, 8],
      [57, 40, 6, 8],
    ],
    "O rim direito deste gato com doença renal crônica media 3,25 cm. Salém é um paciente fictício e o jogo pede a medida do rim esquerdo. Use os polos do seu próprio corte.",
    "Song et al. · 2025",
    "1B",
    "10.3389/fvets.2025.1632324",
  ],
  frida: [
    "Gato",
    "Rim",
    "Localize a grande cavidade escura próxima ao topo, no centro.",
    [[43, 26, 9, 10]],
    "Observe os vários cistos de tamanhos diferentes neste gato persa. Há tecido entre as cavidades. Compare com a área central comunicante no exame de Mingau.",
    "Lee et al. · 2026",
    "2B",
    "10.3389/fvets.2025.1701832",
  ],
  mingau: [
    "Gato",
    "Pelve renal",
    "Toque na cavidade entre os marcadores azuis.",
    [[47, 56, 16, 17]],
    "O corte transversal mostra dilatação da pelve direita, medida em 14,6 mm. No jogo você examina o rim esquerdo de Mingau em corte longitudinal.",
    "Kwon et al. · 2022",
    "1C",
    "10.3389/fvets.2021.796638",
  ],
  mia: [
    "Gato",
    "Fígado",
    "Localize um dos nódulos marcados com asterisco.",
    [
      [12, 47, 9, 11],
      [75, 58, 10, 11],
    ],
    "Os autores descrevem um fígado brilhante com nódulos escuros em um gato com mastocitoma. Compare com o aumento difuso de brilho em Mia, sem esses nódulos.",
    "González Pérez et al. · 2026",
    "4A",
    "10.3390/vetsci13111142",
  ],
  belinha: [
    "Cadela",
    "Útero",
    "Localize o conteúdo entre as duas cruzes brancas.",
    [[52, 54, 10, 10]],
    "Neste caso de piometra, o corno uterino dilatado contém líquido com ecos em suspensão. Observe a diferença de brilho entre a parede e o conteúdo.",
    "Bracco et al. · 2026",
    "6",
    "10.3389/fvets.2026.1717774",
  ],
  boris: [
    "Cão",
    "Bexiga",
    "Toque no centro da lesão delimitada pelos cálipers.",
    [[41, 36, 15, 16]],
    "A área medida projeta-se para o lúmen da bexiga. O estudo descreve carcinoma urotelial. O exercício de Bóris pede que você meça a base da alteração simulada.",
    "De Oliveira et al. · 2025",
    "1A",
    "10.3390/ani15091223",
  ],
  apolo: [
    "Cão",
    "Baço",
    "Localize a lesão indicada pelo asterisco amarelo.",
    [[30, 43, 14, 20]],
    "A lesão mistura áreas claras e escuras. Os autores a identificaram como hemangiossarcoma. O aspecto isolado no modo B não permite concluir se uma massa é maligna.",
    "Ercolin et al. · 2024",
    "2A",
    "10.3390/ani14020312",
  ],
  fred: [
    "Cão",
    "Vesícula biliar",
    "Toque no centro da vesícula, entre as pontas de seta.",
    [[38, 33, 15, 17]],
    "Nesta mucocele, há conteúdo ecogênico central e áreas escuras irregulares ao redor. Procure as estrias que irradiam em direção à parede.",
    "Tamura et al. · 2022",
    "2A",
    "10.3389/fvets.2022.854042",
  ],
  pingo: [
    "Cão",
    "Intestino",
    "Toque na linha clara que atravessa o centro da alça.",
    [[44, 54, 14, 7]],
    "Este cão saudável foi examinado em jejum. Siga as camadas no eixo longo. Em Pingo, o plano transversal da alça alterada forma anéis concêntricos.",
    "An et al. · 2024",
    "1A",
    "10.3389/fvets.2024.1440942",
  ],
  amora: [
    "Cadela",
    "Gestação",
    "Localize a vesícula gestacional dentro da caixa de Doppler.",
    [[54, 38, 7, 10]],
    "A vesícula arredondada contém o embrião. Há sinais coloridos no embrião e junto dele. Na simulação, meça o diâmetro interno da vesícula.",
    "Bracco et al. · 2026",
    "8",
    "10.3389/fvets.2026.1717774",
  ],
  caramelo: [
    "Cão",
    "Líquido livre",
    "Localize a pequena área escura na ponta da seta.",
    [[46, 36, 7, 8]],
    "A seta aponta para líquido junto ao baço, marcado com asterisco. Caramelo usa outra janela, junto à bexiga. Procure o líquido que acompanha os contornos dos órgãos.",
    "Tamura et al. · 2022",
    "2C",
    "10.3389/fvets.2022.854042",
  ],
};
const atlasKey = "vetscan-atlas-v1";
const located = new Set();
try {
  const ids = JSON.parse(localStorage.getItem(atlasKey));
  if (Array.isArray(ids))
    for (const c of cases) if (ids.includes(c.id)) located.add(c.id);
} catch {}
function openAtlas(origin = "scan") {
  if (dirty && !frozen) acquire(performance.now() / 1000);
  const frame = origin === "report" ? snap : scan.toDataURL("image/png");
  let n = idx,
    compare = origin === "report";
  show(
    "Atlas de exames reais",
    `
  <div class="atlas-nav">
    <button id="refPrev" aria-label="Imagem anterior">${icon("left")}</button>
    <select id="refPick" aria-label="Escolher exame real"></select>
    <button id="refNext" aria-label="Próxima imagem">${icon("right")}</button>
    <small id="refCount"></small>
  </div>
  <div id="atlasView">
    <div class="refCol">
      <div class="refCaption"><strong id="refAnimal"></strong><button id="zoomRef">${icon("expand")} Ampliar</button></div>
      <div class="refStage"><div class="refFrame" id="refFrame" role="group" aria-label="Imagem interativa" tabindex="0"><img id="refImage" draggable="false"><div id="areas"></div><i id="point" hidden></i></div></div>
    </div>
    <div class="refCol" id="simCol" hidden><div class="refCaption">SIMULAÇÃO · ${C().name.toUpperCase()}</div><div class="refStage"><img alt="Quadro do seu exame simulado" src="${frame}"></div></div>
  </div>
  <div class="refTask"><h3 id="refQuestion"></h3><p id="refFeedback" role="status"></p></div>
  <div class="refTools"><button id="refAnswer"></button><button id="compareRef"></button><button id="refBack">${origin === "chart" ? "Voltar à ficha" : origin === "report" ? "Voltar ao laudo" : "Voltar ao exame"}</button></div>
  <div id="refCredit"></div>`,
    true,
  );
  modal.classList.add("atlas-dialog");
  const pick = $("refPick"),
    frameEl = $("refFrame"),
    pic = $("refImage"),
    point = $("point");
  let zones, explanation, finished, preview, cursor;
  function progress() {
    pick.innerHTML = cases
      .map(
        ({ id, name }, i) =>
          `<option value="${i}">${two(i + 1)} · ${references[id][1]} — ${name}${located.has(id) ? " ✓" : ""}</option>`,
      )
      .join("");
    pick.value = n;
    $("refCount").textContent =
      located.size + " / " + cases.length + " acertos";
  }
  function layout() {
    $("simCol").hidden = !compare;
    $("atlasView").classList.toggle("compare", compare);
    $("compareRef").textContent = compare
      ? "Só imagem real"
      : "Comparar com " + C().name;
    $("compareRef").setAttribute("aria-pressed", compare);
    $("refAnswer").textContent = finished
      ? "Tentar novamente"
      : preview
        ? "Ocultar área"
        : "Mostrar área";
  }
  function load(i) {
    n = (i + cases.length) % cases.length;
    const id = cases[n].id;
    const [animal, organ, task, regions, note, authors, figure, doi] =
      references[id];
    zones = regions;
    explanation = note;
    finished = preview = false;
    cursor = [50, 50];
    $("refAnimal").textContent = "EXAME REAL · " + animal.toUpperCase();
    $("refQuestion").textContent = task;
    $("refFeedback").textContent =
      "Imagem de outro paciente. " +
      (n === idx
        ? "Compare com o caso de " + C().name + "."
        : "Seu exame ativo continua sendo o de " + C().name + ".");
    $("refFeedback").className = "";
    pic.alt = organ + " · " + animal + " · figura " + figure;
    pic.onerror = () => {
      $("refFeedback").textContent =
        "Não foi possível carregar o exame. Abra a figura original no link abaixo.";
    };
    pic.src = "atlas/" + id + ".webp";
    frameEl.parentNode.scrollTo(0, 0);
    $("areas").innerHTML = zones
      .map(
        ([x, y, a, b]) =>
          `<i style="left:${x - a}%;top:${y - b}%;width:${2 * a}%;height:${2 * b}%"></i>`,
      )
      .join("");
    $("areas").hidden = point.hidden = true;
    $("refCredit").innerHTML =
      `© ${authors} · <a href="https://doi.org/${doi}" target="_blank" rel="noopener noreferrer">Figura ${figure} ↗</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · Painel em WebP, com recorte ou ajuste de tamanho. Áreas de treino aproximadas.`;
    $("atlasView").classList.remove("zoom");
    $("zoomRef").innerHTML = icon("expand") + " Ampliar";
    progress();
    layout();
  }
  function mark(x, y, submit) {
    if (preview || finished || !pic.naturalWidth) return;
    cursor = [clamp(x, 0, 100), clamp(y, 0, 100)];
    point.hidden = false;
    point.style.left = cursor[0] + "%";
    point.style.top = cursor[1] + "%";
    if (!submit) return;
    const hit = zones.some(
      ([cx, cy, a, b]) => sq((x - cx) / a) + sq((y - cy) / b) <= 1,
    );
    if (hit) {
      finished = true;
      located.add(cases[n].id);
      try {
        localStorage.setItem(atlasKey, JSON.stringify([...located]));
      } catch {}
      $("areas").hidden = false;
      point.hidden = true;
      progress();
      layout();
    }
    $("refFeedback").className = hit ? "hit" : "miss";
    $("refFeedback").textContent = hit
      ? "Acertou! " + explanation
      : "Fora da área de treino. Tente outro ponto ou revele a região.";
  }
  frameEl.onclick = (e) => {
    const r = pic.getBoundingClientRect();
    if (r.width && r.height)
      mark(
        ((e.clientX - r.left) * 100) / r.width,
        ((e.clientY - r.top) * 100) / r.height,
        true,
      );
  };
  frameEl.onkeydown = (e) => {
    const dir = {
      ArrowLeft: [-2, 0],
      ArrowRight: [2, 0],
      ArrowUp: [0, -2],
      ArrowDown: [0, 2],
      Enter: [0, 0],
      " ": [0, 0],
    }[e.key];
    if (!dir) return;
    e.preventDefault();
    mark(cursor[0] + dir[0], cursor[1] + dir[1], !dir[0] && !dir[1]);
  };
  $("refAnswer").onclick = () => {
    if (preview || finished) {
      load(n);
      return;
    }
    preview = true;
    point.hidden = true;
    $("areas").hidden = false;
    $("refFeedback").className = "";
    $("refFeedback").textContent = explanation;
    layout();
  };
  $("refNext").onclick = () => load(n + 1);
  $("refPrev").onclick = () => load(n - 1);
  pick.onchange = () => load(+pick.value);
  $("compareRef").onclick = () => {
    if ($("atlasView").classList.contains("zoom")) $("zoomRef").click();
    compare = !compare;
    layout();
  };
  $("zoomRef").onclick = () => {
    const big = $("atlasView").classList.toggle("zoom");
    $("zoomRef").innerHTML = icon("expand") + (big ? " Reduzir" : " Ampliar");
    if (big) compare = false;
    layout();
    const stage = frameEl.parentNode;
    stage.scrollTo(
      (stage.scrollWidth - stage.clientWidth) / 2,
      (stage.scrollHeight - stage.clientHeight) / 2,
    );
  };
  $("refBack").onclick = () =>
    origin === "chart" ? chart(true) : modal.close();
  load(n);
  pick.focus({ preventScroll: true });
}
$("atlas").onclick = () => openAtlas();
