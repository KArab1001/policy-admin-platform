// Draws the shop scene as separate parts, so each can move on its own.
// Run: node scripts/draw-scene.cjs   (needs Playwright). Writes public/scene-parts.webp, public/scene.webp and components/scene-parts.json.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), W0 = 1740, H0 = 810, SCALE = 0.85;
const O = "#E8622C", P = "#EFA3A8", B = "#2F7FD1", N = "#1F4480", M = "#E9A23B", G = "#4A5323", W = "#6B1D3F", C = "#F5E6C8", K = "#2A1A14";
const face = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"><path d="M-28 0q9 7 18 0M10 0q9 7 18 0"/><path d="M-13 26q13 14 26 0" stroke="#B8405E" stroke-width="6"/></g>`;
const lamp = (x, y) => `<path d="M${x - 4} -30h8V${y}h-8z" fill="${G}"/><path d="M${x - 66} ${y + 60}c4-84 128-84 132 0z" fill="${O}"/><ellipse cx="${x}" cy="${y + 62}" rx="23" ry="12" fill="#FFE6A8"/>`;
const bottle = (x, y, w, h, c) => `<path d="M${x + w / 2 - 5} ${y - 14}h10v18h-10z" fill="${K}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${c}"/>`;
const wheel = (x) => `<circle cx="${x}" cy="724" r="62" fill="${K}"/><circle cx="${x}" cy="724" r="28" fill="${M}"/><path d="M${x - 5} 698h10v52h-10zM${x - 26} 719h52v10h-52z" fill="${K}"/>`;
// Back to front. The still picture for the sign-in page is all of them on top of each other.
const PARTS = {
  lampL: lamp(555, 98), lampR: lamp(1095, 74),
  shelves: `<path d="M615 283h106v13H615zM945 294h108v13H945z" fill="${G}"/>${bottle(624, 222, 25, 61, P)}${bottle(655, 234, 28, 49, B)}${bottle(688, 212, 26, 71, M)}${bottle(957, 240, 27, 54, W)}${bottle(991, 254, 26, 40, P)}${bottle(1024, 230, 25, 64, O)}`,
  ladder: `<g fill="${G}"><path d="M62 150h16v660H62zM172 150h16v660h-16z"/>${[190, 270, 350, 430, 510, 590, 670, 750].map((y) => `<path d="M70 ${y}h110v14H70z"/>`).join("")}</g>`,
  van: `<path d="M1262 700V330q0-26 26-26h252q22 0 34 22l70 132 62 26q20 10 20 34v182z" fill="${B}"/><path d="M1530 346h26l58 112h-84z" fill="#DCEBF5"/><path d="M1262 560h464v24h-464z" fill="${N}"/><path d="M1700 590h26v30h-26z" fill="#FBE08A"/><path d="M1240 690h496v22h-496z" fill="${K}"/>`,
  wheelL: wheel(1390), wheelR: wheel(1636),
  owner: `<path d="M668 830C660 640 668 470 760 432h160c96 36 116 200 110 398z" fill="${B}"/><path d="M800 396h78l-38 190z" fill="#FFF8EE"/><path d="M800 396l-30 26 66 164 4-34zM878 396l28 26-62 164-4-34z" fill="${N}"/>
    <path d="M762 462q-20-34-62 4-52 44-84 66-14 26 16 40 70 0 130-46z" fill="${B}"/>`,
  ownerHead: `<path d="M770 300c-14-134 154-134 142 0 40 22 52 84 30 106-24 10-60-4-84-18h-36c-26 16-60 26-82 14-24-22-14-80 30-102z" fill="${K}"/><path d="M812 340h56v56q-28 30-56 0z" fill="#7A3F22"/><ellipse cx="840" cy="296" rx="58" ry="62" fill="#8E4B2B"/><ellipse cx="780" cy="318" rx="9" ry="14" fill="${M}"/><ellipse cx="898" cy="318" rx="9" ry="14" fill="${M}"/>${face(840, 288, 1.05)}<path d="M824 315q16 16 32 0z" fill="#fff"/>`,
  ownerBoard: `<path d="M872 496l96 18-22 112-96-20z" fill="${K}"/><path d="M880 508l80 15-18 90-80-16z" fill="#FFF8EE"/><path d="M892 530l50 10M888 552l50 10M884 574l30 6" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M950 574q34 2 52 26 4 22-22 20-34-8-44-22z" fill="#8E4B2B"/>`,
  ownerWave: `<path d="M612 556q-22-18-16-46l14-86h46l4 84q2 40-22 54-14 4-26-6z" fill="${B}"/><path d="M608 426h52v16h-52z" fill="${N}"/><path d="M614 426q-22-34-12-62 6-10 14 2l4 16-2-46q6-14 16 0l4 40 4-46q8-12 16 2l0 48 10-36q12-8 14 6-2 46-18 76z" fill="#8E4B2B"/>`,
  counter: `<path d="M550 660q0-4 6-4h596q6 0 6 6v38H550z" fill="#F8CFCB"/><path d="M570 700h564v130H570z" fill="${P}"/>${[615, 681, 747, 813, 879, 945, 1011, 1077].map((x) => `<path d="M${x} 710h5v110h-5z" fill="#D9797F"/>`).join("")}<path d="M622 622h58l10 38h-76z" fill="${N}"/><path d="M632 628h34l4 14h-40z" fill="#DCEBF5"/>`,
  flowers: `<path d="M1002 545q10 40 38 62M1160 552q-8 34-30 60" stroke="${G}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="1056" cy="556" r="25" fill="#C94B66"/><circle cx="1098" cy="544" r="32" fill="${O}"/><circle cx="1028" cy="588" r="19" fill="${M}"/><circle cx="1128" cy="578" r="22" fill="${P}"/><circle cx="1076" cy="584" r="21" fill="${C}"/>`,
  vase: `<path d="M1052 592h64l-13 70h-38z" fill="${B}"/>`,
  builder: `<path d="M110 830C104 640 120 500 215 470h90c90 28 112 170 108 360z" fill="${C}"/><path d="M150 830C146 660 160 520 222 472l34 70 40-70c62 44 80 190 76 358z" fill="${O}"/><path d="M160 640h204v26H156zM152 726h222v26H150z" fill="#FBE08A"/>
    <path d="M300 640l140-51 12 34-140 51z" fill="#DCEBF5"/><path d="M296 628q40-22 62 6 6 26-34 34-30 2-28-40z" fill="#A5673D"/>`,
  builderHead: `<path d="M234 420h54v60q-27 26-54 0z" fill="#8E5530"/><ellipse cx="261" cy="366" rx="60" ry="72" fill="#A5673D"/><path d="M190 344c0-100 142-100 142 0z" fill="${M}"/><path d="M176 336h172v20H176z" fill="#D88C22"/><path d="M250 262h22v76h-22z" fill="#F4BE62"/>${face(261, 376)}`,
  hammerArm: `<path d="M22 612h92v16H22z" fill="#B9774A"/><path d="M14 580h34v76H14z" fill="#59636B"/><path d="M196 520q-10-34-44-20-30 20-62 88 6 28 40 26 50-40 66-94z" fill="${C}"/><circle cx="106" cy="616" r="25" fill="#A5673D"/>`,
  bench: `<path d="M-14 690h176v22H-14z" fill="#D88C22"/><path d="M2 712h144v118H2z" fill="${M}"/><path d="M2 764h144v8H2zM70 712h8v118h-8z" fill="#C07A1C"/>`,
  nail: `<path d="M27 662h9v30h-9zM20 658h23v8H20z" fill="#59636B"/>`,
  chef: `<path d="M372 830c-4-150 14-226 76-246h52c36 14 48 90 48 246z" fill="${P}"/><path d="M424 830V640h86v190z" fill="#FFF8EE"/><path d="M430 640l14-56h10l-8 56zM492 640l-4-56h10l8 56z" fill="#FFF8EE"/>`,
  chefHead: `<path d="M452 548h44v44q-22 18-44 0z" fill="#D9A27A"/><ellipse cx="474" cy="508" rx="48" ry="56" fill="#EDBE97"/><path d="M424 500c-4-30 14-44 50-44s54 14 50 44c-20-16-80-16-100 0z" fill="${W}"/><path d="M430 470v-34c-44-14-24-74 16-62 14-32 60-28 62 2 38-4 46 48 12 60v34z" fill="#FFF3DF"/><path d="M430 452h90v20h-90z" fill="#E9D3AE"/>${face(474, 512, 0.8)}`,
  whisk: `<path d="M464 650l11-4 18 46-11 6z" fill="${K}"/><path d="M482 690q-16 34 6 58 34-14 16-66z" fill="none" stroke="#7C8790" stroke-width="7"/><path d="M396 604q-24 18-14 52 20 30 66 20l10-28q-24-2-30-18z" fill="#E68E95"/><circle cx="462" cy="660" r="20" fill="#EDBE97"/>`,
  bowl: `<path d="M416 728h128q0 66-46 74h-36q-46-8-46-74z" fill="${B}"/><path d="M410 720h140v16H410z" fill="#DCEBF5"/><ellipse cx="542" cy="762" rx="17" ry="20" fill="#EDBE97"/>`,
  kerb: `<path d="M1170 786h560v24h-560z" fill="${G}"/>`,
  courier: `<path d="M1196 830c-6-180 10-282 88-308h74c78 24 98 130 92 308z" fill="${W}"/>`,
  courierHead: `<path d="M1296 470h50v56q-25 22-50 0z" fill="#B9774A"/><ellipse cx="1321" cy="424" rx="56" ry="66" fill="#D99A68"/><path d="M1262 410c-6-84 122-90 118-4z" fill="${O}"/><path d="M1240 400h110v18h-118z" fill="#C94F1E"/><path d="M1378 414q10 40-6 62l-12-62z" fill="${K}"/>${face(1312, 436, 0.9)}`,
  parcel: `<path d="M1232 600h176v132h-176z" fill="${M}"/><path d="M1306 600h28v132h-28z" fill="#F7D9A0"/>`,
  hands: `<path d="M1206 700q26-26 50-4 10 28-10 42-34 10-46-10zM1434 700q-26-26-50-4-10 28 10 42 34 10 46-10z" fill="#D99A68"/>`,
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const streaks = (b) => Array.from({ length: Math.round((b.width * b.height) / 620) }, () => { const l = Math.min(25 + rnd() * 95, b.width * 0.8), x = b.x + rnd() * b.width - l / 3, y = b.y + rnd() * b.height; return `<path d="M${x} ${y}q${l / 2} ${rnd() * 5 - 2.5} ${l} 0" stroke-width="${1 + rnd() * 2.6}" opacity="${0.16 + rnd() * 0.38}"/>`; }).join("");
const DEFS = `<defs><filter id="rough" filterUnits="userSpaceOnUse" x="-60" y="-60" width="1900" height="960"><feTurbulence type="fractalNoise" baseFrequency=".012 .13" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const box = await p.evaluate((parts) => {
    document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(parts).map(([k, v]) => `<g id="${k}">${v}</g>`).join("")}</svg>`;
    return Object.fromEntries(Object.keys(parts).map((k) => { const r = document.getElementById(k).getBBox(); return [k, { x: Math.floor(r.x) - 14, y: Math.floor(r.y) - 14, width: Math.ceil(r.width) + 28, height: Math.ceil(r.height) + 28 }]; }));
  }, PARTS);
  const draw = (k) => `<g filter="url(#rough)">${PARTS[k]}</g><mask id="m-${k}" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="-60" y="-60" width="1900" height="960"><g filter="url(#rough)">${PARTS[k]}</g></mask><g mask="url(#m-${k})" stroke="#fff" fill="none" stroke-linecap="round">${streaks(box[k])}</g>`;
  const art = Object.fromEntries(Object.keys(PARTS).map((k) => [k, draw(k)]));
  // Pack the parts into one file, tallest first, so they all appear together.
  let x = 0, y = 0, row = 0; const AW = 1500, map = {};
  for (const k of Object.keys(PARTS).sort((a, c) => box[c].height - box[a].height)) {
    const r = box[k]; if (x + r.width > AW) { x = 0; y += row + 6; row = 0; }
    map[k] = [r.x, r.y, r.width, r.height, x, y]; x += r.width + 6; row = Math.max(row, r.height);
  }
  const AH = y + row;
  const shoot = async (w, h, body, file, q) => {
    await p.setViewportSize({ width: Math.round(w * SCALE), height: Math.round(h * SCALE) });
    await p.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * SCALE)}" height="${Math.round(h * SCALE)}" viewBox="0 0 ${w} ${h}" style="display:block">${DEFS}${body}</svg>`);
    const png = (await p.screenshot({ omitBackground: true })).toString("base64");
    const out = await p.evaluate(async ([u, q]) => { const i = new Image(); i.src = "data:image/png;base64," + u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", q); }, [png, q]);
    fs.writeFileSync(path.join(root, "public", file), Buffer.from(out.split(",")[1], "base64"));
  };
  // Nested <svg> keeps each part's own coordinates, so the texture is the same as in the full picture.
  await shoot(AW, AH, Object.entries(map).map(([k, m]) => `<svg x="${m[4]}" y="${m[5]}" width="${m[2]}" height="${m[3]}" viewBox="${m.slice(0, 4).join(" ")}">${art[k]}</svg>`).join(""), "scene-parts.webp", 0.86);
  await shoot(W0, H0, Object.values(art).join(""), "scene.webp", 0.86);
  fs.writeFileSync(path.join(root, "components", "scene-parts.json"), JSON.stringify({ width: AW, height: AH, parts: map }) + "\n");
  await b.close();
})();
