import { useId, useState } from 'react';

const vignette = {
  MC1R: { color: 'mc1', title: 'Sunlight, a melanocyte, and protective pigment caps' },
  MC2R: { color: 'mc2', title: 'An adrenal cross-section with an MC2R antagonist intercepting ACTH' },
  MC4R: { color: 'mc4', title: 'A hypothalamic circuit with a downstream MC4R signal' },
};

export default function ClinicalStoryArt({ receptor }: { receptor: keyof typeof vignette }) {
  const titleId = useId();
  const [exposure, setExposure] = useState(45);
  const { color, title } = vignette[receptor];
  return <div className={`story-art ${color}`}>
    <svg viewBox="0 0 280 144" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{title}</title>
      <rect className="story-paper" x="0" y="0" width="280" height="144" rx="7" />
      {receptor === 'MC1R' && <>
        <g className="mc2" style={{ opacity: 0.25 + exposure * 0.0075 }}>
          <circle className="ink-pigment" cx="61" cy="31" r="19" />
          <path className="ink-line" d="M32 28h-8m65 1h9M60 7V2M40 13l-7-6m47 6 7-6M48 49l-9 20m22-17-4 18m16-20 5 18" />
          <path className="ink-wash" d="M81 38 224 81H92L64 51Z" />
        </g>
        <path className="ink-wash" d="M14 80q22-9 42 0 20-9 42 0 21-9 42 0 21-9 42 0 21-9 42 0 21-9 42 0v46H14Z" />
        <path className="ink-line" d="M14 115q30-8 59 1t60 0 67 0 66 0M56 80v28m42-28v30m42-30v30m42-30v30m42-30v30" />
        <path className="ink-pigment" d="M120 115q-5-8 5-13l-22-13 3-3 26 13 14-12 3 4-13 12 33-8 2 4-34 11q-3 12-17 5Z" />
        {[77, 162, 205].map(x => <g key={x}>
          <path className="ink-line" d={`M${x-13} 89q13-15 26 0`} />
          <ellipse className="ink-pigment" cx={x} cy="99" rx="6" ry="4" />
        </g>)}
        <path className="ink-line" strokeDasharray="1 4" d="M127 104Q104 92 84 86m54 20q13-20 24-22m-22 19q33-24 61-19" />
        <text className="tag story-tag" x="255" y="29" textAnchor="end">MC1R +</text>
      </>}
      {receptor === 'MC2R' && <>
        <path className="ink-wash" d="M27 104C41 79 55 48 102 34c38-11 92-5 146 42-20 15-37 16-71 17-46 2-78 30-150 11Z" />
        <path className="ink-line" d="M39 98C70 59 78 49 108 42c42-10 85 2 121 33-41 3-63 6-91 20-26 12-68 13-99 3Z" />
        <path className="ink-line" d="M62 93c24-29 62-48 110-42m-96 48c38-19 62-36 110-36m-91 39c37-10 72-32 116-30" strokeDasharray="2 4" />
        <circle className="ink-pigment" cx="133" cy="76" r="17" />
        <circle className="ink-wash" cx="133" cy="76" r="9" />
        <path className="ink-line" d="M133 54v7m0 30v7m-22-22h7m30 0h7m-38-16 5 5m22 22 5 5m-32 0 5-5m22-22 5-5M154 22h-22v24m-8 0h16" />
        <path className="ink-line" d="M176 103h46m-5-4 5 4-5 4" />
        <text className="tag story-tag" x="161" y="26">ACTH</text>
        <text className="tag story-tag" x="248" y="125" textAnchor="end">MC2R ⊥</text>
      </>}
      {receptor === 'MC4R' && <>
        <path className="ink-wash" d="M31 77c-3-18 21-41 40-43 15-17 47-21 68-13 20-10 49-3 57 13 27 5 45 20 40 39-2 25-38 39-70 32-12 18-38 20-52 7-28 5-45-4-50-13-19 1-32-10-33-22Z" />
        <path className="ink-line" strokeDasharray="3 5" d="M54 71l25-21 20 17m-2 24 18-25m53-29 28 16m-125 35 20 13" />
        <path className="ink-line" d="m113 86 27-33 33 21 27-24m-27 24 19 25m-52-46 6-19m-6 19 2 46" />
        {[[113,86],[140,53],[173,74],[200,50],[192,99],[146,34],[142,99],[54,71],[79,50]].map(([x,y]) =>
          <circle key={`${x}-${y}`} className="ink-pigment" cx={x} cy={y} r={x === 173 ? 6 : 3} />)}
        <circle className="ink-wash" cx="224" cy="94" r="25" />
        <path className="ink-line" d="M224 73v5m0 32v5m-21-21h5m32 0h5" />
        <path className="ink-pigment" d="m235 82-6 16-16 8 7-16Z" />
        <text className="tag story-tag" x="256" y="29" textAnchor="end">MC4R +</text>
      </>}
    </svg>
    {receptor === 'MC1R' && <label className="story-control">
      Sunlight exposure <input type="range" min="0" max="100" value={exposure}
        aria-valuetext={`${exposure}% illustration intensity`} onChange={event => setExposure(event.currentTarget.valueAsNumber)} />
    </label>}
  </div>;
}
