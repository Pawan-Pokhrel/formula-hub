'use client';

/** Only when the frame of the site itself fails, so it can't use anything of the site. */
export default function GlobalError({ reset }) {
	return (
		<html lang="en-GB">
			<body style={{ margin: 0, minHeight: '100dvh', display: 'grid', placeContent: 'center', gap: 16, background: '#000', color: '#fff', font: '16px/1.5 system-ui', padding: 24 }}>
				<title>Something went wrong | FormulaHub</title>
				<h1 style={{ margin: 0 }}>The site stopped working</h1>
				<p style={{ margin: 0, opacity: 0.8 }}>The fault is ours. Loading it again usually helps.</p>
				<button type="button" onClick={reset} style={{ height: 44, border: 0, borderRadius: 999, background: '#e10600', color: '#fff', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>
					Try again
				</button>
			</body>
		</html>
	);
}
