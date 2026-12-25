/** Where the choice is kept, and the script that applies it before the first paint. */
export const MOTION_KEY = 'fh-motion';

export const MOTION_SCRIPT = `(function(){var m;try{m=localStorage.getItem('${MOTION_KEY}')}catch(e){}document.documentElement.dataset.motion=m==='calm'?'calm':'full'})()`;
