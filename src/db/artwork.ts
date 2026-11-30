import fs from "node:fs";
import path from "node:path";
import type { DishVisualStyle } from "@/domain/types";

interface DishArtSpec {
  slug: string;
  title: string;
  visualStyle: DishVisualStyle;
  accentColor: string;
}

const CANVAS_BG: Record<DishVisualStyle, string> = {
  "soup-bowl": "#F1EBE1",
  "stir-fry": "#F5ECE4",
  "rice-bowl": "#F3EFE7",
  "crispy-plate": "#F7EFE2",
  "noodle-bowl": "#F4EBE3",
  "fresh-salad": "#EDF3EC",
  "egg-skillet": "#F6EFE1",
};

function renderDishBody(style: DishVisualStyle, accent: string): string {
  switch (style) {
    case "soup-bowl":
      return `
        <!-- Ceramic bowl shadow -->
        <ellipse cx="400" cy="345" rx="205" ry="155" fill="#DDD3C5"/>
        <!-- Ceramic outer bowl -->
        <circle cx="400" cy="310" r="196" fill="#FAF7F2" stroke="#1C1917" stroke-width="5"/>
        <circle cx="400" cy="310" r="172" fill="#E9C77E"/>
        <!-- Gentle broth ripples -->
        <circle cx="400" cy="310" r="136" fill="none" stroke="#FAF7F2" stroke-width="2.5" opacity="0.45"/>
        <!-- Tofu / garnish pieces -->
        <rect x="308" y="252" width="52" height="46" rx="10" fill="#FFFDF8" stroke="#1C1917" stroke-width="3.5" transform="rotate(-8 334 275)"/>
        <rect x="424" y="268" width="56" height="48" rx="10" fill="#FFFDF8" stroke="#1C1917" stroke-width="3.5" transform="rotate(11 452 292)"/>
        <ellipse cx="385" cy="355" rx="46" ry="30" fill="#F6DFB0" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="385" cy="355" r="16" fill="${accent}"/>
        <!-- Herb rings & chili accents -->
        <circle cx="352" cy="306" r="10" fill="#1B6B44"/>
        <circle cx="418" cy="242" r="9" fill="#1B6B44"/>
        <circle cx="458" cy="348" r="11" fill="#1B6B44"/>
        <circle cx="322" cy="340" r="8" fill="${accent}"/>
        <circle cx="436" cy="328" r="7" fill="${accent}"/>
        <!-- Steam arcs -->
        <path d="M340 124 C328 96, 352 78, 340 52" fill="none" stroke="#7D7469" stroke-width="4" stroke-linecap="round"/>
        <path d="M400 108 C388 80, 412 62, 400 36" fill="none" stroke="#7D7469" stroke-width="4" stroke-linecap="round"/>
        <path d="M460 124 C448 96, 472 78, 460 52" fill="none" stroke="#7D7469" stroke-width="4" stroke-linecap="round"/>
      `;

    case "stir-fry":
      return `
        <!-- Skillet handle -->
        <rect x="572" y="286" width="160" height="36" rx="18" fill="#1C1917"/>
        <circle cx="705" cy="304" r="7" fill="#FAF7F2"/>
        <!-- Cast iron skillet -->
        <circle cx="380" cy="304" r="204" fill="#2A2623" stroke="#1C1917" stroke-width="6"/>
        <circle cx="380" cy="304" r="176" fill="#3D3732"/>
        <!-- Savory glazed pieces -->
        <rect x="275" y="220" width="66" height="58" rx="12" fill="#D49A5A" stroke="#1C1917" stroke-width="3.5" transform="rotate(-10 308 249)"/>
        <rect x="380" y="210" width="64" height="56" rx="12" fill="#C98A49" stroke="#1C1917" stroke-width="3.5" transform="rotate(14 412 238)"/>
        <rect x="330" y="315" width="68" height="58" rx="12" fill="#DC9F5B" stroke="#1C1917" stroke-width="3.5" transform="rotate(-6 364 344)"/>
        <rect x="435" y="295" width="60" height="54" rx="12" fill="#C48241" stroke="#1C1917" stroke-width="3.5" transform="rotate(18 465 322)"/>
        <!-- Chili & scallion ribbons -->
        <ellipse cx="354" cy="282" rx="34" ry="12" fill="#1B6B44" transform="rotate(-24 354 282)"/>
        <ellipse cx="428" cy="378" rx="30" ry="11" fill="#1B6B44" transform="rotate(20 428 378)"/>
        <ellipse cx="290" cy="336" rx="28" ry="11" fill="${accent}" transform="rotate(32 290 336)"/>
        <ellipse cx="456" cy="252" rx="22" ry="9" fill="${accent}" transform="rotate(-18 456 252)"/>
        <circle cx="382" cy="304" r="9" fill="#FAF7F2" opacity="0.8"/>
      `;

    case "rice-bowl":
      return `
        <!-- Linen napkin corner -->
        <rect x="148" y="130" width="504" height="350" rx="24" fill="#EAE1D3"/>
        <!-- Stoneware plate -->
        <circle cx="400" cy="305" r="196" fill="#FAF7F2" stroke="#1C1917" stroke-width="5"/>
        <circle cx="400" cy="305" r="162" fill="#F2ECE2"/>
        <!-- Mound of warm rice -->
        <circle cx="378" cy="300" r="118" fill="#FFFDF9" stroke="#1C1917" stroke-width="4"/>
        <!-- Aromatic herbs & shallots -->
        <ellipse cx="352" cy="264" rx="22" ry="10" fill="#A06236" transform="rotate(-20 352 264)"/>
        <ellipse cx="404" cy="280" rx="20" ry="9" fill="#A06236" transform="rotate(15 404 280)"/>
        <ellipse cx="370" cy="322" rx="24" ry="10" fill="#1B6B44" transform="rotate(-12 370 322)"/>
        <!-- Side garnish & chili -->
        <circle cx="486" cy="338" r="34" fill="${accent}" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="478" cy="244" r="24" fill="#1B6B44" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="478" cy="244" r="10" fill="#D4EBD9"/>
      `;

    case "crispy-plate":
      return `
        <!-- Warm terracotta table stripe -->
        <rect x="110" y="425" width="580" height="44" rx="22" fill="#E6DAC9"/>
        <!-- Oval stoneware platter -->
        <ellipse cx="400" cy="305" rx="246" ry="158" fill="#FAF7F2" stroke="#1C1917" stroke-width="5"/>
        <ellipse cx="400" cy="305" rx="212" ry="126" fill="#F4EDE2"/>
        <!-- Golden crispy bites -->
        <rect x="246" y="256" width="84" height="62" rx="16" fill="#D99442" stroke="#1C1917" stroke-width="4" transform="rotate(-12 288 287)"/>
        <rect x="348" y="226" width="90" height="66" rx="16" fill="#E2A44D" stroke="#1C1917" stroke-width="4" transform="rotate(6 393 259)"/>
        <rect x="448" y="264" width="82" height="62" rx="16" fill="#CF8738" stroke="#1C1917" stroke-width="4" transform="rotate(14 489 295)"/>
        <rect x="312" y="318" width="88" height="62" rx="16" fill="#DC9A44" stroke="#1C1917" stroke-width="4" transform="rotate(-5 356 349)"/>
        <!-- Small dipping saucer -->
        <circle cx="478" cy="356" r="40" fill="#FAF7F2" stroke="#1C1917" stroke-width="4"/>
        <circle cx="478" cy="356" r="27" fill="${accent}"/>
        <!-- Herb flecks -->
        <circle cx="380" cy="260" r="6" fill="#1B6B44"/>
        <circle cx="348" cy="342" r="6" fill="#1B6B44"/>
        <circle cx="290" cy="288" r="5" fill="#1B6B44"/>
      `;

    case "noodle-bowl":
      return `
        <!-- Chopsticks resting on rim -->
        <line x1="168" y1="158" x2="642" y2="118" stroke="#5E4532" stroke-width="11" stroke-linecap="round"/>
        <line x1="176" y1="184" x2="646" y2="152" stroke="#785940" stroke-width="11" stroke-linecap="round"/>
        <!-- Deep noodle bowl -->
        <circle cx="400" cy="332" r="192" fill="#FAF7F2" stroke="#1C1917" stroke-width="5"/>
        <circle cx="400" cy="332" r="168" fill="#8C4E2B"/>
        <!-- Noodle waves -->
        <path d="M262 320 C310 270, 355 365, 410 312 C465 260, 505 352, 540 318" fill="none" stroke="#F4D38B" stroke-width="16" stroke-linecap="round"/>
        <path d="M270 364 C320 314, 370 402, 424 352 C474 304, 512 384, 534 360" fill="none" stroke="#EBC472" stroke-width="14" stroke-linecap="round"/>
        <path d="M288 278 C340 238, 390 316, 444 274 C480 246, 510 282, 524 274" fill="none" stroke="#F8DE9F" stroke-width="13" stroke-linecap="round"/>
        <!-- Leafy greens & chili -->
        <ellipse cx="326" cy="266" rx="42" ry="20" fill="#1B6B44" stroke="#1C1917" stroke-width="3.5" transform="rotate(-18 326 266)"/>
        <circle cx="468" cy="366" r="32" fill="#FFFDF8" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="468" cy="366" r="15" fill="${accent}"/>
      `;

    case "fresh-salad":
      return `
        <!-- Fresh ceramic bowl -->
        <circle cx="400" cy="304" r="196" fill="#FAF7F2" stroke="#1C1917" stroke-width="5"/>
        <circle cx="400" cy="304" r="168" fill="#E7F0E6"/>
        <!-- Crisp greens & vegetables -->
        <ellipse cx="330" cy="268" rx="64" ry="38" fill="#2A7C50" stroke="#1C1917" stroke-width="3.5" transform="rotate(-22 330 268)"/>
        <ellipse cx="462" cy="272" rx="60" ry="36" fill="#1B6B44" stroke="#1C1917" stroke-width="3.5" transform="rotate(24 462 272)"/>
        <ellipse cx="368" cy="356" rx="68" ry="38" fill="#3B8E60" stroke="#1C1917" stroke-width="3.5" transform="rotate(8 368 356)"/>
        <!-- Tomato / fruit & protein slices -->
        <circle cx="458" cy="348" r="42" fill="${accent}" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="458" cy="348" r="24" fill="#F5B29E"/>
        <circle cx="394" cy="284" r="36" fill="#FFFDF8" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="394" cy="284" r="16" fill="#E8A938"/>
        <!-- Lime wedge -->
        <path d="M276 340 A52 52 0 0 1 348 394 Z" fill="#84B84A" stroke="#1C1917" stroke-width="3.5"/>
      `;

    case "egg-skillet":
      return `
        <!-- Skillet handle -->
        <rect x="572" y="286" width="160" height="36" rx="18" fill="#1C1917"/>
        <!-- Pan -->
        <circle cx="380" cy="304" r="202" fill="#23201D" stroke="#1C1917" stroke-width="6"/>
        <circle cx="380" cy="304" r="176" fill="#35302B"/>
        <!-- Golden egg base -->
        <path d="M250 284 C242 222, 336 178, 412 198 C490 218, 526 286, 496 356 C468 420, 350 442, 286 392 C240 356, 254 316, 250 284 Z" fill="#F4C753" stroke="#1C1917" stroke-width="4"/>
        <!-- Yolk & tomato/chili accents -->
        <circle cx="352" cy="296" r="42" fill="#E58B28" stroke="#1C1917" stroke-width="3.5"/>
        <circle cx="436" cy="330" r="34" fill="${accent}" stroke="#1C1917" stroke-width="3.5"/>
        <!-- Scallions -->
        <circle cx="316" cy="356" r="10" fill="#1B6B44"/>
        <circle cx="408" cy="242" r="11" fill="#1B6B44"/>
        <circle cx="448" cy="272" r="9" fill="#1B6B44"/>
        <circle cx="368" cy="376" r="9" fill="#1B6B44"/>
      `;
  }
}

export function buildRecipeSvg(spec: DishArtSpec): string {
  const bg = CANVAS_BG[spec.visualStyle];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${spec.title.replace(/"/g, "&quot;")}">
  <rect width="800" height="600" fill="${bg}"/>
  <rect x="24" y="24" width="752" height="552" rx="18" fill="none" stroke="#DDD5C9" stroke-width="2"/>
  ${renderDishBody(spec.visualStyle, spec.accentColor)}
</svg>
`;
}

export function generateRecipeArtFiles(specs: DishArtSpec[], publicDir: string) {
  const outDir = path.join(publicDir, "images", "recipes");
  fs.mkdirSync(outDir, { recursive: true });
  for (const spec of specs) {
    const svg = buildRecipeSvg(spec);
    fs.writeFileSync(path.join(outDir, `${spec.slug}.svg`), svg, "utf8");
  }
}
