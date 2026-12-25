/**
 * Two sides on shared rows, growing from a line down the middle. `rows` are
 * { label, a, b, text?: [a, b], lowWins? }. The better side is bright and the other dimmed;
 * a value we don't have is a dash without a bar. `valueClass` gives long figures more width.
 */
export default function PairedBars({ a, b, rows, valueClass = 'w-12', className = '' }) {
	const known = (value) => value !== null && value !== undefined;
	return (
		<table className={`w-full border-collapse ${className}`}>
			<thead className="text-sm">
				<tr>
					<th scope="col" className="w-[42%] pb-3 text-right font-semibold" style={{ color: a.color }}>
						{a.name}
					</th>
					<td className="w-[16%]" />
					<th scope="col" className="w-[42%] pb-3 text-left font-semibold" style={{ color: b.color }}>
						{b.name}
					</th>
				</tr>
			</thead>
			<tbody>
				{rows.map((row) => {
					const top = Math.max(Math.abs(row.a ?? 0), Math.abs(row.b ?? 0), 1e-9);
					const level = row.a === row.b || !known(row.a) || !known(row.b);
					const aWins = !level && (row.lowWins ? row.a < row.b : row.a > row.b);
					const side = (value, color, wins, text, isLeft) => (
						<td className="py-1.5">
							<div className={`flex items-center gap-3 ${isLeft ? 'flex-row-reverse' : ''}`}>
								<div className={`relative h-7 flex-1 rounded-md bg-white/5 ${isLeft ? 'scale-x-[-1]' : ''}`}>
									{known(value) && (
										<span
											className="chart-bar absolute inset-y-0 left-0 rounded-md"
											style={{ width: `${(Math.abs(value) / top) * 100}%`, background: color, opacity: level || wins ? 1 : 0.4 }}
										/>
									)}
								</div>
								<span className={`${valueClass} shrink-0 text-[15px] tabular-nums ${isLeft ? 'text-left' : 'text-right'} ${level || wins ? 'font-bold text-white' : 'text-white/70'}`}>
									{known(value) ? (text ?? value) : '–'}
								</span>
							</div>
						</td>
					);
					return (
						<tr key={row.label}>
							{side(row.a, a.color, aWins, row.text?.[0], true)}
							<th scope="row" className="px-2 text-center text-[13px] leading-tight font-medium text-text-2">
								{row.label}
							</th>
							{side(row.b, b.color, !aWins, row.text?.[1], false)}
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}
