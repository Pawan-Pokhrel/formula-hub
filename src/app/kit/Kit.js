'use client';

import Arrivals from '@/components/ui/Arrivals';
import Button from '@/components/ui/Button';
import Circuit from '@/components/ui/Circuit';
import Dialog from '@/components/ui/Dialog';
import Field from '@/components/ui/Field';
import FlagPanel from '@/components/ui/FlagPanel';
import PageShell, { PageHeader, Section } from '@/components/ui/PageShell';
import Roller from '@/components/ui/Roller';
import Select from '@/components/ui/Select';
import SlotNumber from '@/components/ui/SlotNumber';
import { Empty, Failed, Slot, Slots } from '@/components/ui/State';
import Tabs from '@/components/ui/Tabs';
import TeamSurface, { SurfaceCar } from '@/components/ui/TeamSurface';
import Tower from '@/components/ui/Tower';
import TyreRing from '@/components/ui/TyreRing';
import { getCarImage, getTeams } from '@/lib/teams';
import toast from '@/lib/toast';
import { useState } from 'react';
import { FaTrophy } from 'react-icons/fa';

const TEAMS = getTeams();
const YEARS = Array.from({ length: 77 }, (_, i) => ({ value: 2026 - i, label: String(2026 - i), note: i % 9 === 0 ? 'Ready' : undefined }));

export default function Kit() {
	const [year, setYear] = useState(2026);
	const [tab, setTab] = useState('replay');
	const [open, setOpen] = useState(false);
	const [rows, setRows] = useState(TEAMS.map((team) => ({ id: team.id, team })));
	const [points, setPoints] = useState(199);
	const [flag, setFlag] = useState('sc');

	const swap = () => {
		const next = [...rows];
		const at = Math.floor(Math.random() * (next.length - 1));
		[next[at], next[at + 1]] = [next[at + 1], next[at]];
		setRows(next);
		setPoints(points + 7);
	};

	return (
		<PageShell lamps={['39 244 210', '225 6 0']}>
			<PageHeader
				eyebrow="Development only"
				title="Kit"
				lead="Every shared part, in every state."
				motif={<Circuit race="spa" className="h-64 w-64" />}
				actions={<Select label="Season" value={year} options={YEARS} onChange={setYear} className="w-44" />}
			/>

			<Section title="Team surfaces">
				<Arrivals className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
					{TEAMS.map((team) => (
						<TeamSurface key={team.id} color={team.color} href="/kit" data-arrive="wait" className="h-56" bodyClass="p-6" ghost={team.name[0]} ghostClass="top-4 right-6 text-[180px]">
							<h3 className="text-3xl font-bold drop-shadow">{team.name}</h3>
							<span className="pill mt-3">
								<FaTrophy aria-hidden /> P1
							</span>
							<SurfaceCar src={getCarImage(team.id)} box="inset-x-4 bottom-4 h-24" reflection="inset-x-4 -bottom-20 h-24" sizes="420px" />
						</TeamSurface>
					))}
				</Arrivals>
			</Section>

			<Section title="Tower and figures" actions={<Button onClick={swap}>Swap two</Button>}>
				<div className="grid gap-6 lg:grid-cols-2">
					<div className="panel p-3">
						<Tower rows={rows} rowHeight={44} label="Teams">
							{(row, index) => (
								<button type="button" className="flex h-10 w-full items-center gap-3 rounded-lg bg-white/5 px-3 text-left hover:bg-white/10">
									<span className="tower-place w-8 rounded text-center font-bold tabular-nums">{index + 1}</span>
									<span className="h-6 w-1 rounded-full" style={{ background: row.team.color }} />
									<span className="flex-1 font-semibold">{row.team.name}</span>
								</button>
							)}
						</Tower>
					</div>
					<div className="panel space-y-5 p-6">
						<p className="text-5xl font-black">
							<SlotNumber width={4}>{points}</SlotNumber>
						</p>
						<div className="flex flex-wrap gap-4">
							{['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET', null].map((tyre, i) => (
								<TyreRing key={tyre} compound={tyre} age={i * 4} />
							))}
						</div>
						<FlagPanel flag={flag} detail="Lap 14" />
						<div className="flex flex-wrap gap-2">
							{['yellow', 'double_yellow', 'sc', 'vsc', 'red', 'green'].map((name) => (
								<Button key={name} size="sm" onClick={() => setFlag(name)}>
									{name}
								</Button>
							))}
						</div>
						<div className="flex gap-6">
							{['spa', 'monaco', 'shanghai'].map((id) => (
								<Circuit key={`${id}${points}`} race={id} draw title={id} className="h-32 w-32" />
							))}
						</div>
					</div>
				</div>
			</Section>

			<Section title="Controls">
				<div className="flex flex-wrap items-center gap-3">
					<Button look="red">Red</Button>
					<Button>Glass</Button>
					<Button look="quiet">Quiet</Button>
					<Button look="danger">Danger</Button>
					<Button look="red" busy>
						Saving
					</Button>
					<Button disabled>Disabled</Button>
					<Button onClick={() => setOpen(true)}>Open dialog</Button>
					<Button onClick={() => toast.success('Saved.')}>Good message</Button>
					<Button onClick={() => toast.error('Couldn’t save. Try again.')}>Bad message</Button>
				</div>
				<div className="mt-6">
					<Tabs
						label="Race views"
						panel="kit-panel"
						value={tab}
						onChange={setTab}
						items={['Replay', 'Laps', 'Strategy', 'Forecast'].map((label) => ({ value: label.toLowerCase(), label }))}
					/>
					<div id="kit-panel" role="tabpanel" aria-label={tab} className="mt-3 text-text-2">
						This is {tab}.
					</div>
				</div>
				<form className="mt-6 grid gap-5 sm:grid-cols-2">
					<Field label="Email" type="email" autoComplete="email" />
					<Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." error="Too short. Use 8 characters or more." />
				</form>
				<div className="mt-8">
					<Roller label="Teams" activeId="ferrari" items={TEAMS.map((team) => ({ id: team.id, href: `/teams/${team.slug}`, label: team.name, color: team.color }))} />
				</div>
				<Dialog open={open} onClose={() => setOpen(false)} title="Clear your activity?">
					<p className="text-text-2">This removes the list of what you opened.</p>
					<div className="mt-6 flex justify-end gap-3">
						<Button onClick={() => setOpen(false)}>Keep it</Button>
						<Button look="danger" onClick={() => setOpen(false)}>
							Clear
						</Button>
					</div>
				</Dialog>
			</Section>

			<Section title="The five states">
				<div className="grid gap-6 lg:grid-cols-2">
					<Slots className="space-y-3">
						<Slot className="h-12" />
						<Slot className="h-12" />
						<Slot className="h-12" />
					</Slots>
					<div className="panel p-6">Loaded</div>
					<div className="panel p-6 opacity-60">Refreshing: old data stays</div>
					<Empty title="No saved races yet" action={<Button href="/schedule">Find a race</Button>}>
						Save a race and it waits for you here.
					</Empty>
					<Failed what="the schedule" onRetry={() => toast('Trying again.')} />
				</div>
			</Section>
		</PageShell>
	);
}
