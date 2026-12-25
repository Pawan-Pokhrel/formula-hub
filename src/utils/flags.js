import React from 'react';
import SafeImage from '@/components/common/SafeImage';

export const getCountryCode = (name) => {
	if (!name) return null;
	const lower = name.toLowerCase();
	
	if (lower.includes('bahrain')) return 'bhr';
	if (lower.includes('saudi')) return 'sau';
	if (lower.includes('australia')) return 'aus';
	if (lower.includes('japan')) return 'jpn';
	if (lower.includes('china') || lower.includes('chinese')) return 'chn';
	if (lower.includes('miami')) return 'usa';
	if (lower.includes('emilia') || lower.includes('imola')) return 'ita';
	if (lower.includes('monaco')) return 'mon';
	if (lower.includes('canada') || lower.includes('montreal')) return 'can';
	if (lower.includes('spain') || lower.includes('spanish')) return 'esp';
	if (lower.includes('austria')) return 'aut';
	if (lower.includes('britain') || lower.includes('british') || lower.includes('silverstone')) return 'gbr';
	if (lower.includes('hungar')) return 'hun';
	if (lower.includes('belgium') || lower.includes('belgian')) return 'bel';
	if (lower.includes('netherlands') || lower.includes('dutch') || lower.includes('zandvoort')) return 'ned';
	if (lower.includes('italy') || lower.includes('italian') || lower.includes('monza')) return 'ita';
	if (lower.includes('azerbaijan') || lower.includes('baku')) return 'aze';
	if (lower.includes('singapore')) return 'sgp';
	if (lower.includes('austin') || lower.includes('united states') || lower.includes('usa')) return 'usa';
	if (lower.includes('mexico')) return 'mex';
	if (lower.includes('brazil') || lower.includes('são paulo')) return 'bra';
	if (lower.includes('las vegas')) return 'usa';
	if (lower.includes('qatar')) return 'qat';
	if (lower.includes('abu dhabi') || lower.includes('uae')) return 'uae';
	
	// Fallback mappings for old races
	if (lower.includes('france') || lower.includes('french')) return 'fra';
	if (lower.includes('germany') || lower.includes('german')) return 'ger';
	if (lower.includes('malaysia')) return 'mys';
	if (lower.includes('korea')) return 'kor';
	if (lower.includes('india')) return 'ind';
	if (lower.includes('russia')) return 'rus';
	if (lower.includes('turkey')) return 'tur';
	if (lower.includes('portugal')) return 'por';
	
	return null;
};

export const getCountryFlag = (name) => {
	const code = getCountryCode(name);
	if (code) {
		return (
			<SafeImage
				src={`/images/flags/${code}.svg`}
				width={20}
				height={14}
				alt={`${name} flag`}
				className="w-5 h-[14px] rounded-[2px] object-cover border border-white/20 shadow-sm"
			/>
		);
	}
	return <span className="text-sm grayscale opacity-50">🏁</span>;
};
