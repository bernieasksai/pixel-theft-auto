// ---------- save ----------
// (saveGame lives in a later module; the old copy here was never used)
// (loadGame lives in a later module; the old copy here was never used)
function hasSave(){try{return!!localStorage.getItem(SAVE_KEY);}catch(e){return false;}}
