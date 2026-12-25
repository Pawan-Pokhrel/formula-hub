/** Where the choice is kept, and the script that applies it before the first paint.
 * It also marks an address with choices in it (`data-reads-query` in lib/query.js) and a visitor
 * with a session (`data-reads-account` in HomeView.js), whose page differs from the prepared one. */
export const MOTION_KEY = 'fh-motion';

export const MOTION_SCRIPT = `(function(){var m;try{m=localStorage.getItem('${MOTION_KEY}')}catch(e){}document.documentElement.dataset.motion=m==='calm'?'calm':'full';if(location.search)document.documentElement.dataset.query='';if(/(?:^|;\\s*)fh_in=1/.test(document.cookie))document.documentElement.dataset.account=''})()`;
