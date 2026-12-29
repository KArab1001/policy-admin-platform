import type { CoverKey } from "@/lib/quote";

/** Drawn insurance paperwork: folders, forms and cards. Every sheet is a document this platform handles, so the pictures say what the page is about. */
export type ArtName = CoverKey | "broker" | "claim" | "desk";
const INK = "#272625", GREY = "#8d857d", LINE = "#e3ddd6", ORANGE = "#ff5c00", PEACH = "#ffd9bd";

const Text = ({ x, y, children, size = 11, bold, fill = INK, end }: { x: number; y: number; children: string; size?: number; bold?: boolean; fill?: string; end?: boolean }) => <text x={x} y={y} fontSize={size} fontWeight={bold ? 600 : 400} fill={fill} textAnchor={end ? "end" : undefined}>{children}</text>;
const Bar = ({ x, y, w, h = 7, fill = LINE }: { x: number; y: number; w: number; h?: number; fill?: string }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />;
const Tick = ({ x, y }: { x: number; y: number }) => <g><rect x={x} y={y} width="13" height="13" rx="3" fill={ORANGE} /><path d={`M${x + 3.2} ${y + 6.8}l2.4 2.5 4.4-5`} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></g>;
const Sheet = ({ w, h, children }: { w: number; h: number; children: React.ReactNode }) => <g><rect x="2" y="5" width={w} height={h} rx="5" fill="#5b4636" opacity=".13" /><rect width={w} height={h} rx="5" fill="#fff" stroke="#e9e3dc" />{children}</g>;
const Clip = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => <path transform={`translate(${x} ${y}) rotate(${r})`} d="M0 14V38a9 9 0 0 0 18 0V9a6.5 6.5 0 0 0-13 0v27a3.5 3.5 0 0 0 7 0V14" fill="none" stroke="#a39a90" strokeWidth="2.2" strokeLinecap="round" />;
/** The pocket of a folder, drawn over the sheets so they look tucked in. */
const Pocket = ({ w, h, fill = ORANGE, label }: { w: number; h: number; fill?: string; label?: string }) => <g><path d={`M0 14a10 10 0 0 1 10-10H${w * 0.34}a12 12 0 0 1 9 4l8 9a12 12 0 0 0 9 4H${w - 10}a10 10 0 0 1 10 10V${h}H0Z`} fill={fill} /><path d={`M10 4.500H${w * 0.34}a12 12 0 0 1 9 4l8 9a12 12 0 0 0 9 4H${w - 10}`} fill="none" stroke="#fff" opacity=".45" />
  {label && <g><rect x="22" y="44" width={label.length * 7.6 + 24} height="28" rx="3" fill="#fff" /><Text x={34} y={63} size={13} bold>{label}</Text></g>}</g>;
const Back = ({ w, h, fill }: { w: number; h: number; fill: string }) => <path d={`M0 10A10 10 0 0 1 10 0H${w - 10}a10 10 0 0 1 10 10V${h}H0Z`} fill={fill} />;

const Certificate = () => <Sheet w={210} h={270}><Text x={18} y={32} size={14} bold>Certificate of insurance</Text><Bar x={18} y={44} w={92} h={5} />
  {["Certificate holder", "Named insured", "Policy period"].map((t, i) => <g key={t}><Text x={18} y={74 + i * 31} size={9.5} fill={GREY}>{t}</Text><Bar x={18} y={80 + i * 31} w={[128, 104, 142][i]} /></g>)}
  <circle cx="178" cy="78" r="14" fill={PEACH} /><path d="M171.5 78l4.5 4.5 8-9" fill="none" stroke={ORANGE} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></Sheet>;
const Schedule = () => <Sheet w={210} h={270}><Text x={18} y={32} size={14} bold>Property schedule</Text><Bar x={18} y={44} w={74} h={5} />
  {["Contents", "Stock", "Equipment"].map((t, i) => <g key={t}><Tick x={18} y={66 + i * 28} /><Text x={40} y={77 + i * 28}>{t}</Text><Bar x={134} y={69 + i * 28} w={[58, 42, 50, 34][i]} /></g>)}</Sheet>;
const IdCard = () => <Sheet w={230} h={140}><rect width="230" height="34" rx="5" fill={ORANGE} /><rect y="24" width="230" height="10" fill={ORANGE} /><Text x={16} y={23} size={13} bold fill="#fff">Auto ID card</Text>
  {[["Vehicle", 16, 58, 84], ["Policy", 128, 58, 66], ["Effective", 16, 98, 62], ["Expires", 128, 98, 62]].map(([t, x, y, w]) => <g key={t as string}><Text x={x as number} y={y as number} size={9.5} fill={GREY}>{t as string}</Text><Bar x={x as number} y={(y as number) + 8} w={w as number} /></g>)}</Sheet>;
const Payroll = () => <Sheet w={210} h={270}><Text x={18} y={32} size={14} bold>Payroll report</Text><Bar x={18} y={44} w={66} h={5} />
  <Text x={18} y={76} size={9.5} fill={GREY}>Class</Text><Text x={192} y={76} size={9.5} fill={GREY} end>Annual payroll</Text>
  {[88, 64, 104].map((w, i) => <g key={i}><path d={`M18 ${86 + i * 27}H192`} stroke={LINE} /><Bar x={18} y={97 + i * 27} w={w} /><Bar x={[142, 154, 136, 150][i]} y={97 + i * 27} w={[50, 38, 56, 42][i]} fill={PEACH} /></g>)}</Sheet>;
const Incident = () => <Sheet w={210} h={270}><Text x={18} y={32} size={14} bold>Incident report</Text><Bar x={18} y={44} w={80} h={5} />
  <g transform="translate(162 24)"><rect y="12" width="28" height="21" rx="4" fill={ORANGE} /><path d="M6 12V8a8 8 0 0 1 16 0v4" fill="none" stroke={ORANGE} strokeWidth="3" /><circle cx="14" cy="22" r="2.6" fill="#fff" /></g>
  {["Detected", "Systems affected"].map((t, i) => <g key={t}><Text x={18} y={80 + i * 40} size={9.5} fill={GREY}>{t}</Text><Bar x={18} y={88 + i * 40} w={[88, 150, 118][i]} /></g>)}</Sheet>;
const Claim = () => <Sheet w={210} h={270}><Text x={18} y={32} size={14} bold>Report a loss</Text><Bar x={18} y={44} w={70} h={5} />
  {["Date of loss", "Description"].map((t, i) => <g key={t}><Text x={18} y={74 + i * 50} size={9.5} fill={GREY}>{t}</Text><rect x="18" y={81 + i * 50} width="174" height={i ? 54 : 24} rx="4" fill="#fff" stroke={LINE} /><Bar x={27} y={90 + i * 50} w={i ? 120 : 64} h={6} />{i > 0 && <Bar x={27} y={154} w={86} h={6} />}</g>)}
  <rect x="18" y="200" width="174" height="28" rx="6" fill={ORANGE} /></Sheet>;
const Statement = () => <Sheet w={210} h={270}><Text x={18} y={32} size={14} bold>Statement</Text><Bar x={18} y={44} w={58} h={5} />
  {["Premium", "Endorsement", "Payment", "Refund"].map((t, i) => <g key={t}><path d={`M18 ${62 + i * 32}H192`} stroke={LINE} /><Text x={18} y={82 + i * 32}>{t}</Text><Bar x={[142, 156, 138, 160][i]} y={75 + i * 32} w={[50, 36, 54, 32][i]} fill={i > 1 ? PEACH : LINE} /></g>)}</Sheet>;
const Clients = () => <Sheet w={230} h={270}><Text x={18} y={32} size={14} bold>Clients</Text><rect x="170" y="17" width="42" height="21" rx="6" fill={ORANGE} />
  {[0, 1, 2, 3].map((i) => <g key={i}><path d={`M18 ${54 + i * 38}H212`} stroke={LINE} /><circle cx="29" cy={73 + i * 38} r="10" fill={i % 2 ? LINE : PEACH} /><Bar x={48} y={66 + i * 38} w={[84, 66, 92, 74][i]} /><Bar x={48} y={77 + i * 38} w={46} h={5} /><rect x="168" y={65 + i * 38} width="44" height="16" rx="8" fill={i === 2 ? PEACH : "#f1ece5"} /></g>)}</Sheet>;

/** A sheet mostly hidden behind another, so no cut-off words show. */
const Plain = () => <Sheet w={210} h={270}>{null}</Sheet>;

/** One folder with its paperwork, cropped by the bottom of the tile. */
const Folder = ({ sheet, second, fill, back, label }: { sheet: React.ReactNode; second?: React.ReactNode; fill: string; back: string; label: string }) => <>
  <g transform="translate(66 92)"><Back w={268} h={230} fill={back} /></g>
  {second && <g transform="translate(150 40) rotate(7)">{second}</g>}<g transform="translate(88 26) rotate(-3)">{sheet}</g>
  <g transform="translate(60 176)"><Pocket w={280} h={130} fill={fill} label={label} /></g></>;
const SCENES: Record<Exclude<ArtName, "desk">, React.ReactNode> = {
  property: <><Clip x={350} y={96} r={22} /><Folder sheet={<Schedule />} fill={ORANGE} back="#e85200" label="Property" /></>,
  liability: <><Clip x={26} y={70} r={-18} /><Folder sheet={<Certificate />} fill={PEACH} back="#f5c19c" label="Liability" /></>,
  auto: <><Clip x={352} y={44} r={30} /><g transform="translate(110 158) rotate(6)"><Sheet w={230} h={140}>{null}</Sheet></g><g transform="translate(76 92) rotate(-5) scale(1.1)"><IdCard /></g></>,
  workers: <><Folder sheet={<Payroll />} fill={ORANGE} back="#e85200" label="Payroll" /></>,
  cyber: <><Clip x={350} y={80} r={20} /><Folder sheet={<Incident />} fill={PEACH} back="#f5c19c" label="Cyber" /></>,
  broker: <><Clip x={36} y={84} r={-20} /><g transform="translate(150 52) rotate(6)"><Plain /></g><g transform="translate(66 60) rotate(-4) scale(1.080)"><Clients /></g></>,
  claim: <><Clip x={344} y={62} r={24} /><g transform="translate(146 66) rotate(7)"><Plain /></g><g transform="translate(84 48) rotate(-4) scale(1.080)"><Claim /></g></>,
};
export function Art({ name, className = "" }: { name: ArtName; className?: string }) {
  if (name === "desk") return (
    <svg className={`art desk ${className}`} viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <Clip x={356} y={60} r={-24} /><Clip x={846} y={36} r={28} /><Clip x={1120} y={120} r={-16} /><Clip x={60} y={150} r={18} />
      <g className="in" style={{ ["--i" as string]: 1 }}><g transform="translate(120 128) rotate(-9) scale(1.150)"><Statement /></g></g>
      <g className="in" style={{ ["--i" as string]: 2 }}><g transform="translate(846 104) rotate(8) scale(1.150)"><Claim /></g></g>
      <g className="in" style={{ ["--i" as string]: 0 }}><g transform="translate(410 150)"><Back w={380} h={290} fill="#e85200" /></g></g>
      <g className="in" style={{ ["--i" as string]: 3 }}><g transform="translate(566 58) rotate(6)"><Plain /></g></g>
      <g className="in" style={{ ["--i" as string]: 4 }}><g transform="translate(438 36) rotate(-4) scale(1.080)"><Certificate /></g></g>
      <g className="in" style={{ ["--i" as string]: 0 }}><g transform="translate(400 262)"><Pocket w={400} h={180} label="Commercial policy" /></g></g>
      <g className="in" style={{ ["--i" as string]: 5 }}><g transform="translate(640 304) rotate(-6)"><IdCard /></g></g>
    </svg>);
  return <svg className={`art ${className}`} viewBox="0 0 400 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true">{SCENES[name]}</svg>;
}
