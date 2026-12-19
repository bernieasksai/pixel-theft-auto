// The title only needs to know whether Continue is available. Loading and
// validating the profile happens once, when the player chooses to start.
function hasSave(){try{return localStorage.getItem(SAVE_KEY)!==null;}catch(e){return false;}}
